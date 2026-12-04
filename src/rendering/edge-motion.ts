import { parse } from 'pele';

type Motion = 'slow' | 'fast';

export function flowchartEdgeMotion(source: string): ReadonlyMap<string, Motion> {
	const motion = new Map<string, Motion>();
	if (!/\b(?:animate|animation)\s*:/.test(source)) return motion;
	try {
		const diagram = parse(source);
		if (diagram.type !== 'flowchart') return motion;
		for (const edge of diagram.edges) {
			if (!edge.id || edge.animate === false) continue;
			if (edge.animation === 'fast' || edge.animation === 'slow') motion.set(edge.id, edge.animation);
			else if (edge.animate === true) motion.set(edge.id, 'slow');
		}
	} catch { /* Rendering owns diagnostics. An optional visual effect must not replace them. */ }
	return motion;
}

export function applyEdgeMotion(svg: SVGSVGElement, motion: ReadonlyMap<string, Motion>): void {
	for (const edge of Array.from(svg.querySelectorAll<SVGGElement>('.pele-edge[data-id]'))) {
		const speed = motion.get(edge.dataset.id ?? '');
		if (speed) edge.setAttribute('data-advanced-mermaid-motion', speed);
	}
}
