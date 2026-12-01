import { MarkdownRenderChild, Notice, type App, type MarkdownPostProcessorContext, type TFile, type WorkspaceLeaf } from 'obsidian';
import { createDetachedEl } from '../dom';
import { DiagramController } from '../rendering/controller';
import type { AdvancedMermaidSettings } from '../settings';
import type { FullScreenEditor } from './full-screen';
import type { MermaidFileSession, MermaidFileSessions } from './mermaid-file-session';
import { mmdLinkpath } from './mmd-link';

export class MermaidEmbeds {
	private readonly mounts = new Set<MermaidEmbed>();

	constructor(readonly app: App, readonly settings: () => AdvancedMermaidSettings, readonly sessions: MermaidFileSessions,
		readonly fullScreen: FullScreenEditor) {}

	mount(element: HTMLElement, note: string, link: string, inline: boolean): MermaidEmbed {
		return new MermaidEmbed(element, this, note, link, inline);
	}

	track(embed: MermaidEmbed): void { this.mounts.add(embed); }
	unmount(embed: MermaidEmbed): void { this.mounts.delete(embed); }
	modified(path: string): void { for (const embed of this.mounts) if (embed.targetPath === path) void embed.read(); }
	resolve(): void { for (const embed of this.mounts) void embed.resolve(); }
	renamed(previous: string, current: string): void {
		for (const embed of this.mounts) {
			embed.renameNote(previous, current);
			void embed.resolve();
		}
	}
	refresh(): void { for (const embed of this.mounts) embed.refresh(); }
	destroy(): void { for (const embed of this.mounts) embed.unload(); }

	reading(element: HTMLElement, context: MarkdownPostProcessorContext): void {
		// Obsidian replaces or loads these placeholders after the plugin processors run.
		for (const placeholder of Array.from(element.querySelectorAll<HTMLElement>('span.internal-embed[src]'))) {
			const src = placeholder.getAttribute('src');
			const link = src && mmdLinkpath(src);
			// Wikilink placeholders have label text. Markdown image placeholders do not.
			if (!link || !placeholder.textContent || placeholder.closest('.advanced-mermaid-embed')) continue;
			const host = createDetachedEl(placeholder.ownerDocument, 'span');
			placeholder.replaceWith(host);
			context.addChild(this.mount(host, context.sourcePath, link, false));
		}
	}
}

export class MermaidEmbed extends MarkdownRenderChild {
	private readonly status: HTMLElement;
	private readonly preview: HTMLElement;
	private readonly inlineButton: HTMLButtonElement;
	private readonly fullScreenButton: HTMLButtonElement;
	private readonly renderedButton: HTMLButtonElement;
	private target?: TFile;
	private path?: string;
	private source?: string;
	private session?: MermaidFileSession;
	private diagram?: DiagramController;
	private revision = 0;
	private disposed = false;
	private openingFullScreen = false;

	constructor(element: HTMLElement, private readonly embeds: MermaidEmbeds, private note: string,
		private readonly link: string, private readonly inline: boolean) {
		super(element);
		element.addClass('advanced-mermaid-embed');
		const controls = element.createDiv({ cls: 'advanced-mermaid-embed-controls' });
		this.inlineButton = controls.createEl('button', { text: 'Live editor', attr: { type: 'button' } });
		this.fullScreenButton = controls.createEl('button', { text: 'Open full-screen', attr: { type: 'button' } });
		this.renderedButton = controls.createEl('button', { text: 'Rendered view', attr: { type: 'button' } });
		this.status = element.createDiv({ attr: { role: 'status' } });
		this.preview = element.createDiv();
		this.updateControls();
	}

	get targetPath(): string | undefined { return this.path; }
	renameNote(previous: string, current: string): void {
		if (this.note === previous || this.note.startsWith(previous + '/')) this.note = current + this.note.slice(previous.length);
	}
	onload(): void {
		this.disposed = false;
		this.embeds.track(this);
		this.registerDomEvent(this.inlineButton, 'click', () => this.open(false));
		this.registerDomEvent(this.fullScreenButton, 'click', () => this.open(true));
		this.registerDomEvent(this.renderedButton, 'click', () => {
			const session = this.session;
			if (session?.editor.canClose()) void this.finish(session);
		});
		this.updateControls();
		void this.resolve();
	}
	onunload(): void {
		this.disposed = true;
		this.revision++;
		if (!this.openingFullScreen && this.session && !this.embeds.fullScreen.has(this.session.editor)) this.stopEditing(false);
		this.diagram?.destroy();
		this.diagram = undefined;
		this.source = undefined;
		this.preview.empty();
		this.embeds.unmount(this);
	}

	async resolve(): Promise<void> {
		if (this.disposed) return;
		const candidate = this.embeds.app.metadataCache.getFirstLinkpathDest(this.link, this.note);
		const next = candidate?.extension.toLowerCase() === 'mmd' && this.embeds.app.vault.getAbstractFileByPath(candidate.path) === candidate ? candidate : undefined;
		if (next === this.target && next?.path === this.path) {
			if (!next) this.status.textContent = 'Mermaid file unavailable: ' + this.link;
			else if (this.source === undefined) await this.read();
			return;
		}
		if (next !== this.target) this.stopEditing(true);
		this.target = next;
		this.path = next?.path;
		this.revision++;
		this.source = undefined;
		this.diagram?.destroy();
		this.diagram = undefined;
		this.preview.empty();
		this.status.textContent = next ? '' : 'Mermaid file unavailable: ' + this.link;
		this.updateControls();
		if (next) await this.read();
	}

	async read(): Promise<void> {
		const target = this.target;
		if (!target || this.disposed) return;
		const revision = ++this.revision;
		try {
			const source = await this.embeds.app.vault.read(target);
			if (this.disposed || revision !== this.revision) return;
			this.source = source;
			this.status.textContent = '';
			if (this.diagram) this.diagram.setSource(source);
			else if (!this.session) this.render();
		} catch {
			if (this.disposed || revision !== this.revision) return;
			this.source = undefined;
			this.diagram?.destroy();
			this.diagram = undefined;
			this.preview.empty();
			this.status.textContent = 'Could not read Mermaid file: ' + this.link;
		}
		this.updateControls();
	}

	refresh(): void { this.updateControls(); this.diagram?.settingsChanged(); }

	private updateControls(): void {
		const settings = this.embeds.settings().liveEditor;
		this.inlineButton.hidden = !this.inline || !settings.enabled || this.source === undefined || !!this.session;
		this.fullScreenButton.hidden = !settings.fullScreen || this.source === undefined || !!this.session;
		this.renderedButton.hidden = !this.session || this.session.element.parentElement !== this.containerEl;
	}

	private render(): void {
		if (this.disposed || !this.target || this.source === undefined || this.diagram) return;
		const target = this.target;
		this.diagram = new DiagramController(this.preview, this.source, this.embeds.settings, this.embeds.app, () => target.path, { exportFooter: 'rendered' });
		this.diagram.load();
	}

	private origin(): WorkspaceLeaf | undefined {
		let origin: WorkspaceLeaf | undefined;
		this.embeds.app.workspace.iterateAllLeaves(leaf => {
			if (leaf.view.containerEl.contains(this.containerEl)) origin = leaf;
		});
		return origin;
	}

	private open(expanded: boolean): void {
		if (this.disposed || !this.target || this.source === undefined || this.session) return;
		const origin = this.origin();
		if (!origin) return;
		const { app, fullScreen, sessions } = this.embeds;
		const existing = sessions.get(this.target);
		if (existing) { existing.focus(); return; }
		const session = sessions.open(this.target, this.source, {
			mount: this.containerEl,
			close: () => {
				if (!session.editor.canClose()) return;
				if (fullScreen.has(session.editor)) fullScreen.close(session.editor);
				else void this.finish(session);
			},
			focus: () => {
				if (!fullScreen.reveal(session.editor)) void app.workspace.revealLeaf(origin).then(() => session.editor.focus())
					.catch(() => { new Notice('Could not reveal the Mermaid live editor.'); });
			},
			expand: () => {
				if (fullScreen.has(session.editor)) {
					if (session.editor.canClose()) fullScreen.close(session.editor);
				} else void this.expand(session, origin, true);
			},
		});
		this.session = session;
		this.diagram?.destroy();
		this.diagram = undefined;
		this.preview.empty();
		this.updateControls();
		const restoreInline = this.inline && this.embeds.settings().liveEditor.enabled;
		if (expanded) void this.expand(session, origin, restoreInline);
		else this.attach(session);
	}

	private attach(session: MermaidFileSession): void {
		this.containerEl.append(session.element);
		session.editor.setFullScreen(false);
		session.editor.focus();
		this.updateControls();
	}

	private async expand(session: MermaidFileSession, origin: WorkspaceLeaf, restoreInline: boolean): Promise<void> {
		const current = (): boolean => this.embeds.sessions.get(session.file) === session;
		const canRestore = (): boolean => restoreInline && !this.disposed && origin.view.containerEl.contains(this.containerEl);
		this.openingFullScreen = true;
		await this.embeds.fullScreen.open(session.editor, origin, current, () => {
			if (canRestore()) this.attach(session);
			else void this.finish(session);
		}, () => this.stopEditing(true), session.element);
		this.openingFullScreen = false;
		this.updateControls();
		if (this.session === session && !this.embeds.fullScreen.has(session.editor)) {
			if (canRestore() && current()) this.attach(session);
			else await this.finish(session);
		}
	}

	private async finish(session: MermaidFileSession): Promise<void> {
		await session.save();
		if (this.session !== session) return;
		this.stopEditing(false);
		if (this.disposed) return;
		this.render();
		this.updateControls();
		(this.inlineButton.hidden ? this.fullScreenButton : this.inlineButton).focus();
	}

	private stopEditing(lost: boolean): void {
		const session = this.session;
		if (!session) return;
		this.session = undefined;
		if (lost && this.embeds.fullScreen.has(session.editor)) this.embeds.fullScreen.sourceLost(session.editor);
		this.embeds.sessions.release(session);
	}
}
