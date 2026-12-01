import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flowchartEdgeMotion } from '../src/rendering/edge-motion';

void test('edge motion uses the parsed edge IDs and supported speeds', () => {
	const source = 'flowchart LR\nA e1@--> B e2@--> C e3@--> D e4@--> E\n' +
		'e1@{ animate: true }\ne2@{ animation: fast }\ne3@{ animate: false }\n%% e4@{ animate: true }';
	assert.deepEqual([...flowchartEdgeMotion(source)], [['e1', 'slow'], ['e2', 'fast']]);
	assert.equal(flowchartEdgeMotion('flowchart LR\nA[unfinished\n%% animate: true').size, 0);
});
