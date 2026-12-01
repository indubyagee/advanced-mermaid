import { StreamLanguage, syntaxHighlighting, HighlightStyle, type StringStream } from '@codemirror/language';
import * as hostLanguage from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { Tag, tags } from '@lezer/highlight';
import {
	mermaidBodyAllowsMultilineQuote, mermaidBodyToken, mermaidHeader, mermaidLabelToken,
	startMermaidBody, startMermaidLine, type MermaidBodyState,
} from './mermaid-highlighting';

function quoted(stream: StringStream, state: { quote: string | null }, yaml = false): void {
	while (!stream.eol()) {
		const char = stream.next();
		if (char === '\\' && (!yaml || state.quote === '"')) stream.next();
		else if (char === state.quote) {
			if (yaml && char === "'" && stream.eat("'")) continue;
			state.quote = null;
			break;
		}
	}
}

interface FrontmatterState {
	quote: string | null;
	flowDepth: number;
	keyAllowed: boolean;
	indent: number;
	blockIndent: number | null;
}

// Highlight editable YAML without requiring the frontmatter to parse successfully.
function frontmatterToken(stream: StringStream, state: FrontmatterState): string | null {
	if (state.quote) { quoted(stream, state, true); return 'frontmatter-value'; }
	if (stream.sol()) {
		state.indent = stream.indentation();
		if (state.blockIndent !== null && state.indent > state.blockIndent) {
			stream.skipToEnd();
			return 'frontmatter-value';
		}
		state.blockIndent = null;
		if (!state.flowDepth) state.keyAllowed = true;
	}
	if (stream.eatSpace()) return null;
	if (stream.match('#')) { stream.skipToEnd(); return 'comment'; }
	if (state.keyAllowed && stream.match(/^-(?=[ \t]|$)/)) return null;
	if (state.keyAllowed && stream.match(/^(?:(?:"(?:\\.|[^"\\])*"|'(?:''|[^'])*')[ \t]*:|[^\s"'#[\]{},:][^#[\]{},:]*:(?=[ \t[\]{},]|$))/)) {
		if (!state.flowDepth) state.indent = stream.column();
		state.keyAllowed = false;
		return 'frontmatter-key';
	}
	const next = stream.peek();
	if (next === '{' || next === '[') {
		stream.next();
		state.flowDepth++;
		state.keyAllowed = next === '{';
		return null;
	}
	if (state.flowDepth && (next === '}' || next === ']' || next === ',')) {
		stream.next();
		if (next !== ',') state.flowDepth--;
		state.keyAllowed = next === ',';
		return null;
	}
	state.keyAllowed = false;
	if (!state.flowDepth && stream.match(/^[|>](?:[1-9][+-]?|[+-][1-9]?)?(?=[ \t]|$)/)) {
		state.blockIndent = state.indent;
	} else if (next === '"' || next === "'") {
		state.quote = stream.next()!;
		quoted(stream, state, true);
	} else if (!stream.match(state.flowDepth ? /^[^\s,[\]{}]+/ : /^\S+/)) {
		stream.next();
	}
	return 'frontmatter-value';
}

const frontmatterKeyTag = Tag.define();
const frontmatterValueTag = Tag.define();

const mermaid = StreamLanguage.define({
	startState: () => ({
		preamble: true, awaitingDeclaration: true, frontmatter: null as FrontmatterState | null,
		directive: false, directiveQuote: null as string | null, quote: null as string | null,
		body: null as MermaidBodyState | null,
	}),
	copyState: state => ({
		...state, frontmatter: state.frontmatter && { ...state.frontmatter }, body: state.body && { ...state.body },
	}),
	tokenTable: { declaration: tags.typeName, 'frontmatter-key': frontmatterKeyTag, 'frontmatter-value': frontmatterValueTag, directive: tags.processingInstruction },
	token(stream, state) {
		if (state.preamble) {
			if (stream.match(/^[ \t]+$/)) return null;
			state.preamble = false;
			if (stream.match(/^\uFEFF?---[ \t]*$/)) {
				state.frontmatter = { quote: null, flowDepth: 0, keyAllowed: true, indent: 0, blockIndent: null };
				return null;
			}
			if (stream.eat('\uFEFF')) return null;
		}
		if (state.frontmatter) {
			if (stream.sol() && !state.frontmatter.quote && stream.match(/^(?:---|\.\.\.)[ \t]*$/)) {
				state.frontmatter = null;
				return null;
			}
			return frontmatterToken(stream, state.frontmatter);
		}
		if (stream.sol() && state.body) startMermaidLine(state.body, Boolean(state.quote));
		if (state.quote) { quoted(stream, state); return 'string'; }
		if (stream.eatSpace()) return null;
		// Labels own their content, including directive-like text and arrow glyphs.
		if (state.body?.label && !state.body.label.trim && stream.peek() !== '"' && stream.peek() !== "'") {
			return mermaidLabelToken(stream, state.body);
		}
		if (state.directive || stream.match('%%{')) {
			state.directive = true;
			while (!stream.eol()) {
				if (state.directiveQuote) {
					const next = stream.next();
					if (next === '\\') stream.next();
					else if (next === state.directiveQuote) state.directiveQuote = null;
				} else if (stream.match('}%%')) {
					state.directive = false;
					break;
				} else {
					const next = stream.next();
					if (next === '"' || next === "'") state.directiveQuote = next;
				}
			}
			return 'directive';
		}
		if (stream.match('%%')) { stream.skipToEnd(); return 'comment'; }
		if (state.awaitingDeclaration) {
			state.awaitingDeclaration = false;
			const match = stream.match(/^[\w-]+(?=[ \t:;]|%%|$)/, false);
			const header = Array.isArray(match) ? match[0] : undefined;
			const declaration = header && mermaidHeader(header);
			if (header && declaration && stream.match(header)) {
				state.body = startMermaidBody(header, declaration);
				return 'declaration';
			}
		}
		if (stream.peek() === '"' || stream.peek() === "'") {
			state.quote = stream.next()!;
			quoted(stream, state);
			if (!mermaidBodyAllowsMultilineQuote(state.body)) state.quote = null;
			return 'string';
		}
		if (state.body?.label) return mermaidLabelToken(stream, state.body);
		if (state.body) return mermaidBodyToken(stream, state.body);
		if (!stream.match(/^[^%"']+/)) stream.next();
		return null;
	},
});
const css = StreamLanguage.define({
	startState: () => ({ comment: false }),
	token(stream, state) {
		if (state.comment) { if (stream.match(/^.*?\*\//)) state.comment = false; else stream.skipToEnd(); return 'comment'; }
		if (stream.eatSpace()) return null;
		if (stream.match('/*')) { state.comment = true; return 'comment'; }
		if (stream.match(/"[^"\n]*"|'[^'\n]*'/)) return 'string';
		if (stream.match(/--[a-zA-Z0-9-]+/)) return 'property';
		if (stream.match(/#[\da-f]+/i)) return 'atom';
		if (stream.match(/\d+(?:\.\d+)?(?:px)?/)) return 'number';
		if (stream.match(/\.[a-z-]+/)) return 'keyword';
		stream.next(); return null;
	},
});
const sourceHighlightStyle = HighlightStyle.define([
	{ tag: tags.typeName, class: 'am-source-declaration' },
	{ tag: tags.keyword, class: 'am-source-keyword' },
	{ tag: tags.operator, class: 'am-source-operator' },
	{ tag: tags.string, class: 'am-source-string' },
	{ tag: tags.comment, class: 'am-source-comment' },
	{ tag: frontmatterKeyTag, class: 'am-source-frontmatter-key' },
	{ tag: frontmatterValueTag, class: 'am-source-frontmatter-value' },
	{ tag: tags.processingInstruction, class: 'am-source-directive' },
	{ tag: [tags.number, tags.atom], class: 'am-source-number' },
	{ tag: tags.propertyName, class: 'am-source-property' },
]);

export function sourceLanguage(mode: 'mermaid' | 'css'): Extension {
	// Obsidian's StreamLanguage emits legacy cm-* tokens instead of Lezer tags.
	const legacyHighlighting = Reflect.get(hostLanguage, 'lineHighlighter') as Extension | undefined;
	return [mode === 'css' ? css : mermaid, syntaxHighlighting(sourceHighlightStyle), legacyHighlighting ?? []];
}
