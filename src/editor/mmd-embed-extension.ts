import { syntaxTree } from '@codemirror/language';
import { Prec, StateField, type EditorState, type Extension } from '@codemirror/state';
import { Decoration, EditorView, WidgetType, type DecorationSet } from '@codemirror/view';
import { editorInfoField, editorLivePreviewField } from 'obsidian';
import { createDetachedEl } from '../dom';
import type { MermaidEmbed, MermaidEmbeds } from './mmd-embeds';
import { mmdLinkpath } from './mmd-link';

interface EmbedRange { from: number; to: number; link: string; block: boolean }

export function mmdEmbedRanges(state: EditorState): EmbedRange[] {
	const ranges: EmbedRange[] = [];
	syntaxTree(state).iterate({ enter({ name, from, to }) {
		if (!name.split('_').includes('formatting-embed') || state.sliceDoc(from, to) !== '![[') return;
		const line = state.doc.lineAt(from);
		const text = /^([^\]]+)\]\]/.exec(state.sliceDoc(to, line.to));
		if (!text?.[1]) return;
		const link = mmdLinkpath(text[1]);
		if (!link) return;
		const end = to + text[0].length;
		ranges.push({ from, to: end, link, block: from === line.from && !state.sliceDoc(end, line.to).trim() });
	} });
	return ranges;
}

export function mmdEmbedExtension(embeds: MermaidEmbeds): Extension {
	const mounts = new WeakMap<HTMLElement, MermaidEmbed>();

	class EmbedWidget extends WidgetType {
		constructor(private readonly note: string, private readonly link: string, private readonly block: boolean) { super(); }

		eq(other: EmbedWidget): boolean { return this.note === other.note && this.link === other.link && this.block === other.block; }

		toDOM(view: EditorView): HTMLElement {
			const host = createDetachedEl(view.dom.ownerDocument, this.block ? 'div' : 'span');
			const embed = embeds.mount(host, this.note, this.link, true);
			mounts.set(host, embed);
			embed.load();
			return host;
		}

		destroy(host: HTMLElement): void { mounts.get(host)?.unload(); mounts.delete(host); }
	}

	const decorate = (state: EditorState, ranges: readonly EmbedRange[]): DecorationSet => {
		const note = state.field(editorInfoField, false)?.file?.path;
		if (!note || !state.field(editorLivePreviewField, false)) return Decoration.none;
		return Decoration.set(ranges.flatMap(({ from, to, link, block }) => {
			if (state.selection.ranges.some(range => range.from <= to && range.to >= from)) {
				return [Decoration.line({ class: 'advanced-mermaid-embed-source' }).range(state.doc.lineAt(from).from)];
			}
			return [Decoration.replace({ block, widget: new EmbedWidget(note, link, block) }).range(from, to)];
		}), true);
	};
	return Prec.highest(StateField.define<{ ranges: readonly EmbedRange[]; decorations: DecorationSet }>({
		create(state) {
			const ranges = mmdEmbedRanges(state);
			return { ranges, decorations: decorate(state, ranges) };
		},
		update(previous, transaction) {
			const { state, startState } = transaction;
			const ranges = transaction.docChanged || syntaxTree(state) !== syntaxTree(startState) ? mmdEmbedRanges(state) : previous.ranges;
			if (ranges === previous.ranges && !transaction.selection && state.field(editorLivePreviewField, false) === startState.field(editorLivePreviewField, false) &&
				state.field(editorInfoField, false)?.file?.path === startState.field(editorInfoField, false)?.file?.path) return previous;
			return { ranges, decorations: decorate(state, ranges) };
		},
		provide: field => EditorView.decorations.from(field, value => value.decorations),
	}));
}
