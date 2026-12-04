import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState, Transaction } from '@codemirror/state';
import { history, undo } from '@codemirror/commands';
import { ensureSyntaxTree, highlightingFor } from '@codemirror/language';
import { highlightTree } from '@lezer/highlight';
import { parse, type DiagramType } from 'pele';
import { sourceLanguage } from '../src/editor/languages';
import { DIAGRAM_SYNTAX } from '../src/editor/syntax/catalog';
import { indentFold } from '../src/editor/source-tools';
import { detectDiagramType, preparePeleSource } from '../src/rendering/pele-source';

function tokens(source: string | EditorState, mode: 'mermaid' | 'css' = 'mermaid') {
	const state = typeof source === 'string' ? EditorState.create({ doc: source, extensions: sourceLanguage(mode) }) : source;
	const result: { text: string; style: string }[] = [];
	const tree = ensureSyntaxTree(state, state.doc.length, 1000)!;
	highlightTree(tree, { style: tags => highlightingFor(state, tags) }, (from, to, style) => result.push({ text: state.doc.sliceString(from, to), style }));
	return result;
}

void test('source highlights every catalog declaration and compatibility aliases', () => {
	for (const declaration of [...DIAGRAM_SYNTAX.map(item => item.declaration), 'graph', 'flowchart-elk', 'agentflow', 'xychart', 'sankey', 'block', 'packet', 'architecture', 'treemap', 'ishikawa']) {
		assert.deepEqual(tokens(declaration), [{ text: declaration, style: 'am-source-declaration' }], declaration);
	}
});

void test('source distinguishes YAML, directives, keywords, connectors, labels and comments', () => {
	const source = '---\ntitle: "Example"\nconfig:\n  theme: base # comment\n---\n%%{init: {"theme": "base"}}%%\nflowchart TD\nsubgraph Group\n A-->B["Quoted label"] %% note\nend';
	const highlighted = tokens(source);
	for (const [text, style] of [['title:', 'frontmatter-key'], ['"Example"', 'frontmatter-value'], ['base', 'frontmatter-value'], ['# comment', 'comment'],
		['%%{init: {"theme": "base"}}%%', 'directive'], ['flowchart', 'declaration'], ['subgraph', 'keyword'], ['-->', 'operator'], ['"Quoted label"', 'string'], ['%% note', 'comment']]) {
		assert.ok(highlighted.some(item => item.text === text && item.style === 'am-source-' + style), JSON.stringify({ text, highlighted }));
	}
	assert.deepEqual(tokens('weekend graphNode subgraphical A-->>B').filter(item => item.style !== 'am-source-operator'), []);
	for (const [header, statement, keyword] of [['xychart', 'x-axis [A, B]', 'x-axis'], ['radar-beta', 'curve series{1, 2}', 'curve'], ['sequenceDiagram', 'participant A', 'participant'], ['flowchart', 'classDef custom fill:#fff', 'classDef']]) {
		assert.ok(tokens(`${header}\n${statement}`).some(item => item.text === keyword && item.style === 'am-source-keyword'), statement);
	}
	for (const [header, connector] of [['flowchart', 'o--o'], ['flowchart', '<-->'], ['flowchart', '-.->'], ['sequenceDiagram', '-->>'], ['erDiagram', '}o--||']]) {
		assert.ok(tokens(`${header}\nA ${connector} B`).some(item => item.text === connector && item.style === 'am-source-operator'), connector);
	}
});

void test('the declaration and statement roles keep keywords out of IDs and display text', () => {
	assert.deepEqual(tokens('%% before\r\ngraph LR; end[東京 42] -->|end --> graph| graph; end'), [
		{ text: '%% before', style: 'am-source-comment' }, { text: 'graph', style: 'am-source-declaration' },
		{ text: 'LR', style: 'am-source-keyword' }, { text: ';', style: 'am-source-operator' },
		{ text: '[', style: 'am-source-operator' }, { text: '東京 42', style: 'am-source-string' },
		{ text: ']', style: 'am-source-operator' }, { text: '-->|', style: 'am-source-operator' },
		{ text: 'end --> graph', style: 'am-source-string' }, { text: '|', style: 'am-source-operator' },
		{ text: ';', style: 'am-source-operator' }, { text: 'end', style: 'am-source-keyword' },
	]);
	assert.deepEqual(tokens('sequenceDiagramPrefix\nflowchart\nA --> B %% comment'), [{ text: '%% comment', style: 'am-source-comment' }]);
	assert.deepEqual(tokens('flowchart\nA-->overflow'), [
		{ text: 'flowchart', style: 'am-source-declaration' }, { text: '-->', style: 'am-source-operator' },
	]);
	assert.ok(tokens('flowchart\naccDescr {\n title --> 42\n}\nA-->B').some(token => token.text === 'title --> 42' && token.style === 'am-source-string'));
});

void test('frontmatter distinguishes keys from flow, list and multiline values', () => {
	const source = `\n---\nconfig: {"quoted key":12, theme: dark}\nitems:\n  - name: 'It''s a value'
    count: 2
description: |-
  looks like a key: still a value
title: "Unfinished
  still quoted`;
	const highlighted = tokens(source);
	const texts = (type: string) => highlighted.filter(item => item.style === 'am-source-frontmatter-' + type).map(item => item.text);
	assert.deepEqual(texts('key'), ['config:', '"quoted key":', 'theme:', 'items:', 'name:', 'count:', 'description:', 'title:']);
	assert.deepEqual(texts('value'), ['12', 'dark', "'It''s a value'", '2', '|-', '  looks like a key: still a value', '"Unfinished', '  still quoted']);
	assert.ok(tokens('---\nconfig: {theme: base\n---\nflowchart TD').some(item => item.style === 'am-source-declaration'));
});

void test('incomplete quoted labels and directives retain styling through continued edits', () => {
	assert.equal(tokens('flowchart TD\n A["unfinished\nstill quoted').filter(item => item.style === 'am-source-string').map(item => item.text).join('\n'), '"unfinished\nstill quoted');
	const open = '%%{init:\n {"theme": "dark"}\n';
	assert.ok(tokens(open).every(item => item.style === 'am-source-directive'));
	assert.ok(tokens(open + '}%%\nflowchart TD').some(item => item.text === 'flowchart' && item.style === 'am-source-declaration'));
	assert.ok(tokens('A["escaped \\" end"]').some(item => item.style === 'am-source-string' && item.text === '"escaped \\" end"'));
	assert.ok(tokens('.node { --node-fill: #abcdef; }', 'css').some(item => item.style === 'am-source-property'));
});


type Sample = readonly [header: string, body: string, ...spans: readonly [text: string, style: string][]];
const highlightSamples = {
	flowchart: ['flowchart', 'A@{ shape: rect, label: "Start" }\nA -- review style --> B\nclassDef custom fill:#abc', ['shape', 'keyword'], ['"Start"', 'string'], ['review style', 'string'], ['fill', 'property'], ['#abc', 'number']],
	agentflow: ['agentflow', 'A@{ shape: input, label: "Intake" } --> B[Review]', ['shape', 'keyword'], ['Review', 'string']],
	swimlane: ['swimlane-beta', 'subgraph lane [Intake]\n A[Task] --> B[Review]\nend', ['subgraph', 'keyword'], ['Intake', 'string'], ['end', 'keyword']],
	block: ['block-beta', 'columns 3\nA["Wide"]:2', ['columns', 'keyword'], ['"Wide"', 'string'], ['2', 'number']],
	sequence: ['sequenceDiagram', 'participant A as Actor\nA->>B: actor -- end', ['participant', 'keyword'], ['as', 'keyword'], ['Actor', 'string'], ['->>', 'operator'], ['actor -- end', 'string']],
	class: ['classDiagram', 'class Item {\n  +String name\n}\nItem <|-- Child : class style', ['class', 'keyword'], ['+', 'operator'], ['<|--', 'operator'], ['class style', 'string']],
	state: ['stateDiagram-v2', '[*] --> Ready\nReady --> Done : end', ['[*]', 'operator'], ['-->', 'operator'], ['end', 'string']],
	er: ['erDiagram', 'CUSTOMER {\n string id PK\n}\nCUSTOMER ||--o{ ORDER : places 42', ['PK', 'keyword'], ['||--o{', 'operator'], ['places 42', 'string']],
	requirement: ['requirementDiagram', 'requirement item {\n id: 1\n text: Required behavior\n risk: low\n verifymethod: test\n}', ['requirement', 'keyword'], ['id', 'keyword'], ['1', 'number'], ['Required behavior', 'string'], ['low', 'keyword'], ['test', 'keyword']],
	usecase: ['usecase-beta', 'actor User\nLogin(Sign in)\nUser --> Login', ['actor', 'keyword'], ['Sign in', 'string'], ['-->', 'operator']],
	c4: ['C4Context', 'Person(user, "User")\nSystem(system, "System")\nRel(user, system, "Uses")', ['Person', 'keyword'], ['Rel', 'keyword'], ['"Uses"', 'string']],
	architecture: ['architecture-beta', 'service server(server)[Server]\nservice db(database)[Database]\nserver:R --> L:db', ['service', 'keyword'], ['Server', 'string'], ['R', 'keyword'], ['L', 'keyword']],
	gantt: ['gantt', 'dateFormat YYYY-MM-DD\nTask :done, task1, 2026-01-01, 2d', ['dateFormat', 'keyword'], ['YYYY-MM-DD', 'string'], ['Task', 'string'], ['done', 'keyword'], ['2026-01-01', 'number'], ['2d', 'number']],
	gitGraph: ['gitGraph', 'commit id: "first" type: HIGHLIGHT\nbranch feature order: 2', ['commit', 'keyword'], ['id', 'keyword'], ['"first"', 'string'], ['HIGHLIGHT', 'keyword'], ['2', 'number']],
	timeline: ['timeline', 'section Releases\n2026 : Launch : Follow up', ['section', 'keyword'], ['Releases', 'string'], ['2026', 'string'], ['Launch', 'string'], ['Follow up', 'string']],
	journey: ['journey', 'section Check in\nFind ticket: 5: Reader, Desk', ['section', 'keyword'], ['Find ticket', 'string'], ['5', 'number']],
	eventmodeling: ['eventmodeling', 'tf 01 cmd PlaceOrder { pickupDays: 3 }', ['tf', 'keyword'], ['01', 'number'], ['cmd', 'keyword'], ['pickupDays', 'keyword'], ['3', 'number']],
	pie: ['pie', '"Slice": 3.5', ['"Slice"', 'string'], ['3.5', 'number']],
	xychart: ['xychart-beta', 'x-axis [A, B]\nbar [10, -20]', ['x-axis', 'keyword'], ['A', 'string'], ['bar', 'keyword'], ['10', 'number'], ['-20', 'number']],
	quadrantChart: ['quadrantChart', 'x-axis Low --> High\nquadrant-1 Do it\nItem: [0.3, 0.6]', ['quadrant-1', 'keyword'], ['Low', 'string'], ['High', 'string'], ['Do it', 'string'], ['Item', 'string'], ['0.3', 'number']],
	radar: ['radar-beta', 'axis a["Access"], b["Time"]\ncurve score{1, 2}\nshowLegend true', ['axis', 'keyword'], ['"Access"', 'string'], ['curve', 'keyword'], ['true', 'keyword']],
	sankey: ['sankey-beta', '"A, B",Target,1.25', ['"A, B"', 'string'], ['Target', 'string'], ['1.25', 'number']],
	packet: ['packet-beta', '0-7: "Flags"\n+8: "Version"', ['0', 'number'], ['-', 'operator'], ['7', 'number'], ['"Flags"', 'string'], ['"Version"', 'string']],
	treemap: ['treemap-beta', '"Group"\n  "Item": 10', ['"Group"', 'string'], ['"Item"', 'string'], ['10', 'number']],
	venn: ['venn-beta', 'set A[Theory]: 20\nset B[Practice]: 15\nunion A,B[Applied]: 6', ['set', 'keyword'], ['Theory', 'string'], ['union', 'keyword'], ['Applied', 'string'], ['6', 'number']],
	mindmap: ['mindmap', 'root((Root))\n  Branch', ['((', 'operator'], ['Root', 'string'], ['Branch', 'string']],
	kanban: ['kanban', 'column[Column]\n  card[Task]@{ priority: "High" }', ['Task', 'string'], ['priority', 'keyword'], ['"High"', 'string']],
	treeView: ['treeView-beta', 'root/\n└── core.ts icon(file) :::highlight ## Core API', ['root/', 'string'], ['└──', 'operator'], ['core.ts', 'string'], ['icon', 'keyword'], ['Core API', 'string']],
	ishikawa: ['ishikawa-beta', 'Problem\n  Category\n    Cause 42', ['Problem', 'string'], ['Category', 'string'], ['Cause 42', 'string']],
	cynefin: ['cynefin-beta', 'clear\n  "Task"', ['clear', 'keyword'], ['"Task"', 'string']],
	wardley: ['wardley-beta', 'component A [0.5, 0.5]', ['component', 'keyword'], ['0.5', 'number']],
	railroad: ['railroad-beta', 'rule = terminal("value");', ['=', 'operator'], ['terminal', 'keyword'], ['"value"', 'string']],
	info: ['info', 'showInfo', ['showInfo', 'keyword']],
} satisfies Record<DiagramType, Sample>;

for (const [type, [header, body, ...spans]] of Object.entries(highlightSamples)) {
	void test('source highlights representative ' + type + ' constructs', () => {
		const source = header + '\n' + body;
		assert.equal(detectDiagramType(source), type);
		assert.doesNotThrow(() => parse(preparePeleSource(source).source));
		const highlighted = tokens(source);
		for (const [text, style] of spans) {
			assert.ok(highlighted.some(token => token.text === text && token.style === 'am-source-' + style),
				JSON.stringify({ type, text, style, highlighted }));
		}
	});
}

void test('header edits and undo reclassify existing body lines in the same editor state', () => {
	const initial = 'flowchart\nparticipant A\n' + 'A --> B\n'.repeat(250) + 'participant Last';
	let state = EditorState.create({ doc: initial, extensions: [sourceLanguage('mermaid'), history()] });
	const participants = () => tokens(state).filter(token => token.text === 'participant' && token.style === 'am-source-keyword');
	assert.equal(participants().length, 0);
	state = state.update({ changes: { from: 0, to: 9, insert: 'sequenceDiagram' }, annotations: Transaction.userEvent.of('input.type') }).state;
	assert.equal(participants().length, 2);
	assert.equal(undo({ state, dispatch: transaction => { state = transaction.state; } }), true);
	assert.equal(state.doc.toString(), initial);
	assert.equal(participants().length, 0);
});

void test('directive quotes protect closing text and malformed lines recover without editing source', () => {
	const initial = '%%{init: {"name":"}%% quoted"}\n';
	let state = EditorState.create({ doc: initial, extensions: sourceLanguage('mermaid') });
	assert.deepEqual(tokens(state), [{ text: initial.trimEnd(), style: 'am-source-directive' }]);
	state = state.update({ changes: { from: state.doc.length, insert: '}%% flowchart LR\nA["' + 'x'.repeat(46_000) } }).state;
	assert.ok(tokens(state).some(token => token.text === 'flowchart' && token.style === 'am-source-declaration'));
	const repair = '"]\nsubgraph Group\nend';
	state = state.update({ changes: { from: state.doc.length, insert: repair } }).state;
	assert.ok(tokens(state).some(token => token.text === 'subgraph' && token.style === 'am-source-keyword'));
	assert.ok(state.doc.toString().endsWith(repair));
});

void test('Railroad preserves notation-specific grammar operators', () => {
	for (const [header, rule, operator] of [
		['railroad-ebnf-beta', 'rule = "first" | "second";', '|'],
		['railroad-abnf-beta', 'rule = "first" / "second";', '/'],
		['railroad-peg-beta', 'rule <- "first" / "second";', '<-'],
	]) {
		assert.ok(tokens(header + '\n' + rule).some(token => token.text === operator && token.style === 'am-source-operator'), header);
	}
});

function folded(source: string, line: number, tabSize = 4): string | null {
	const state = EditorState.create({ doc: source, extensions: EditorState.tabSize.of(tabSize) });
	const header = state.doc.line(line);
	const range = indentFold(state, header.from, header.to);
	return range ? state.doc.sliceString(range.from, range.to) : null;
}

void test('indent folds contain real children and retain headers, dedents and closing statements', () => {
	for (const source of [
		'---\nconfig:\n  flowchart:\n    curve: basis\n  theme: base\n---\nflowchart TD',
		'treeView-beta\nroot/\n  folder/\n    file.txt\n  sibling.txt\nother/',
		'mindmap\nroot\n  Child\n    Leaf\n  Sibling\nOther',
		'flowchart TD\nsubgraph Group\n  subgraph Nested\n    A-->B\n  end\nend\nC-->D',
	]) {
		assert.ok(folded(source, 2));
		assert.equal(folded(source, 3), '\n' + source.split('\n')[3]);
		assert.equal(folded(source, 4), null);
	}
	assert.equal(folded('state Group {\n  A --> B\n}\nC', 1), '\n  A --> B');
	assert.equal(folded('.node {\n  --node-fill: red;\n}\n.other {}', 1), '\n  --node-fill: red;');
	assert.equal(folded('end:\n  value: true\nnext:', 1), '\n  value: true');
});

void test('folds skip blank and comment lines, use tab stops, and follow edits', () => {
	assert.equal(folded('root\n\n%% note\n  child\n  %% trailing\n\nnext', 1), '\n\n%% note\n  child');
	assert.equal(folded('root\n  %% no children\n\nnext', 1), null);
	assert.equal(folded('%% comment\n  child', 1), null);
	assert.equal(folded('  end\n    child', 1), null);
	assert.equal(folded('root\n    child\n\tpeer\nnext', 2), null);
	assert.equal(folded('root\n \tchild\n      leaf\nnext', 2), '\n      leaf');
	const state = EditorState.create({ doc: 'root\n  child\nnext' });
	const changed = state.update({ changes: { from: 5, to: 7, insert: '' } }).state;
	assert.equal(indentFold(changed, 0, 4), null);
});
