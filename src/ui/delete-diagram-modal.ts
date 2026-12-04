import { Modal, Setting, type App } from 'obsidian';

export class DeleteDiagramModal extends Modal {
	constructor(app: App, private readonly standalone: boolean, private readonly confirm: () => void) { super(app); }

	onOpen(): void {
		this.setTitle('Delete diagram');
		this.contentEl.createEl('p', { text: this.standalone
			? 'Clear the Mermaid source in this file? You can undo this edit.'
			: 'Remove this diagram from the note? You can undo this edit.' });
		new Setting(this.contentEl)
			.addButton(button => button.setButtonText('Cancel').onClick(() => this.close()))
			.addButton(button => button.setButtonText('Delete diagram').setDestructive().onClick(() => {
				this.close();
				this.confirm();
			}));
	}

	onClose(): void { this.contentEl.empty(); }
}
