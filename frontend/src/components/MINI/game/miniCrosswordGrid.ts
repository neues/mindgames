import type { CrosswordWord } from 'types/miniCrossword.types';

export interface GridDimensions {
	rows: number;
	cols: number;
}

export const getGridDimensions = (words: CrosswordWord[]): GridDimensions => {
	let rows = 0;
	let cols = 0;
	for (const word of words) {
		const length = word.length ?? 0;
		if (word.direction === 'across') {
			rows = Math.max(rows, word.start_row + 1);
			cols = Math.max(cols, word.start_col + length);
		} else {
			rows = Math.max(rows, word.start_row + length);
			cols = Math.max(cols, word.start_col + 1);
		}
	}
	return { rows, cols };
};

export interface WordCells {
	word: CrosswordWord;
	cells: { row: number; col: number }[];
}

const cellKey = (row: number, col: number) => `${row},${col}`;

const wordCells = (word: CrosswordWord): { row: number; col: number }[] => {
	const length = word.length ?? 0;
	return Array.from({ length }, (_, i) =>
		word.direction === 'across'
			? { row: word.start_row, col: word.start_col + i }
			: { row: word.start_row + i, col: word.start_col }
	);
};

export const isWordComplete = (grid: string[][], cells: { row: number; col: number }[]): boolean =>
	cells.every(({ row, col }) => grid[row][col] !== '');

// Ordered sequence: all across words (numbered order), then all down words (lettered order).
export const getWordSequence = (words: CrosswordWord[]): WordCells[] => {
	const across = words
		.filter((w) => w.direction === 'across')
		.sort((a, b) => a.start_row - b.start_row || a.start_col - b.start_col);

	// Sort Down words by column (A, B, C...) first, then by row
	const down = words
		.filter((w) => w.direction === 'down')
		.sort((a, b) => a.start_col - b.start_col || a.start_row - b.start_row);

	return [...across, ...down].map((word) => ({ word, cells: wordCells(word) }));
};

// Maps "row,col" -> WordCells, for a single direction. Every cell in a full
// grid belongs to exactly one across word and one down word.
export const buildCellIndex = (
	sequence: WordCells[],
	direction: 'across' | 'down'
): Map<string, WordCells> => {
	const index = new Map<string, WordCells>();
	for (const entry of sequence) {
		if (entry.word.direction !== direction) continue;
		for (const { row, col } of entry.cells) {
			index.set(cellKey(row, col), entry);
		}
	}
	return index;
};

export const getCellNumbers = (words: CrosswordWord[]): Map<string, string> => {
	const cellLabels = new Map<string, string>();

	for (const word of words) {
		const key = cellKey(word.start_row, word.start_col);
		const label =
			word.direction === 'across'
				? `${word.start_row + 1}`
				: String.fromCharCode(65 + word.start_col);

		if (cellLabels.has(key)) {
			cellLabels.set(key, `${cellLabels.get(key)}${label}`);
		} else {
			cellLabels.set(key, label);
		}
	}
	return cellLabels;
};

export { cellKey };

export const isGridComplete = (grid: string[][], words: CrosswordWord[]): boolean => {
	// 1. Build a set of valid (non-gap) cell coordinates based on the words
	const validCells = new Set<string>();
	for (const w of words) {
		const len = w.length ?? 0;
		for (let i = 0; i < len; i++) {
			const r = w.direction === 'across' ? w.start_row : w.start_row + i;
			const c = w.direction === 'across' ? w.start_col + i : w.start_col;
			validCells.add(cellKey(r, c));
		}
	}

	// 2. Check that all valid cells have a letter
	for (let r = 0; r < grid.length; r++) {
		for (let c = 0; c < grid[r].length; c++) {
			if (validCells.has(cellKey(r, c))) {
				if (!grid[r][c] || grid[r][c].trim() === '') {
					return false; // Found an empty valid cell
				}
			}
		}
	}

	return true;
};
