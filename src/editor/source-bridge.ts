import { Annotation, Transaction, type ChangeSpec } from '@codemirror/state';
import type { EditorView, ViewUpdate } from '@codemirror/view';
import { isolateHistory } from '@codemirror/commands';
export interface SourceRange { bodyFrom: number; bodyTo: number; empty: boolean; from?: number; to?: number }

export const nestedOrigin = Annotation.define<boolean>();
const forwardedOrigin = Annotation.define<symbol>();

export interface SourceChange { from: number; to: number; insert: string }

/** One contiguous replacement that preserves the shared prefix and suffix. */
export function sourceChange(previous: string, next: string): SourceChange | undefined {
	if (previous === next) return undefined;
	let from = 0;
	while (from < previous.length && from < next.length && previous[from] === next[from]) from++;
	let to = previous.length;
	let nextEnd = next.length;
	while (to > from && nextEnd > from && previous[to - 1] === next[nextEnd - 1]) {
		to--;
		nextEnd--;
	}
	return { from, to, insert: next.slice(from, nextEnd) };
}

export interface SourceBridge {
	parent: EditorView; range(): SourceRange | undefined; source(): string;
	commit(source: string, selection?: { from: number; to: number }): boolean; forward(update: ViewUpdate): void;
	isForwarded(update: ViewUpdate): boolean;
	remove(): boolean;
}
export function sourceBridge(parent: EditorView, range: () => SourceRange | undefined): SourceBridge {
	const forwarded = forwardedOrigin.of(Symbol());
	const replaceBody = (block: SourceRange, source: string, selection?: { from: number; to: number }, origin?: Annotation<symbol>): void => {
		const annotations: Annotation<unknown>[] = [Transaction.userEvent.of('input'), isolateHistory.of('full')];
		if (origin) annotations.push(origin);
		parent.dispatch({
			changes: { from: block.bodyFrom, to: block.bodyTo, insert: source + (block.empty && source ? '\n' : '') },
			...(selection ? { selection: { anchor: block.bodyFrom + selection.from, head: block.bodyFrom + selection.to } } : {}),
			effects: parent.scrollSnapshot(), annotations,
		});
	};
	return {
		parent, range,
		source: () => { const block = range(); return block ? parent.state.sliceDoc(block.bodyFrom, block.bodyTo) : ''; },
		commit(source, selection) {
			const block = range(); if (!block) return false;
			replaceBody(block, source, selection);
			return true;
		},
		remove() {
			const block = range();
			if (!block) return false;
			if (block.from === undefined || block.to === undefined) {
				if (block.bodyTo === block.bodyFrom) return false;
				replaceBody(block, '');
				return true;
			}
			const doc = parent.state.doc;
			const to = block.to < doc.length ? block.to + 1 : block.to;
			const from = to === block.to && block.from > 0 ? block.from - 1 : block.from;
			parent.dispatch({
				changes: { from, to }, selection: { anchor: from }, effects: parent.scrollSnapshot(),
				annotations: [Transaction.userEvent.of('delete'), isolateHistory.of('full')],
			});
			return true;
		},
		forward(update) {
			const block = range(); if (!block) return;
			if (block.empty) { replaceBody(block, update.state.doc.toString(), undefined, forwarded); return; }
			const changes: ChangeSpec[] = [];
			update.changes.iterChanges((from, to, _newFrom, _newTo, inserted) => changes.push({ from: block.bodyFrom + from, to: block.bodyFrom + to, insert: inserted }));
			const event = update.transactions.map(transaction => transaction.annotation(Transaction.userEvent)).find(Boolean) ?? 'input.type';
			parent.dispatch({ changes, effects: parent.scrollSnapshot(), annotations: [forwarded, Transaction.userEvent.of(event)] });
		},
		isForwarded(update) {
			return update.transactions.every(transaction => !transaction.docChanged || transaction.annotation(forwardedOrigin) === forwarded.value);
		},
	};
}
