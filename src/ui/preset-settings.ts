import type { App, SettingDefinitionItem } from 'obsidian';
import type { AdvancedMermaidSettings } from '../settings';
import { encodePresets } from '../styles/presets';
import { rowDefinition } from './setting-controls';
import { DeletePresetModal, PresetModal } from './preset-modal';

export class PresetSettings {
	constructor(private readonly app: App, private readonly settings: AdvancedMermaidSettings, private readonly changed: () => void, private readonly refresh: () => void) {}
	definitions(): SettingDefinitionItem[] {
		const saved = (): void => { this.changed(); this.refresh(); };

		return [
			rowDefinition('Manage presets', 'Create reusable classes for Flowchart, State, Agentflow, Mindmap, TreeView, or Treemap.', row => {
				row.addButton(button => button.setButtonText('Create preset').setCta().onClick(() => new PresetModal(this.app, this.settings, saved, 'form').open()));
			}),
			...this.settings.presets.map(entry => rowDefinition(entry.alias, '', row => {
				row.addButton(button => button.setButtonText('Edit').onClick(() => new PresetModal(this.app, this.settings, saved, 'form', entry).open()));
				row.addButton(button => button.setButtonText('Delete').onClick(() => new DeletePresetModal(this.app, entry.alias, () => {
					this.settings.presets = this.settings.presets.filter(item => item !== entry);
					saved();
				}).open()));
			})),
			{
				...rowDefinition('Preset text', 'Edit the saved library as text.', row => {
					row.addButton(button => button.setButtonText('Edit preset text').onClick(() => new PresetModal(this.app, this.settings, saved, 'text').open()));
					const disclosure = row.controlEl.createEl('details', { cls: 'advanced-mermaid-preset-code' });
					disclosure.createEl('summary', { text: 'Show generated code' });
					const source = disclosure.createEl('textarea', { cls: 'advanced-mermaid-preset-source', attr: { readonly: '', 'aria-label': 'Saved preset text' } });
					source.value = encodePresets(this.settings.presets);
				}),
				aliases: ['preset class code block', 'generated preset code'],
			},
		];
	}
}
