import { useEffect, useRef } from 'react';
import type { CrosswordWord, MiniCrosswordSessionState } from 'types/miniCrossword.types';
import type { MiniState, MiniAction } from 'contexts/miniContext';
import { getGridDimensions, getCellNumbers, cellKey, type WordCells } from './miniCrosswordGrid';
import { boardContainer, boardSvg, hiddenInput } from './mini-board.css';
import MINICell from './MINICell';
import { isTouchDevice } from 'utils/deviceAndSizeUtils';
import { CELL_SIZE } from 'utils/miniUtils';

interface MINIBoardProps {
	words: CrosswordWord[];
	session: MiniCrosswordSessionState | null;
	state: MiniState;
	dispatch: (action: MiniAction) => void;
	activeWord: WordCells | undefined;
	disabled: boolean;
}

const MINIBoard = ({ words, state, dispatch, activeWord, disabled }: MINIBoardProps) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const { rows, cols } = getGridDimensions(words);
	const numbers = getCellNumbers(words);
	const activeWordCellKeys = new Set(
		activeWord?.cells.map(({ row, col }) => cellKey(row, col)) ?? []
	);
	const activeCellKey = cellKey(state.activeCell.row, state.activeCell.col);
	const isDown = activeWord?.word.direction === 'down';

	// Calculate which cells are valid (not gaps) based on the words placed
	const validCells = new Set<string>();
	for (const w of words) {
		const len = w.length ?? 0;
		for (let i = 0; i < len; i++) {
			const r = w.direction === 'across' ? w.start_row : w.start_row + i;
			const c = w.direction === 'across' ? w.start_col + i : w.start_col;
			validCells.add(cellKey(r, c));
		}
	}

	useEffect(() => {
		if (!isTouchDevice()) inputRef.current?.focus();
	}, []);

	const refocusInput = () => {
		if (!isTouchDevice()) inputRef.current?.focus();
	};

	const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
		if (disabled) return;

		const key = event.key;

		if (key === 'Backspace') {
			event.preventDefault();
			dispatch({ type: 'backspace' });
			return;
		}

		if (key === 'Tab' || key === 'Enter') {
			event.preventDefault();
			dispatch({ type: 'advanceWord' });
			return;
		}

		if (/^[a-zA-Z]$/.test(key)) {
			event.preventDefault();
			dispatch({ type: 'typeLetter', letter: key.toUpperCase() });
		}
	};

	const handleCellClick = (row: number, col: number) => {
		if (disabled) return;
		// Ignore clicks on gap cells
		if (!validCells.has(cellKey(row, col))) return;

		dispatch({ type: 'clickCell', row, col });
		refocusInput();
	};

	return (
		<div className={boardContainer}>
			<input
				ref={inputRef}
				name='mini-crossword-input'
				className={hiddenInput}
				inputMode='none'
				type='text'
				autoComplete='off'
				autoCorrect='off'
				autoCapitalize='off'
				spellCheck={false}
				onKeyDown={handleKeyDown}
				onBlur={refocusInput}
				value=''
				onChange={() => {
					/* empty */
				}}
				data-testid='mini-hidden-input'
			/>
			<svg
				className={boardSvg}
				viewBox={`0 0 ${cols * CELL_SIZE} ${rows * CELL_SIZE}`}
				xmlns='http://www.w3.org/2000/svg'
			>
				{state.grid.map((rowLetters, row) =>
					rowLetters.map((letter, col) => {
						const key = cellKey(row, col);
						const isGap = !validCells.has(key);
						const number = numbers.get(key);
						const isActiveCell = key === activeCellKey;
						const isInActiveWord = activeWordCellKeys.has(key);

						return (
							<MINICell
								key={key}
								row={row}
								col={col}
								letter={letter}
								number={number}
								isGap={isGap}
								isActiveCell={isActiveCell}
								isInActiveWord={isInActiveWord}
								isDown={!!isDown}
								onClick={() => handleCellClick(row, col)}
							/>
						);
					})
				)}
			</svg>
		</div>
	);
};

export default MINIBoard;
