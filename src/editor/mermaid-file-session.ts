import { Notice, type App, type TFile } from 'obsidian';
import { history } from '@codemirror/commands';
import { EditorState, Transaction, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { createDetachedEl } from '../dom';
import type { AdvancedMermaidSettings } from '../settings';
import { retainDraft } from './drafts';
import { LiveEditor } from './live-editor';
import { sourceBridge, sourceChange } from './source-bridge';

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

interface FileEditorSurface {
	mount: HTMLElement;
	focus: () => void;
	close: () => void;
	expand?: () => void;
	requestSave?: () => void;
}

export class MermaidFileSessions {
	private readonly sessions = new Map<TFile, MermaidFileSession>();

	constructor(private readonly app: App, private readonly settings: () => AdvancedMermaidSettings) {}

	get(file: TFile): MermaidFileSession | undefined { return this.sessions.get(file); }

	open(file: TFile, source: string, surface: FileEditorSurface): MermaidFileSession {
		const existing = this.get(file);
		if (existing) return existing;
		const session = new MermaidFileSession(this.app, this.settings, file, source, surface);
		this.sessions.set(file, session);
		return session;
	}

	release(session: MermaidFileSession): void {
		if (this.get(session.file) !== session) return;
		this.sessions.delete(session.file);
		session.destroy();
	}

	modified(file: TFile): void { void this.get(file)?.externalChange(); }
	refresh(): void { for (const session of this.sessions.values()) session.editor.refresh(); }
	destroy(): void { for (const session of this.sessions.values()) this.release(session); }
}

/** All file-backed editors use one source buffer, undo history, and save queue per file. */
export class MermaidFileSession {
	readonly editor: LiveEditor;
	readonly element: HTMLElement;
	private readonly parent: EditorView;
	private readonly status: HTMLElement;
	private baseline: string;
	private newline: string;
	private saves = Promise.resolve();
	private conflicted = false;
	private writing?: string;
	private disposed = false;
	private readRevision = 0;

	constructor(private readonly app: App, settings: () => AdvancedMermaidSettings,
		readonly file: TFile, source: string, private readonly surface: FileEditorSurface) {
		this.baseline = source;
		this.newline = firstNewline(source) ?? '\n';
		const document = surface.mount.ownerDocument;
		this.element = createDetachedEl(document, 'div');
		this.status = this.element.createDiv({ attr: { role: 'status' } });
		this.parent = new EditorView({
			parent: createDetachedEl(document, 'div'),
			state: EditorState.create({ doc: normalized(source), extensions: this.parentExtensions() }),
		});
		const bridge = sourceBridge(this.parent, () => ({ bodyFrom: 0, bodyTo: this.parent.state.doc.length, empty: false }));
		this.editor = new LiveEditor(app, settings, bridge, () => file.path, surface.close, surface.expand, true);
		this.element.append(this.editor.element);
	}

	private parentExtensions(): Extension {
		return [history(), EditorView.updateListener.of(update => {
			if (!update.docChanged || this.disposed) return;
			this.editor.syncFromParent(update);
			if (update.transactions.every(transaction => transaction.annotation(Transaction.remote))) return;
			if (this.surface.requestSave) this.surface.requestSave();
			else void this.save();
		})];
	}

	focus(): void { this.surface.focus(); }
	source(): string { return updateFileSource(this.baseline, this.parent.state.doc.toString(), this.newline); }

	save(): Promise<void> {
		this.saves = this.saves.then(() => this.persist());
		return this.saves;
	}

	private async persist(): Promise<void> {
		if (this.disposed || this.conflicted) return;
		const baseline = this.baseline;
		const source = this.source();
		if (source === baseline) return;
		this.writing = source;
		try {
			await this.app.vault.process(this.file, current => {
				if (this.disposed || current !== baseline) throw new Error('The Mermaid file changed on disk.');
				return source;
			});
			this.baseline = source;
			this.status.textContent = '';
		} catch {
			await this.externalChange();
			if (!this.disposed && !this.conflicted) this.status.textContent = 'Could not save Mermaid source. Edit again or reopen the file to retry.';
		} finally { this.writing = undefined; }
	}

	async externalChange(): Promise<void> {
		const revision = ++this.readRevision;
		try {
			const source = await this.app.vault.read(this.file);
			if (revision === this.readRevision) this.receive(source);
		} catch { if (!this.disposed && revision === this.readRevision) this.status.textContent = 'Could not read the Mermaid file.'; }
	}

	receive(source: string): void {
		if (this.disposed || source === this.baseline || source === this.writing || this.conflicted) return;
		this.readRevision++;
		const previous = this.parent.state.doc.toString();
		if (previous !== normalized(this.baseline) || this.editor.hasPendingDraft()) {
			this.conflicted = true;
			this.status.textContent = 'The file changed on disk. Local edits are retained and autosave is paused.';
			const reload = this.status.createEl('button', { text: 'Recover draft and reload file', attr: { type: 'button' } });
			reload.addEventListener('click', () => {
				if (this.editor.isComposing()) { new Notice('Finish composing before reloading the Mermaid file.'); return; }
				void this.app.vault.read(this.file).then(current => {
					if (this.disposed || !this.conflicted || this.editor.isComposing()) return;
					retainDraft(this.editor.recoveryDraft('Mermaid file changed on disk'));
					this.readRevision++;
					this.baseline = current;
					this.newline = firstNewline(current) ?? this.newline;
					this.conflicted = false;
					this.status.textContent = '';
					this.parent.setState(EditorState.create({ doc: normalized(current), extensions: this.parentExtensions() }));
					this.editor.resetFromSource();
				}).catch(() => { new Notice('Could not reload the Mermaid file.'); });
			});
			return;
		}
		this.baseline = source;
		this.newline = firstNewline(source) ?? this.newline;
		const changes = sourceChange(previous, normalized(source));
		if (changes) this.parent.dispatch({ changes, annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)] });
	}

	destroy(): void {
		if (this.disposed) return;
		this.disposed = true;
		const unfinished = this.conflicted || this.parent.state.doc.toString() !== normalized(this.baseline) || this.editor.hasPendingDraft();
		this.editor.destroy(unfinished ? 'Mermaid file closed with unsaved source' : undefined);
		this.parent.destroy();
		this.element.remove();
	}
}
