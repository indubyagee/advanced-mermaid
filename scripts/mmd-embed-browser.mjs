import assert from 'node:assert/strict';

export async function runMmdEmbedChecks(page) {
	const result = await page.evaluate(async () => {
		const graph = label => 'flowchart LR\r\nA[' + label + '] --> B\r\n';
		const file = { path: 'notes/diagram.mmd', extension: 'mmd' };
		const other = { path: 'other/diagram.mmd', extension: 'mmd' };
		const files = new Map([[file, graph('First')], [other, graph('Other folder')]]);
		const host = document.body.createDiv();
		const expanded = document.body.createDiv();
		const origin = { view: { containerEl: host } };
		const screen = Object.create(fixture.FullScreenView.prototype);
		let shown = false;
		const leaf = { view: screen, setViewState: async () => { shown = true; }, detach: () => {
			shown = false;
			void screen.onClose();
			expanded.replaceChildren();
		} };
		Object.assign(screen, { leaf, contentEl: expanded });
		const resolutions = [];
		let beforeWrite;
		let reads = 0;
		const app = {
			...fixture.app,
			vault: { ...fixture.app.vault, getAbstractFileByPath: path => [...files.keys()].find(item => item.path === path),
				read: async target => { reads++; return files.get(target); },
				process: async (target, process) => {
					beforeWrite?.();
					files.set(target, process(files.get(target)));
					embeds.modified(target.path);
				} },
			metadataCache: { getFirstLinkpathDest(link, note) {
				resolutions.push([link, note]);
				return link === 'other/diagram.mmd' ? other : link === 'diagram.mmd' && note === 'InlineEditor.md' ? file : null;
			} },
			workspace: { ...fixture.app.workspace, getLeavesOfType: () => shown ? [leaf] : [],
				getLeaf: () => leaf, revealLeaf: async () => {}, iterateAllLeaves: callback => callback(origin) },
		};
		const settings = fixture.normalizeSettings(null);
		const fullScreen = new fixture.FullScreenEditor(app.workspace, () => settings.liveEditor.fullScreen);
		const sessions = new fixture.MermaidFileSessions(app, () => settings);
		const embeds = new fixture.MermaidEmbeds(app, () => settings, sessions, fullScreen);
		const language = new fixture.Language(fixture.defineLanguageFacet(), fixture.markdownParser.configure({
			defineNodes: ['formatting-embed'],
			parseInline: [{ name: 'FixtureWikilink', before: 'Image', parse(context, next, position) {
				if (next !== 33 || context.slice(position, position + 3) !== '![[') return -1;
				return context.addElement(context.elt('formatting-embed', position, position + 3));
			} }],
		}));
		const note = 'Before\n\n![[diagram.mmd]]\n\n![[diagram.mmd]]\n\n![[other/diagram.mmd]]\n\n`![[diagram.mmd]]`';
		const view = new fixture.EditorView({ parent: host, state: fixture.EditorState.create({
			doc: note, extensions: [language, fixture.history(), fixture.editorInfoField, fixture.editorLivePreviewField, fixture.mmdEmbedExtension(embeds)],
		}) });
		const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		const mounts = () => [...host.querySelectorAll('.advanced-mermaid-embed')];
		const diagrams = label => mounts().filter(mount => mount.querySelector('svg.pele')?.textContent.includes(label)).length;
		const click = (parent, name) => [...parent.querySelectorAll('button')].find(button => button.textContent === name && !button.hidden).click();
		const nested = parent => fixture.EditorView.findFromDOM(fixture.sourceRoot(parent).querySelector('.cm-editor'));
		const replace = (parent, source) => {
			const editor = nested(parent);
			editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: source } });
		};
		try {
			await paint();
			if (!mounts().length) throw Error('Missing mounts ' + fixture.syntaxTree(view.state).toString());
			const resolution = mounts().length === 3 && diagrams('First') === 2 && diagrams('Other folder') === 1 &&
				resolutions.every(([, path]) => path === 'InlineEditor.md');
			view.dispatch({ selection: { anchor: note.indexOf('diagram.mmd') + 2 } });
			await paint();
			const revealed = mounts().length === 2 && view.contentDOM.textContent.includes('![[diagram.mmd]]');
			view.dispatch({ selection: { anchor: 0 } });
			await paint();
			click(mounts()[0], 'Live editor');
			const original = sessions.get(file);
			click(mounts()[1], 'Live editor');
			const oneOwner = !!original && sessions.get(file) === original && host.querySelectorAll('.advanced-mermaid-editor').length === 1;
			replace(host, graph('Inline').replaceAll('\r\n', '\n'));
			await original.save();
			await paint();
			const refreshed = diagrams('Inline') === 1 && files.get(file) === graph('Inline') && files.get(other) === graph('Other folder');
			click(mounts()[0], 'Open full-screen');
			await paint();
			const moved = expanded.contains(original.editor.element) && !host.contains(original.editor.element);
			nested(expanded).contentDOM.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', ctrlKey: true, bubbles: true, cancelable: true }));
			await original.save();
			const preservedUndo = files.get(file) === graph('First') && view.state.doc.toString() === note;
			click(expanded, 'Return to note');
			await paint();
			const returned = host.contains(original.editor.element) && sessions.get(file) === original;
			files.set(file, graph('External'));
			await original.externalChange();
			embeds.modified(file.path);
			await paint();
			const external = nested(host).state.doc.toString().includes('External') && diagrams('External') === 1;
			beforeWrite = () => { files.set(file, graph('New on disk')); beforeWrite = undefined; };
			replace(host, graph('Local draft').replaceAll('\r\n', '\n'));
			await original.save();
			const conflict = files.get(file) === graph('New on disk') && host.textContent.includes('autosave is paused');
			click(host, 'Recover draft and reload file');
			await paint();
			const recovered = nested(host).state.doc.toString().includes('New on disk') &&
				fixture.recoveryDrafts().some(draft => draft.file === file.path && draft.source.includes('Local draft'));
			click(mounts()[0], 'Open full-screen');
			await paint();
			view.destroy();
			const readCount = reads;
			embeds.modified(file.path);
			replace(expanded, graph('After unmount').replaceAll('\r\n', '\n'));
			await original.save();
			const survivesUnmount = sessions.get(file) === original && files.get(file) === graph('After unmount');
			click(expanded, 'Return to note');
			await paint();
			const disposed = !sessions.get(file) && reads === readCount;
			return { resolution, revealed, oneOwner, refreshed, moved, preservedUndo, returned, external, conflict, recovered, survivesUnmount, disposed };
		} finally {
			view.destroy();
			embeds.destroy();
			fullScreen.destroy();
			sessions.destroy();
			host.remove();
			expanded.remove();
		}
	});
	for (const [behavior, passed] of Object.entries(result)) assert.equal(passed, true, 'Mermaid embeds: ' + behavior);
	console.log('Mermaid embed checks:', JSON.stringify(result));
}
