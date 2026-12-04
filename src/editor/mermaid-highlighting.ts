import type { StringStream } from '@codemirror/language';
import type { DiagramType } from 'pele';
import { DIAGRAM_SYNTAX } from './syntax/catalog';

// Keep detection exact. Pele's prefix detector also matches unfinished or misspelled headers.
const aliases = {
	graph: 'flowchart', 'flowchart-elk': 'flowchart', agentflow: 'agentflow', xychart: 'xychart',
	sankey: 'sankey', block: 'block', packet: 'packet', architecture: 'architecture',
	treemap: 'treemap', ishikawa: 'ishikawa',
} as const satisfies Record<string, DiagramType>;
const headers = new Map(DIAGRAM_SYNTAX.map(item => [item.declaration, item]));
for (const [alias, type] of Object.entries(aliases)) {
	headers.set(alias, DIAGRAM_SYNTAX.find(item => item.type === type)!);
}
export const mermaidHeader = (word: string) => headers.get(word);

const words = (value: string) => new Set(value.split(' '));
const graphCommands = 'subgraph end direction style classDef class click linkStyle';
const stateCommands = 'state note end direction classDef class style';
const title = 'title';
const leading: Record<DiagramType, ReadonlySet<string>> = {
	flowchart: words(graphCommands), agentflow: words(graphCommands + ' flow global connector'),
	swimlane: words(graphCommands + ' lane'), block: words('block columns space end style classDef class'),
	sequence: words('participant actor activate deactivate create destroy Note note loop alt else opt par and critical option break box rect end autonumber links link properties details title'),
	class: words('class namespace note direction classDef cssClass style click link callback'),
	state: words(stateCommands), er: words('direction subgraph end style classDef class'),
	requirement: words('requirement functionalRequirement interfaceRequirement performanceRequirement physicalRequirement designConstraint element direction style classDef class'),
	usecase: words('actor businessActor usecase systemBoundary end direction note table style classDef class'),
	c4: words('Person Person_Ext System System_Ext SystemDb SystemDb_Ext SystemQueue SystemQueue_Ext Container Container_Ext ContainerDb ContainerDb_Ext ContainerQueue ContainerQueue_Ext Component Component_Ext ComponentDb ComponentDb_Ext ComponentQueue ComponentQueue_Ext Rel Rel_Back Rel_U Rel_D Rel_L Rel_R Rel_Neighbor BiRel Boundary Enterprise_Boundary System_Boundary Container_Boundary Deployment_Node Deployment_Node_L Deployment_Node_R Node UpdateElementStyle UpdateRelStyle UpdateLayoutConfig AddElementTag AddRelTag title'),
	architecture: words('group service junction'),
	gantt: words('title dateFormat axisFormat excludes includes todayMarker tickInterval weekday weekend section inclusiveEndDates topAxis vert'),
	gitGraph: words('commit branch checkout switch merge cherry-pick reset title'),
	timeline: words('title section'), journey: words('title section'),
	eventmodeling: words('tf entity swimlane note data Given When Then'),
	pie: words(title), xychart: words('title x-axis y-axis line bar'),
	quadrantChart: words('title x-axis y-axis quadrant-1 quadrant-2 quadrant-3 quadrant-4 classDef'),
	radar: words('title axis curve min max ticks graticule showLegend'),
	sankey: new Set(), packet: words(title), treemap: words('title classDef style'),
	venn: words('title set union overlap style classDef class'),
	mindmap: words('classDef style'), kanban: new Set(), treeView: words('classDef style'),
	ishikawa: new Set(), cynefin: words('title complex complicated clear chaotic confusion'),
	wardley: words('title component anchor pipeline evolve inertia note style'),
	railroad: new Set(), info: words('showInfo'),
};
const graphFamilies = new Set<DiagramType>(['flowchart', 'agentflow', 'swimlane', 'block']);
const metadataFamilies = new Set<DiagramType>([...graphFamilies, 'sequence', 'kanban', 'usecase']);
const edgeFamilies = new Set<DiagramType>([
	...graphFamilies, 'sequence', 'class', 'state', 'er', 'architecture', 'requirement',
	'usecase', 'wardley', 'cynefin', 'eventmodeling', 'quadrantChart', 'xychart',
]);
const numericFamilies = new Set<DiagramType>([
	'gantt', 'gitGraph', 'journey', 'eventmodeling', 'pie', 'xychart', 'quadrantChart',
	'radar', 'sankey', 'packet', 'treemap', 'venn', 'wardley', 'railroad', 'block',
]);
const styleCommands = words('style classDef linkStyle');
const separators = new Set<DiagramType>(['flowchart', 'agentflow', 'swimlane', 'sequence', 'class', 'state', 'er', 'pie', 'gitGraph']);
const colonLabels = new Set<DiagramType>(['sequence', 'class', 'state', 'er', 'timeline', 'packet']);
const multilineStrings = new Set<DiagramType>(['flowchart', 'agentflow', 'swimlane', 'class', 'state', 'mindmap', 'sankey']);
const headLabels = words('title section');
const directions = words('TB TD BT LR RL horizontal vertical');
const requirementKeys = words('id text risk verifymethod type docref');
const relations = words('contains copies derives satisfies verifies refines traces');
const metadataKeys = words('shape label icon form pos img w h constraint animate animation curve collapsed ticket assigned priority layout type kind position width height url href description title version');
const numbered = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?![\p{L}\p{N}_])/u;
const identifier = /^[\p{L}\p{M}\p{N}_][\p{L}\p{M}\p{N}_]*(?:-[\p{L}\p{M}\p{N}_]+)*/u;
const completeConnector = /^(?:[<|}]+|[ox*](?=[-=.]{2}))?(?:-{2,}|\.{2,}|={2,}|-\.+-)(?:\|>|>{1,2}|[ox*{)])?|^(?:<->|<-|->|~{3,})/;

type BodyToken = 'keyword' | 'operator' | 'number' | 'string' | 'comment' | 'property' | null;
interface Label {
	close: string;
	trim?: boolean;
}
export interface MermaidBodyState {
	type: DiagramType;
	header: string;
	orientation: ReadonlySet<string>;
	statement: string;
	atStart: boolean;
	field: number;
	braces: number;
	structure: 'er' | 'requirement' | 'class' | null;
	metadata: number;
	label: Label | null;
	categories: boolean;
	note: boolean;
	description: boolean;
}
export function startMermaidBody(header: string, diagram: NonNullable<ReturnType<typeof mermaidHeader>>): MermaidBodyState {
	return {
		type: diagram.type, header, orientation: new Set(diagram.orientation?.values), statement: 'header',
		atStart: false, field: 0, braces: 0, structure: null, metadata: 0, label: null,
		categories: false, note: false, description: false,
	};
}
function statementStart(state: MermaidBodyState): void {
	state.statement = '';
	state.atStart = true;
	state.field = 0;
	state.categories = false;
}
export function startMermaidLine(state: MermaidBodyState, quoted: boolean): void {
	if (quoted) return;
	state.label = state.description ? { close: '}' } : null;
	statementStart(state);
}

export function mermaidBodyAllowsMultilineQuote(state: MermaidBodyState | null): boolean {
	return state !== null && multilineStrings.has(state.type)
		&& (state.label !== null || state.type === 'class' || state.type === 'state' || state.type === 'sankey');
}

function displayText(stream: StringStream, close: string, trim = false): BodyToken {
	const start = stream.pos;
	let end = stream.string.length;
	if (close) {
		const index = stream.string.indexOf(close, start);
		if (index >= 0) end = index;
	}
	if (trim) {
		const comment = stream.string.indexOf('%%', start);
		if (comment >= 0) end = Math.min(end, comment);
		while (end > start && /[ \t\r]/.test(stream.string[end - 1]!)) end--;
	}
	if (end === start) return null;
	stream.pos = end;
	return 'string';
}

export function mermaidLabelToken(stream: StringStream, state: MermaidBodyState): BodyToken {
	const label = state.label!;
	if (label.close && stream.match(label.close)) {
		state.label = null;
		if (state.description) state.description = false;
		if (state.type === 'sankey') state.field++;
		if (label.close === ':') return colonToken(state);
		if (label.close === ';') statementStart(state);
		if (state.type === 'quadrantChart' && label.close === '-->') state.label = { close: '', trim: true };
		return 'operator';
	}
	const result = displayText(stream, label.close, label.trim);
	if (result) return result;
	state.label = null;
	return mermaidBodyToken(stream, state);
}

function isCommand(stream: StringStream, state: MermaidBodyState, word: string): boolean {
	// A keyword-shaped ID can be followed immediately by a node shape or an edge.
	if (state.type === 'c4') return Boolean(stream.match(/^[ \t]*(?:\(|$)/, false) || word === 'title' && stream.match(/^[ \t]+/, false));
	if (word === 'block') return Boolean(stream.match(':', false));
	if (stream.eol() || stream.match(/^(?:%%|[ \t]*(?:;|$))/, false)) return true;
	if (word === 'end' && state.type !== 'state') return false;
	return Boolean(stream.match(/^[ \t]+/, false) && !stream.match(/^[ \t]+(?:[-=.]{2}|->|<[-.=])/, false));
}

function inlineKeyword(stream: StringStream, state: MermaidBodyState, word: string): boolean {
	const { type, statement, structure } = state;
	if (statement === 'header') return word === 'showData' && type === 'pie' || state.orientation.has(word);
	if (statement === 'direction') return directions.has(word) && state.orientation.has(word);
	if (state.metadata) {
		if (stream.match(/^[ \t]*:/, false)) return type === 'eventmodeling' || metadataKeys.has(word);
		return word === 'true' || word === 'false';
	}
	if (structure === 'requirement' && requirementKeys.has(statement)) {
		return statement === 'risk' && /^(?:low|medium|high)$/.test(word)
			|| statement === 'verifymethod' && /^(?:analysis|inspection|test|demonstration)$/.test(word);
	}
	if (structure === 'er' && /^(?:PK|FK|UK)$/.test(word)) return state.field >= 2;
	switch (type) {
		case 'sequence':
			return word === 'as' && (statement === 'participant' || statement === 'actor' || statement === 'create')
				|| statement === 'create' && (word === 'actor' || word === 'participant')
				|| (statement === 'Note' || statement === 'note') && /^(?:over|left|right|of)$/.test(word);
		case 'state':
			return statement === 'state' && word === 'as' || statement === 'note' && /^(?:left|right|of)$/.test(word);
		case 'er': return word === 'as' && state.field === 1;
		case 'requirement': return relations.has(word) && state.field > 0 && Boolean(stream.match(/^[ \t]+->/, false));
		case 'architecture': return word === 'in' && leading.architecture.has(statement)
			|| /^[LRBT]$/.test(word) && Boolean(stream.match(/^[ \t]*:|^[ \t]*(?:--|<|$)/, false));
		case 'gantt': return state.field > 0 && /^(?:active|done|crit|milestone|after|until)$/.test(word)
			|| statement === 'todayMarker' && word === 'off';
		case 'gitGraph': return leading.gitGraph.has(statement) && Boolean(stream.match(/^[ \t]*:/, false)) && /^(?:id|tag|type|order)$/.test(word)
			|| statement === 'commit' && /^(?:NORMAL|REVERSE|HIGHLIGHT)$/.test(word);
		case 'radar': return statement === 'showLegend' && /^(?:true|false)$/.test(word)
			|| statement === 'graticule' && /^(?:circle|polygon)$/.test(word);
		case 'eventmodeling': return statement === 'tf' && state.field === 1 && /^(?:ui|cmd|evt|rmo|aut|ext|err|exc|act|agg|sys|hot|note)$/.test(word);
		case 'usecase': return statement === 'actor' && word === 'as';
		case 'wardley': return statement === 'component' && /^(?:label|inertia)$/.test(word);
		case 'railroad': return state.header === 'railroad-beta' && /^(?:terminal|nonTerminal|sequence|choice|optional|zeroOrMore|oneOrMore|group|comment|skip)$/.test(word)
			&& Boolean(stream.match(/^[ \t]*\(/, false));
		default: return false;
	}
}

const shapes: ReadonlyArray<readonly [string, string]> = [
	['(((', ')))'], ['((', '))'], ['([', '])'], ['[(', ')]'], ['[[', ']]'],
	['{{', '}}'], ['[/', '/]'], ['[\\', '\\]'],
	['[', ']'], ['(', ')'], ['{', '}'], ['>', ']'],
];
const nodeShapes = new Set<DiagramType>([
	'flowchart', 'agentflow', 'swimlane', 'block', 'mindmap', 'kanban', 'venn', 'usecase', 'architecture', 'radar',
]);

function commandToken(stream: StringStream, state: MermaidBodyState, word: string): boolean {
	const { type, structure } = state;
	if (structure === 'requirement' && requirementKeys.has(word) && stream.match(/^[ \t]*:/, false)) return true;
	if (state.note && word === 'end' && stream.match(/^[ \t]+note\b/, false)) {
		state.note = false;
		return true;
	}
	if (!leading[type].has(word) && !((word === 'accTitle' || word === 'accDescr') && type !== 'sankey' && type !== 'railroad')) return false;
	if ((word === 'accTitle' || word === 'accDescr') && !stream.match(/^[ \t]*[:{]/, false)) return false;
	if (!isCommand(stream, state, word)) return false;
	if ((headLabels.has(word) || type === 'sequence' && /^(?:loop|alt|else|opt|par|and|critical|option|break)$/.test(word))
		&& !stream.eol()) state.label = { close: separators.has(type) ? ';' : '', trim: true };
	if (type === 'quadrantChart') {
		if (/^quadrant-[1-4]$/.test(word)) state.label = { close: '', trim: true };
		else if (word === 'x-axis' || word === 'y-axis') state.label = { close: '-->', trim: true };
	}
	if (type === 'state' && word === 'note' && !stream.match(/^[^:]*:/, false)) state.note = true;
	return true;
}

function shapeToken(stream: StringStream, state: MermaidBodyState): BodyToken {
	const { type, statement, field } = state;
	if (!nodeShapes.has(type) || state.metadata || styleCommands.has(statement) || statement === 'accDescr') return null;
	// A series array, C4 call or Architecture icon is structured data.
	if (type === 'architecture' && stream.peek() !== '[' || type === 'radar' && stream.peek() !== '[') return null;
	if (state.atStart || type === 'venn' && field === 0) return null;
	for (const [open, close] of shapes) {
		if (!stream.match(open)) continue;
		// Slashed shapes can close with either slash orientation, depending on the shape.
		const swapped = open === '[/' ? '\\]' : open === '[\\' ? '/]' : null;
		const end = swapped && stream.string.indexOf(close, stream.pos) < 0 ? swapped : close;
		state.label = { close: end };
		return 'operator';
	}
	return null;
}

function graphEdgeToken(stream: StringStream, state: MermaidBodyState): boolean {
	// Link text can be introduced by a bare connector and terminated by a full one.
	const inline = stream.match(/^(--|==|-\.)[ \t]+(?=\S)/, false);
	if (Array.isArray(inline)) {
		const tail = inline[1] === '--' ? '-->' : inline[1] === '==' ? '==>' : '.->';
		const labelStart = stream.pos + inline[0].length;
		const close = stream.string.indexOf(tail, labelStart);
		const comment = stream.string.indexOf('%%', labelStart);
		const separator = stream.string.indexOf(';', labelStart);
		if (close > labelStart && (comment < 0 || close < comment) && (separator < 0 || close < separator)) {
			stream.match(inline[1]!);
			state.label = { close: tail, trim: true };
			return true;
		}
	}
	return Boolean(stream.match(completeConnector));
}

function colonToken(state: MermaidBodyState): BodyToken {
	const { type, statement, structure } = state;
	state.field++;
	if (state.metadata) return 'operator';
	if (statement === 'accTitle' || statement === 'accDescr'
		|| structure === 'requirement' && /^(?:text|docref)$/.test(statement)) {
		state.label = { close: '', trim: true };
	} else if (colonLabels.has(type) && statement !== 'direction'
		&& !(type === 'class' && state.braces > 0 || type === 'class' && statement === 'member')
		&& !(type === 'state' && statement === 'note' && state.note)) {
		state.label = { close: separators.has(type) ? ';' : type === 'timeline' ? ':' : '', trim: true };
	} else if (type === 'requirement' && statement === 'docref') {
		state.label = { close: '', trim: true };
	}
	return 'operator';
}

export function mermaidBodyToken(stream: StringStream, state: MermaidBodyState): BodyToken {
	const { type } = state;
	if (stream.match('%%')) { stream.skipToEnd(); return 'comment'; }
	if (state.note && !stream.match(/^end[ \t]+note\b/, false)) {
		if (state.statement === 'end' && stream.match(/^note\b/)) return 'keyword';
		if (state.statement !== 'note') return displayText(stream, '');
	}
	if (type === 'state' && state.statement === 'end' && stream.match(/^note\b/)) return 'keyword';
	if (type === 'sankey' && state.field < 2) {
		state.atStart = false;
		state.label = { close: ',', trim: true };
		return mermaidLabelToken(stream, state);
	}
	if (type === 'treeView' || type === 'mindmap') {
		if (stream.match(':::')) { state.atStart = false; return 'operator'; }
		if (type === 'treeView') {
			if (stream.match(/^[│├└─]+/)) return 'operator';
			if (stream.match('##')) { state.label = { close: '', trim: true }; return 'operator'; }
			if (stream.match(/^icon(?=\()/)) { state.atStart = false; return 'keyword'; }
		} else if (stream.match(/^::icon(?=\()/)) { state.atStart = false; return 'keyword'; }
	}
	if (/^[\p{L}_]/u.test(stream.peek() ?? '') && state.atStart) {
		const first = stream.match(identifier, false);
		if (Array.isArray(first) && commandTokenAfterWord(stream, state, first[0])) return 'keyword';
		if (type === 'gantt' || type === 'journey' || type === 'timeline' || type === 'quadrantChart') {
			state.atStart = false;
			state.label = { close: ':', trim: true };
			return mermaidLabelToken(stream, state);
		}
		if (type === 'mindmap' && !stream.match(/^[^\s()[\]{}]+(?:[([{>])/, false)) {
			state.atStart = false;
			return displayText(stream, '', true);
		}
	}
	if (type === 'treeView' && state.atStart && stream.match(/^.+?(?=[ \t]+(?:icon\(|:::|##|%%)|$)/)) {
		state.atStart = false;
		return 'string';
	}
	if (type === 'ishikawa') return displayText(stream, '', true);
	if ((type === 'timeline' || type === 'journey' || type === 'gantt' || type === 'quadrantChart') && state.atStart && stream.peek() !== ':') {
		state.atStart = false;
		state.label = { close: ':', trim: true };
		return mermaidLabelToken(stream, state);
	}
	if (state.statement === 'dateFormat' || state.statement === 'axisFormat') return displayText(stream, '', true);
	if (type === 'xychart' && state.statement === 'x-axis') {
		if (stream.match('[')) { state.categories = true; return 'operator'; }
		if (state.categories && stream.match(']')) { state.categories = false; return 'operator'; }
		if (state.categories && stream.match(',')) return 'operator';
		if (state.categories && stream.match(/^[^,%\]]*[^\s,%\]](?=[ \t]*(?:[,\]]|%%|$))/)) return 'string';
	}
	if (!state.metadata && metadataFamilies.has(type) && stream.match('@{')) {
		state.atStart = false;
		state.metadata = 1;
		return 'operator';
	}
	if (graphFamilies.has(type) && !state.metadata && stream.match('|')) {
		state.label = { close: '|' };
		state.atStart = false;
		return 'operator';
	}
	if (type === 'state' && stream.match('[*]')) { state.atStart = false; return 'operator'; }
	if (type === 'state' && stream.match(/^<<(?:choice|fork|join|history)>>/)) return 'keyword';
	if (type === 'class' && stream.match(/^<<[\w-]+>>/)) return 'keyword';
	if (type === 'sequence' && stream.match(/^(?:<<)?-{1,2}(?:>>|\)|>|x)(?:[+-])?|^\+{1,2}(?=[\p{L}_])/u)
		|| type === 'er' && stream.match(/^(?:[|o}{]{2})(?:--|\.\.)[|o}{]{2}/)
		|| type === 'railroad' && stream.match(state.header === 'railroad-peg-beta' ? /^(?:<-|[/!?+*=.&])/ : /^(?:=|[|/*!+?%])/)
		|| edgeFamilies.has(type) && !state.metadata
			&& (graphFamilies.has(type) ? graphEdgeToken(stream, state) : stream.match(completeConnector))) {
		state.atStart = false;
		return 'operator';
	}
	if (type === 'requirement' && stream.match(/^-(?=[ \t])/)) return 'operator';
	const shape = shapeToken(stream, state);
	if (shape) return shape;
	if (styleCommands.has(state.statement) && stream.match(/^[\p{L}_-][\p{L}\p{N}_-]*(?=[ \t]*:)/u)) return 'property';
	if (styleCommands.has(state.statement) && stream.match(/^#[\da-f]{3,8}\b/i)) return 'number';
	if (type === 'gantt' && state.field > 0
		&& stream.match(/^(?:\d{4}-\d{2}-\d{2}(?:T[\d:.Z+-]+)?|\d+(?:\.\d+)?(?:ms|[smhdwMy]))(?![\p{L}\p{N}_])/u)) return 'number';
	if (type === 'packet' && state.field === 0 && stream.match(/^\+/)) return 'operator';
	if (type === 'packet' && state.field === 0 && stream.match(/^-(?=\d)/)) return 'operator';
	if ((state.metadata || numericFamilies.has(type)
		|| state.structure === 'requirement' || state.statement === 'autonumber' || styleCommands.has(state.statement)) && stream.match(numbered)) {
		if (type === 'eventmodeling' && state.statement === 'tf') state.field++;
		state.atStart = false;
		return 'number';
	}
	const word = stream.match(identifier);
	if (Array.isArray(word)) {
		const value = word[0];
		const keyword = inlineKeyword(stream, state, value);
		if (keyword && value === 'as' && type === 'sequence') state.label = { close: ';', trim: true };
		state.field++;
		state.atStart = false;
		return keyword ? 'keyword' : null;
	}
	const bracket = stream.next();
	state.atStart = false;
	switch (bracket) {
		case ':':
			if (type === 'class' && stream.match(/^[ \t]*[+#~-][\p{L}_]/u, false)) state.statement = 'member';
			return colonToken(state);
		case ';':
			if (separators.has(type) && !state.metadata) statementStart(state);
			return 'operator';
		case '{':
			if (state.metadata) state.metadata++;
			else if (state.statement === 'accDescr') {
				state.description = true;
				state.label = { close: '}' };
			} else if (type === 'eventmodeling') state.metadata = 1;
			else if (type === 'er' || type === 'requirement' || type === 'class') {
				state.braces++;
				if (type !== 'class' || state.statement === 'class') state.structure = type;
			}
			return 'operator';
		case '}':
			if (state.metadata) state.metadata--;
			else if (state.braces) {
				state.braces--;
				if (!state.braces) state.structure = null;
			}
			return 'operator';
		case ',': if (type === 'sankey') state.field++; return 'operator';
		case '+': case '-': case '#': case '~':
			return state.structure === 'class' || type === 'class' && state.field >= 1 ? 'operator' : null;
		case '[': case ']': case '(': case ')': case '|': case '=': case '>': case '<':
			return 'operator';
		default: return null;
	}
}

function commandTokenAfterWord(stream: StringStream, state: MermaidBodyState, word: string): boolean {
	stream.pos += word.length;
	if (!commandToken(stream, state, word)) {
		stream.backUp(word.length);
		return false;
	}
	state.statement = word;
	state.atStart = false;
	state.field = 0;
	return true;
}
