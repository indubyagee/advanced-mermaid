import { getIcon } from 'obsidian';

const geometry = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
const attributes = new Set([
	'xmlns', 'viewBox', 'width', 'height', 'd', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
	'points', 'transform', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'fill-rule', 'clip-rule',
]);

/** Only local vector geometry goes into Pele's trusted icon markup callback. */
export function resolveLocalIcon(name: string): string | undefined {
	const id = /^lucide:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(name)?.[1];
	if (!id) return undefined;
	const icon = getIcon('lucide-' + id);
	if (!icon) return undefined;
	const elements = [icon, ...Array.from(icon.querySelectorAll('*'))];
	if (elements.some(element => !geometry.has(element.localName))) return undefined;
	for (const element of elements) {
		for (const attribute of Array.from(element.attributes)) {
			const paint = attribute.name === 'fill' || attribute.name === 'stroke';
			if (paint && (attribute.value === 'none' || attribute.value === 'currentColor')) continue;
			if (!attributes.has(attribute.name)) element.removeAttribute(attribute.name);
		}
	}
	return icon.outerHTML;
}
