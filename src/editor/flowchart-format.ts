import { render } from 'pele';
import { checkDiagramSource } from '../rendering/source-budget';
import { diagramDeclaration } from './syntax/source';

// Quote only bare square-node labels made of simple literal characters.
const bareLabel = /(\b[A-Za-z_][\w-]*\[)([\p{L}\p{N}][\p{L}\p{N} .,!?'_-]*)(\])/gu;

export function formatFlowchart(source: string, indentation: string): string {
	checkDiagramSource(source);
	const declaration = diagramDeclaration(source);
	if (declaration.diagram?.type !== 'flowchart') throw new Error('Format supports flowcharts in this version.');
	const bodyStart = source.indexOf('\n', declaration.to) + 1;
	const declarationEnd = bodyStart === 0 ? source.length : bodyStart;
	if (!/^[ \t]*;?[ \t]*(?:%%[^\r\n]*)?\r?\n?$/.test(source.slice(declaration.to, declarationEnd))) {
		throw new Error('Put the flowchart declaration on its own line before formatting.');
	}
	const options = { idPrefix: 'advanced-mermaid-format', images: false };
	const original = render(source, options);
	if (bodyStart === 0) return source;
	let depth = 1;
	let directive = false;
	const body = source.slice(bodyStart).replace(/[^\r\n]+/g, line => {
		const statement = line.trimStart();
		if (directive || statement.startsWith('%%{')) {
			directive = !statement.includes('}%%');
			return line;
		}
		if (!statement || statement.startsWith('%%')) return line;
		if (/^end[ \t]*;?[ \t]*(?:%%.*)?$/.test(statement)) depth = Math.max(1, depth - 1);
		const isSubgraph = /^subgraph[ \t]+/.test(statement);
		const literal = !isSubgraph && !/["|%#]|@\{|^(?:classDef|class|style|linkStyle|click)\b/.test(statement)
			? statement.replace(bareLabel, '$1"$2"$3')
			: statement;
		const formatted = indentation.repeat(depth) + literal;
		if (isSubgraph) depth++;
		return formatted;
	});
	const formatted = source.slice(0, bodyStart) + body;
	if (formatted === source) return source;
	checkDiagramSource(formatted);
	const candidate = render(formatted, options);
	if (candidate.svg !== original.svg || JSON.stringify(candidate.links) !== JSON.stringify(original.links)) {
		throw new Error('Formatting could change the diagram. Source was preserved.');
	}
	return formatted;
}
