import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mmdLinkpath } from '../src/editor/mmd-link';

void test('whole-file Mermaid links keep the vault path and discard the display alias', () => {
	assert.equal(mmdLinkpath('diagram.mmd'), 'diagram.mmd');
	assert.equal(mmdLinkpath(' Diagrams/Flow #1.mmd '), undefined);
	assert.equal(mmdLinkpath('Diagrams/Flow Chart.MMD|Preview'), 'Diagrams/Flow Chart.MMD');
	assert.equal(mmdLinkpath('diagram.mmd|400x300'), 'diagram.mmd');
});

void test('non-vault targets and unsupported extensions or subpaths are ignored', () => {
	for (const target of ['diagram.svg', 'diagram.mermaid', 'diagram.mmd#heading', '', 'https://example.org/diagram.mmd', '//example.org/diagram.mmd']) {
		assert.equal(mmdLinkpath(target), undefined, target);
	}
});
