import { createContext, Dispatch, useContext } from 'react';
import type {
	CrosswordPuzzle,
	CrosswordWord,
	MiniCrosswordSessionState,
	CrosswordSubmitResponse,
} from 'types/miniCrossword.types';
import {
	getGridDimensions,
	getWordSequence,
	buildCellIndex,
	cellKey,
	type WordCells,
} from 'components/MINI/game/miniCrosswordGrid';

export interface MiniState {
	puzzle: CrosswordPuzzle | null;
	words: CrosswordWord[];
	session: MiniCrosswordSessionState | null;
	grid: string[][];
	activeCell: { row: number; col: number };
	activeDirection: 'across' | 'down';
	submitResult: CrosswordSubmitResponse | null;
	started: boolean;
}

export type MiniAction =
	| { type: 'typeLetter'; letter: string }
	| { type: 'backspace' }
	| { type: 'advanceWord' }
	| { type: 'prevWord' }
	| { type: 'clickCell'; row: number; col: number }
	| { type: 'submitResult'; result: CrosswordSubmitResponse }
	| { type: 'startGame' };

export const MiniContext = createContext<MiniState | null>(null);
export const MiniDispatchContext = createContext<Dispatch<MiniAction> | null>(null);

export function useMini() {
	const state = useContext(MiniContext);
	if (state === null) {
		throw new Error('MiniContext has not been configured, its value is null');
	}
	return state;
}

export function useMiniDispatch() {
	const dispatch = useContext(MiniDispatchContext);
	if (dispatch === null) {
		throw new Error('MiniDispatchContext has not been configured, its value is null');
	}
	return dispatch;
}

export function buildInitialMiniState(
	puzzle: CrosswordPuzzle | null,
	words: CrosswordWord[],
	session: MiniCrosswordSessionState | null
): MiniState {
	const { rows, cols } = getGridDimensions(words);
	const firstWord = getWordSequence(words)[0];
	const initialCell = firstWord?.cells[0] ?? { row: 0, col: 0 };

	return {
		puzzle,
		words,
		session,
		grid:
			session?.current_grid ??
			Array.from({ length: rows }, () => Array.from({ length: cols }, () => '')),
		activeCell: initialCell,
		activeDirection: firstWord?.word.direction ?? 'across',
		submitResult:
			session?.status === 'completed'
				? {
						cells: [],
						game_over: true,
						all_correct: true,
						puzzle_expired: false,
					}
				: null,
		started: session != null,
	};
}

interface Derived {
	sequence: WordCells[];
	acrossIndex: Map<string, WordCells>;
	downIndex: Map<string, WordCells>;
}

const getDerived = (words: CrosswordWord[]): Derived => {
	const sequence = getWordSequence(words);
	return {
		sequence,
		acrossIndex: buildCellIndex(sequence, 'across'),
		downIndex: buildCellIndex(sequence, 'down'),
	};
};

const getActiveWord = (state: MiniState, derived: Derived): WordCells | undefined => {
	const index = state.activeDirection === 'across' ? derived.acrossIndex : derived.downIndex;
	return index.get(cellKey(state.activeCell.row, state.activeCell.col));
};

const isFilled = (grid: string[][], row: number, col: number) =>
	grid[row]?.[col] !== '' && grid[row]?.[col] !== undefined;

export const getMiniActiveWord = (state: MiniState) =>
	getActiveWord(state, getDerived(state.words));

const getNextUnfilledWord = (
	sequence: WordCells[],
	currentIndex: number,
	step: 1 | -1,
	grid: string[][]
) => {
	let attempts = 0;
	const total = sequence.length;
	let targetIndex = (currentIndex + step + total) % total;

	while (attempts < total) {
		const word = sequence[targetIndex];

		// If this word has at least one empty cell word is reached
		if (word.cells.some(({ row, col }) => !isFilled(grid, row, col))) {
			return word;
		}

		// Otherwise keep moving in the same direction
		targetIndex = (targetIndex + step + total) % total;
		attempts++;
	}

	// If puzzle isfilled return the next/prev word
	return sequence[(currentIndex + step + total) % total];
};

export const miniReducer = (state: MiniState, action: MiniAction): MiniState => {
	switch (action.type) {
		case 'startGame': {
			return { ...state, started: true };
		}
		case 'typeLetter': {
			const derived = getDerived(state.words);
			const { row, col } = state.activeCell;
			const grid = state.grid.map((r) => [...r]);
			grid[row][col] = action.letter;

			const activeWord = getActiveWord(state, derived);
			if (!activeWord) return { ...state, grid };

			const cellIdx = activeWord.cells.findIndex((c) => c.row === row && c.col === col);
			const isLastCellInWord = cellIdx === activeWord.cells.length - 1;

			// move to next empty space on last cell in word
			if (isLastCellInWord) {
				const currentIndex = derived.sequence.findIndex((w) => w.word.id === activeWord.word.id);
				const nextWord = getNextUnfilledWord(derived.sequence, currentIndex, 1, grid);
				const emptyCell = nextWord.cells.find(({ row: r, col: c }) => !isFilled(grid, r, c));

				return {
					...state,
					grid,
					activeDirection: nextWord.word.direction,
					activeCell: emptyCell ?? nextWord.cells[0],
				};
			}

			// Move to the next cell in the current word
			return { ...state, grid, activeCell: activeWord.cells[cellIdx + 1] };
		}
		case 'backspace': {
			const derived = getDerived(state.words);
			const { row, col } = state.activeCell;
			const activeWord = getActiveWord(state, derived);
			if (!activeWord) return state;

			if (isFilled(state.grid, row, col)) {
				const grid = state.grid.map((r) => [...r]);
				grid[row][col] = '';
				return { ...state, grid };
			}

			const cellIdx = activeWord.cells.findIndex((c) => c.row === row && c.col === col);
			if (cellIdx <= 0) return state;

			const prevCell = activeWord.cells[cellIdx - 1];
			const grid = state.grid.map((r) => [...r]);
			grid[prevCell.row][prevCell.col] = '';
			return { ...state, grid, activeCell: prevCell };
		}
		case 'advanceWord': {
			const derived = getDerived(state.words);
			const sequence = derived.sequence;
			if (!sequence.length) return state;

			const currentWord = getActiveWord(state, derived);
			if (!currentWord) return state;

			const currentIndex = sequence.findIndex(
				(w) =>
					w.word.direction === currentWord.word.direction &&
					w.word.start_row === currentWord.word.start_row &&
					w.word.start_col === currentWord.word.start_col
			);
			if (currentIndex === -1) return state;

			const targetWord = getNextUnfilledWord(sequence, currentIndex, 1, state.grid);
			const firstEmptyCell = targetWord.cells.find(
				({ row, col }) => !isFilled(state.grid, row, col)
			);

			return {
				...state,
				activeDirection: targetWord.word.direction,
				activeCell: firstEmptyCell ?? targetWord.cells[0],
			};
		}
		case 'prevWord': {
			const derived = getDerived(state.words);
			const sequence = derived.sequence;
			if (!sequence.length) return state;

			const currentWord = getActiveWord(state, derived);
			if (!currentWord) return state;

			const currentIndex = sequence.findIndex(
				(w) =>
					w.word.direction === currentWord.word.direction &&
					w.word.start_row === currentWord.word.start_row &&
					w.word.start_col === currentWord.word.start_col
			);
			if (currentIndex === -1) return state;

			const targetWord = getNextUnfilledWord(sequence, currentIndex, -1, state.grid);
			const firstEmptyCell = targetWord.cells.find(
				({ row, col }) => !isFilled(state.grid, row, col)
			);

			return {
				...state,
				activeDirection: targetWord.word.direction,
				activeCell: firstEmptyCell ?? targetWord.cells[0],
			};
		}
		case 'clickCell': {
			const { row, col } = action;
			const isSameCell = state.activeCell.row === row && state.activeCell.col === col;
			return {
				...state,
				activeCell: { row, col },
				activeDirection: isSameCell
					? state.activeDirection === 'across'
						? 'down'
						: 'across'
					: state.activeDirection,
			};
		}
		case 'submitResult': {
			return { ...state, submitResult: action.result };
		}
		default:
			return state;
	}
};
