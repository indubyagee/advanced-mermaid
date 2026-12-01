import assert from 'node:assert/strict';
import { test } from 'node:test';
import { updateFileSource } from '../src/editor/mermaid-file-view';

void test('standalone source edits preserve untouched line endings and recover CRLF after clear', () => {
	assert.equal(updateFileSource('one\r\ntwo\nthree\r\n', 'one\nedited\nthree\n'), 'one\r\nedited\nthree\r\n');
	assert.equal(updateFileSource('one\r\ntwo\r\n', ''), '');
	assert.equal(updateFileSource('', 'one\ntwo\n', '\r\n'), 'one\r\ntwo\r\n');
	assert.equal(updateFileSource('one\r\ntwo\n', 'one\ntwo\n'), 'one\r\ntwo\n');
});
