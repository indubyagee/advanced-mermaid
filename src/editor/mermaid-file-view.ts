import { Notice, TextFileView, type TFile, type WorkspaceLeaf } from 'obsidian';
import { history } from '@codemirror/commands';
import { EditorState, Transaction } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type { AdvancedMermaidSettings } from '../settings';
import { createDetachedEl } from '../dom';
import { retainDraft } from './drafts';
import { LiveEditor } from './live-editor';
import { sourceBridge, sourceChange } from './source-bridge';

export const mermaidFileViewType = 'advanced-mermaid-file';

interface FileSession {
	file: TFile;
	parent: EditorView;
	editor: LiveEditor;
	baseline: string;
	newline: string;
	saves: Promise<void>;
	conflicted: boolean;
	writing?: string;
}

const normalized = (source: string): string => source.replace(/\r\n?/g, '\n');
const firstNewline = (source: string): string | undefined => /\r\n|\r|\n/.exec(source)?.[0];

// Preserve the original bytes on either side of the edit, including mixed line endings.
export function updateFileSource(previous: string, next: string, fallbackNewline = '\n'): string {
	const change = sourceChange(normalized(previous), next);
	if (!change) return previous;
	const rawOffset = (position: number): number => {
		let offset = 0;
		for (let index = 0; index < position; index++, offset++) {
			if (previous[offset] === '\r' && previous[offset + 1] === '\n') offset++;
		}
		return offset;
	};
	const from = rawOffset(change.from);
	const to = rawOffset(change.to);
	const newline = firstNewline(previous.slice(from, to)) ?? firstNewline(previous) ?? fallbackNewline;
	return previous.slice(0, from) + change.insert.replaceAll('\n', newline) + previous.slice(to);
}

/** A vault file owns its editor and save queue independently of note-backed sessions. */
export class MermaidFileView extends TextFileView {
	private session?: FileSession;
	private status?: HTMLElement;

	constructor(leaf: WorkspaceLeaf, private readonly settings: () => AdvancedMermaidSettings,
		private readonly owners: Map<TFile, MermaidFileView>) {
		super(leaf);
		this.contentEl.addClass('advanced-mermaid-full-screen-view');
		this.registerEvent(this.app.vault.on('modify', file => {
			const session = this.session;
			if (session && session.file === file) void this.externalChange(session);
		}));
	}

	getViewType(): string { return mermaidFileViewType; }
	canAcceptExtension(extension: string): boolean { return extension === 'mmd'; }
	getViewData(): string {
		return this.session ? updateFileSource(this.session.baseline, this.session.parent.state.doc.toString(), this.session.newline) : this.data;
	}

	setViewData(data: string, clear: boolean): void {
		const file = this.file;
		if (!file) return;
		if (!clear && this.session?.file === file) { this.receive(this.session, data); return; }
		this.clear();
		this.data = data;
		const owner = this.owners.get(file);
		if (owner) {
			this.contentEl.createEl('p', { text: 'This diagram is already open for editing.' });
			const open = this.contentEl.createEl('button', { text: 'Open live editor' });
			open.addEventListener('click', () => {
				const current = this.owners.get(file);
				if (current) void this.app.workspace.revealLeaf(current.leaf);
				else void this.app.vault.read(file).then(source => {
					if (this.file === file) this.setViewData(source, true);
				}).catch(() => { new Notice('Could not reopen the Mermaid file.'); });
			});
			return;
		}

		const parent = new EditorView({
			parent: createDetachedEl(this.contentEl.ownerDocument, 'div'),
			state: EditorState.create({ doc: normalized(data), extensions: [history(), EditorView.updateListener.of(update => {
				if (!update.docChanged || this.session?.parent !== update.view) return;
				this.session.editor.syncFromParent(update);
				if (!update.transactions.every(transaction => transaction.annotation(Transaction.remote))) this.requestSave();
			})] }),
		});
		const bridge = sourceBridge(parent, () => ({ bodyFrom: 0, bodyTo: parent.state.doc.length, empty: false }));
		const editor = new LiveEditor(this.app, this.settings, bridge, () => file.path, () => {
			if (editor.canClose()) this.leaf.detach();
		});
		this.session = { file, parent, editor, baseline: data, newline: firstNewline(data) ?? '\n', saves: Promise.resolve(), conflicted: false };
		this.owners.set(file, this);
		this.status = this.contentEl.createDiv({ attr: { role: 'status' } });
		this.contentEl.append(editor.element);
		editor.setFullScreen(true);
	}

	refresh(): void { this.session?.editor.refresh(); }

	async save(clear = false): Promise<void> {
		const session = this.session;
		if (session) {
			session.saves = session.saves.then(() => this.persist(session));
			await session.saves;
		}
		if (clear && this.session === session) this.clear();
	}

	private async persist(session: FileSession): Promise<void> {
		if (this.session !== session || session.conflicted) return;
		const baseline = session.baseline;
		const source = updateFileSource(baseline, session.parent.state.doc.toString(), session.newline);
		if (source === baseline) return;
		session.writing = source;
		try {
			await this.app.vault.process(session.file, current => {
				if (current !== baseline) throw new Error('The Mermaid file changed on disk.');
				return source;
			});
			session.baseline = source;
			this.data = source;
		} catch {
			await this.externalChange(session);
			if (this.session === session && !session.conflicted) this.status!.textContent = 'Could not save Mermaid source. Edit again or reopen the file to retry.';
		} finally { session.writing = undefined; }
	}

	private async externalChange(session: FileSession): Promise<void> {
		try { this.receive(session, await this.app.vault.read(session.file)); }
		catch { if (this.session === session) this.status!.textContent = 'Could not read the Mermaid file.'; }
	}

	private receive(session: FileSession, source: string): void {
		if (this.session !== session || source === session.baseline || source === session.writing || session.conflicted) return;
		const previous = session.parent.state.doc.toString();
		if (previous !== normalized(session.baseline) || session.editor.hasPendingDraft()) {
			session.conflicted = true;
			this.status!.textContent = 'The file changed on disk. Local edits are retained and autosave is paused.';
			const reload = this.status!.createEl('button', { text: 'Recover draft and reload file' });
			reload.addEventListener('click', () => {
				void this.app.vault.read(session.file).then(current => {
					if (this.session === session) this.setViewData(current, true);
				}).catch(() => { new Notice('Could not reload the Mermaid file.'); });
			});
			return;
		}
		session.baseline = source;
		session.newline = firstNewline(source) ?? session.newline;
		this.data = source;
		const changes = sourceChange(previous, normalized(source));
		if (changes) session.parent.dispatch({ changes, annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)] });
	}

	clear(): void {
		const session = this.session;
		if (session) {
			const source = session.parent.state.doc.toString();
			if (session.conflicted || source !== normalized(session.baseline)) {
				retainDraft({ file: session.file.path, source, css: '', reason: 'Mermaid file closed with unsaved source' });
			}
			session.editor.destroy();
			session.parent.destroy();
			this.owners.delete(session.file);
		}
		this.session = undefined;
		this.status = undefined;
		this.data = '';
		this.contentEl.empty();
	}
}
