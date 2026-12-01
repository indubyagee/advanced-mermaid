import { Notice, TextFileView, type WorkspaceLeaf } from 'obsidian';
import type { MermaidFileSession, MermaidFileSessions } from './mermaid-file-session';

export { updateFileSource } from './mermaid-file-session';
export const mermaidFileViewType = 'advanced-mermaid-file';

export class MermaidFileView extends TextFileView {
	private session?: MermaidFileSession;

	constructor(leaf: WorkspaceLeaf, private readonly sessions: MermaidFileSessions) {
		super(leaf);
		this.contentEl.addClass('advanced-mermaid-full-screen-view');
	}

	getViewType(): string { return mermaidFileViewType; }
	canAcceptExtension(extension: string): boolean { return extension === 'mmd'; }
	getViewData(): string { return this.session?.source() ?? this.data; }

	setViewData(data: string, clear: boolean): void {
		const file = this.file;
		if (!file) return;
		if (!clear && this.session?.file === file) { this.session.receive(data); return; }
		this.clear();
		this.data = data;
		if (this.sessions.get(file)) {
			this.contentEl.createEl('p', { text: 'This diagram is already open for editing.' });
			const open = this.contentEl.createEl('button', { text: 'Open live editor', attr: { type: 'button' } });
			open.addEventListener('click', () => {
				const current = this.sessions.get(file);
				if (current) current.focus();
				else void this.app.vault.read(file).then(source => {
					if (this.file === file) this.setViewData(source, true);
				}).catch(() => { new Notice('Could not reopen the Mermaid file.'); });
			});
			return;
		}
		const session = this.sessions.open(file, data, {
			mount: this.contentEl,
			focus: () => { void this.app.workspace.revealLeaf(this.leaf).then(() => session.editor.focus()); },
			close: () => { if (session.editor.canClose()) this.leaf.detach(); },
			requestSave: () => this.requestSave(),
		});
		this.session = session;
		this.contentEl.append(session.element);
		session.editor.setFullScreen(true);
	}

	async save(clear = false): Promise<void> {
		const session = this.session;
		await session?.save();
		if (clear && this.session === session) this.clear();
	}

	clear(): void {
		if (this.session) this.sessions.release(this.session);
		this.session = undefined;
		this.data = '';
		this.contentEl.empty();
	}
}
