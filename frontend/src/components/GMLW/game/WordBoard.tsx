import { useEffect } from 'react';
import { useGMLW, useGMLWDispatch } from 'contexts/gmlwContext';
import {
	wordBoardContainer,
	wordBoard,
	guessRow,
	letterBox,
	letterBoxActive,
	letterBoxInputAnimation,
	letterBoxVariants,
	letterBoxFlipVariants,
} from './wordboard.css';

const WORD_LENGTH = 5;
const MAX_ATTEMPTS = 6;
const STAGGER = 150;

const fillRow = (partial = ''): string[] => {
	const letters = partial.split('');
	const remaining = Math.max(0, WORD_LENGTH - letters.length);

	return [...letters, ...Array.from({ length: remaining }, () => '')];
};

const WordBoard = () => {
	const { currentGuess, boardState, activeLetterIndex } = useGMLW();
	const dispatch = useGMLWDispatch();

	const completedRows = boardState.map((guess) => ({
		letters: guess.value.split(''),
		evaluation: guess.evaluation,
		isCurrent: false,
	}));

	const currentRow = currentGuess
		? { letters: fillRow(currentGuess), evaluation: null, isCurrent: true }
		: null;

	const emptyRowCount = MAX_ATTEMPTS - completedRows.length - (currentRow ? 1 : 0);
	const emptyRows = Array(emptyRowCount)
		.fill(null)
		.map(() => ({ letters: fillRow(), evaluation: null, isCurrent: false }));

	const gameBoard = [...completedRows, ...(currentRow ? [currentRow] : []), ...emptyRows];

	useEffect(() => {
		if (activeLetterIndex === null) return;

		const handlePointerDown = (e: globalThis.PointerEvent) => {
			const target = e.target as HTMLElement;
			if (
				!target.closest('[data-testid="word-board"] button') &&
				!target.closest('[data-testid="keyboard"] button')
			) {
				dispatch({ type: 'setActiveLetterIndex', index: null });
			}
		};

		document.addEventListener('pointerdown', handlePointerDown);
		return () => {
			document.removeEventListener('pointerdown', handlePointerDown);
		};
	}, [activeLetterIndex, dispatch]);

	return (
		<div className={wordBoardContainer}>
			<div
				className={wordBoard}
				data-testid='word-board'
			>
				{gameBoard.map((row, rowIndex) => (
					<div
						key={rowIndex}
						className={guessRow}
						data-testid='word-board-guess-row'
					>
						{row.letters.map((letter: string, letterIndex: number) => {
							const result = row.evaluation?.[letterIndex]?.result;
							const variantKey = result as keyof typeof letterBoxVariants | undefined;
							const isActive = row.isCurrent && letterIndex === activeLetterIndex;
							const isClickable = row.isCurrent && !!letter;

							const className = [
								letterBox,
								variantKey ? letterBoxFlipVariants[variantKey] : '',
								!result && letter ? letterBoxInputAnimation : '',
								isActive ? letterBoxActive : '',
							]
								.filter(Boolean)
								.join(' ');

							const style = variantKey
								? { animationDelay: `${letterIndex * STAGGER}ms` }
								: undefined;

							return isClickable ? (
								<button
									key={`${rowIndex}-${letterIndex}-${result ?? 'pending'}`}
									className={className}
									style={style}
									onMouseDown={(e) => e.preventDefault()}
									onClick={() =>
										dispatch({
											type: 'setActiveLetterIndex',
											index: activeLetterIndex === letterIndex ? null : letterIndex,
										})
									}
								>
									{letter}
								</button>
							) : (
								<div
									key={`${rowIndex}-${letterIndex}-${result ?? 'pending'}`}
									className={className}
									style={style}
								>
									{letter}
								</div>
							);
						})}
					</div>
				))}
			</div>
		</div>
	);
};

export default WordBoard;
