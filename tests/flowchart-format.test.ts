import assert from 'node:assert/strict';
import test from 'node:test';
import { formatFlowchart } from '../src/editor/flowchart-format';

void test('format flowcharts conservatively and keep a second format unchanged', () => {
	const source = '---\r\ntitle: Sample\r\n---\r\nflowchart LR\r\n%% keep this comment\r\nsubgraph Outer\r\nA[Start here] --> B["Already quoted"]\r\nC[End here] edge@--> D\r\nend\r\n';
	const expected = '---\r\ntitle: Sample\r\n---\r\nflowchart LR\r\n%% keep this comment\r\n  subgraph Outer\r\n    A[Start here] --> B["Already quoted"]\r\n    C["End here"] edge@--> D\r\n  end\r\n';
	assert.equal(formatFlowchart(source, '  '), expected);
	assert.equal(formatFlowchart(expected, '  '), expected);
});

void test('reject other diagram types and malformed flowcharts', () => {
	assert.throws(() => formatFlowchart('sequenceDiagram\nA->>B: hello', '  '), /supports flowcharts/);
	assert.throws(() => formatFlowchart('flowchart LR\nA[unfinished', '  '));
});
