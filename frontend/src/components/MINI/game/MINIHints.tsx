import { Dispatch } from 'react';
import type { MiniAction } from 'contexts/miniContext';
import type { CrosswordWord } from 'types/miniCrossword.types';
import {
	crosswordClues,
	mobileHintContainer,
	navButton,
	activeClueButton,
	desktopOnly,
	acrossCluesLabel,
	downCluesLabel,
} from './MINIHints.css';
import { vars } from 'styles/tokens.css';
import Button from 'components/shared/Button/Button';

interface MINIHintsProps {
	words: CrosswordWord[];
	activeCell: { row: number; col: number } | null;
	activeDirection: 'across' | 'down';
	dispatch: Dispatch<MiniAction>;
}

const cellInWord = (word: CrosswordWord, cell: { row: number; col: number }): boolean => {
	const len = word.length ?? 0;

	return word.direction === 'across'
		? cell.row === word.start_row && cell.col >= word.start_col && cell.col < word.start_col + len
		: cell.col === word.start_col && cell.row >= word.start_row && cell.row < word.start_row + len;
};

const MINIHints = ({ words, activeCell, activeDirection, dispatch }: MINIHintsProps) => {
	const getWordLabel = (word: CrosswordWord): string =>
		word.direction === 'across'
			? `${word.start_row + 1}`
			: String.fromCharCode(65 + word.start_col);

	const acrossWords = words
		.filter((w) => w.direction === 'across')
		.sort((a, b) => a.start_row - b.start_row || a.start_col - b.start_col);

	const downWords = words
		.filter((w) => w.direction === 'down')
		.sort((a, b) => a.start_col - b.start_col || a.start_row - b.start_row);

	const wordAtCell = (direction: CrosswordWord['direction']) => {
		const cell = activeCell;
		if (!cell) return undefined;

		return words.find((w) => w.direction === direction && cellInWord(w, cell));
	};

	const activeWord = wordAtCell(activeDirection);
	const otherDirection = activeDirection === 'across' ? 'down' : 'across';
	const canSwitchDirection = Boolean(wordAtCell(otherDirection));

	const getUnderlineStyle = (word: CrosswordWord): React.CSSProperties => {
		if (word !== activeWord) return {};
		const color =
			activeDirection === 'across'
				? vars.mini.color.cellActiveLetter
				: vars.mini.color.cellActiveLetterVertical;
		return {
			textDecoration: 'underline',
			textDecorationColor: color,
			textDecorationThickness: '2px',
		};
	};

	return (
		<div className={crosswordClues}>
			{activeWord && (
				<div className={mobileHintContainer}>
					<Button
						className={navButton}
						onClick={() => dispatch({ type: 'prevWord' })}
						aria-label='Previous word'
					>
						&lt;
					</Button>
					<Button
						variant='clue'
						className={activeClueButton}
						disabled={!canSwitchDirection}
						onClick={() => {
							if (!activeCell) return;
							dispatch({
								type: 'clickCell',
								row: activeCell.row,
								col: activeCell.col,
							});
						}}
						aria-label={`Switch direction to ${otherDirection}`}
						title={
							canSwitchDirection
								? 'Tap to switch direction'
								: 'This cell has no word in the other direction'
						}
					>
						<strong>{getWordLabel(activeWord)}</strong>
						{`: `}
						{activeWord.hint}
					</Button>
					<Button
						className={navButton}
						onClick={() => dispatch({ type: 'advanceWord' })}
						aria-label='Next word'
					>
						&gt;
					</Button>
				</div>
			)}
			<div className={desktopOnly}>
				<div className='across-clues'>
					<h2 className={acrossCluesLabel}>Across</h2>
					{acrossWords.map((word) => (
						<div
							key={word.id}
							className='clue'
							style={getUnderlineStyle(word)}
						>
							<strong>{getWordLabel(word)}.</strong> {word.hint}
						</div>
					))}
				</div>

				<div className='down-clues'>
					<h2 className={downCluesLabel}>Down</h2>
					{downWords.map((word) => (
						<div
							key={word.id}
							className='clue'
							style={getUnderlineStyle(word)}
						>
							<strong>{getWordLabel(word)}.</strong> {word.hint}
						</div>
					))}
				</div>
			</div>
		</div>
	);
};

export default MINIHints;
