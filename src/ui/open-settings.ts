import { Notice, type App } from 'obsidian';

interface SettingsHost {
	open?: () => void;
	openTabById?: (id: string) => void;
}

export function openAdvancedMermaidSettings(app: App): void {
	// Obsidian's desktop settings navigation is currently outside its public typings.
	const settings = (app as App & { setting?: SettingsHost }).setting;
	if (settings?.open && settings.openTabById) {
		try {
			settings.open();
			settings.openTabById('advanced-mermaid');
			return;
		} catch { /* Keep the editor usable if the host API changes. */ }
	}
	new Notice('Open Obsidian Settings → Community plugins → Advanced Mermaid.');
}
