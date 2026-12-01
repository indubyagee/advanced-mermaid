import { normalizeColor } from '../styles/colors';
import { pickedColor } from './theme-settings';

type ColorFormat = 'rgb' | 'hex' | 'hsl';

function colorLiteral(hex: string, format: ColorFormat, alphaByDefault: boolean): string {
	const alpha = hex.length === 9 ? Number.parseInt(hex.slice(7), 16) / 255 : undefined;
	if (format === 'hex') return hex.length === 7 && alphaByDefault ? hex + 'ff' : hex;
	const red = Number.parseInt(hex.slice(1, 3), 16);
	const green = Number.parseInt(hex.slice(3, 5), 16);
	const blue = Number.parseInt(hex.slice(5, 7), 16);
	const opacity = alpha === undefined && !alphaByDefault ? undefined : Number((alpha ?? 1).toFixed(3));
	if (format === 'rgb') return opacity === undefined ? `rgb(${red}, ${green}, ${blue})` : `rgba(${red}, ${green}, ${blue}, ${opacity})`;
	const max = Math.max(red, green, blue);
	const min = Math.min(red, green, blue);
	const delta = max - min;
	const lightness = (max + min) / 510;
	const saturation = delta === 0 ? 0 : delta / (255 * (1 - Math.abs(2 * lightness - 1)));
	let hue = 0;
	if (delta) {
		if (max === red) hue = (green - blue) / delta;
		else if (max === green) hue = 2 + (blue - red) / delta;
		else hue = 4 + (red - green) / delta;
	}
	const channels = `${Number(((hue * 60 + 360) % 360).toFixed(3))} ${Number((saturation * 100).toFixed(3))}% ${Number((lightness * 100).toFixed(3))}%`;
	return opacity === undefined ? `hsl(${channels})` : `hsl(${channels} / ${opacity})`;
}

export function presetColorControl(host: HTMLElement, key: 'text' | 'fill' | 'stroke',
	get: () => string | undefined, change: (value?: string) => void): void {
	const name = 'Preset ' + key;
	const fill = key === 'fill';
	const group = host.createDiv({ cls: 'advanced-mermaid-color-input' });
	const mode = group.createEl('select', { attr: { 'aria-label': name + ' color format' } });
	mode.createEl('option', { text: fill ? 'RGBA' : 'RGB', value: 'rgb' });
	mode.createEl('option', { text: fill ? 'HEXA' : 'HEX', value: 'hex' });
	mode.createEl('option', { text: 'HSL', value: 'hsl' });
	mode.value = 'hex';
	const picker = group.createEl('input', { attr: { type: 'color', 'aria-label': name + ' picker' } });
	const text = group.createEl('input', { attr: { type: 'text', 'aria-label': name, placeholder: 'Inherit', spellcheck: 'false' } });
	const reset = group.createEl('button', { text: '↺', attr: { type: 'button', 'aria-label': 'Reset ' + name, title: 'Reset to default' } });
	const show = (): void => {
		const value = get();
		picker.value = value?.slice(0, 7) ?? '#808080';
		text.value = value ? colorLiteral(value, mode.value as ColorFormat, fill) : '';
		text.setCustomValidity('');
		text.removeAttribute('aria-invalid');
	};
	text.addEventListener('input', () => {
		const input = text.value.trim();
		const value = input ? normalizeColor(input) : undefined;
		text.setCustomValidity(value === null ? 'Enter a hex, RGB(A), or HSL(A) color.' : '');
		text.setAttribute('aria-invalid', String(value === null));
		if (value === null) return;
		change(value);
		picker.value = value?.slice(0, 7) ?? '#808080';
	});
	mode.addEventListener('change', () => { if (text.validity.valid) show(); });
	picker.addEventListener('input', () => { change(pickedColor(picker.value, get() ?? '')); show(); });
	reset.addEventListener('click', () => { change(); show(); });
	show();
}
