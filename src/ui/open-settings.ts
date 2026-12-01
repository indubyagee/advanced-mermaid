import { Notice, type App } from 'obsidian';

interface SettingsHost {
	open?: () => void | Promise<void>;
	openTabById?: (id: string) => void;
}

export async function openAdvancedMermaidSettings(app: App): Promise<void> {
	// Obsidian's desktop settings navigation is currently outside its public typings.
	const settings = (app as App & { setting?: SettingsHost }).setting;
	if (settings?.open && settings.openTabById) {
		try {
			await settings.open();
			settings.openTabById('advanced-mermaid');
			return;
		} catch { /* Keep the editor usable if the host API changes. */ }
	}
	new Notice('Open Obsidian Settings → Community plugins → Advanced Mermaid.');
}
