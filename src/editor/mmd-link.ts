export function mmdLinkpath(reference: string): string | undefined {
	const path = (reference.split('|', 1)[0] ?? '').trim();
	if (!/\.mmd$/i.test(path) || /[#\r\n]/.test(path) || /^[\w+.-]+:|^\/\//.test(path)) return undefined;
	return path;
}
