import { MouseEvent } from 'react';
import { useGMLW, useGMLWDispatch } from 'contexts/gmlwContext';
import { useGameActions } from 'hooks/useGameActions';
import Keyboard, { ENTER_SYMBOL, BACKSPACE_SYMBOL } from 'components/shared/keyboard/Keyboard';
import { keyboardButton, keyboardBigKey } from 'components/shared/keyboard/keyboard.css';
import { keyboardButtonVariants } from './keyboard.css';

interface GMLWKeyProps {
	letter: string;
	bigKey: boolean;
}

const GMLWKey = ({ letter, bigKey }: GMLWKeyProps) => {
	const { handleGuessSubmit, handleLetterInput, handleBackspace, handleLetterReplace } =
		useGameActions();
	const { currentGuess, boardState, game_over, activeLetterIndex } = useGMLW();
	const dispatch = useGMLWDispatch();

	const buttonsEnabled =
		(currentGuess.length < 5 && !game_over) ||
		activeLetterIndex !== null ||
		letter === ENTER_SYMBOL ||
		letter === BACKSPACE_SYMBOL;

	const getLetterResult = (l: string) => {
		const results = boardState.flatMap((guess) =>
			guess.evaluation.filter((char) => char.letter === l)
		);
		if (results.find((result) => result.result === 'correct')) {
			return 'correct';
		} else if (results.find((result) => result.result === 'present')) {
			return 'present';
		} else if (results.find((result) => result.result === 'absent')) {
			return 'absent';
		}
	};

	const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
		const keyClicked = event.currentTarget.innerText;
		if (keyClicked === ENTER_SYMBOL) {
			await handleGuessSubmit();
		} else if (keyClicked === BACKSPACE_SYMBOL) {
			handleBackspace();
		} else if (activeLetterIndex !== null) {
			handleLetterReplace(activeLetterIndex, keyClicked);
			dispatch({ type: 'setActiveLetterIndex', index: null });
		} else {
			handleLetterInput(keyClicked);
		}
	};

	const letterResult = getLetterResult(letter);

	return (
		<button
			type='button'
			className={[
				keyboardButton,
				letterResult ? keyboardButtonVariants[letterResult] : '',
				bigKey ? keyboardBigKey : '',
			]
				.filter(Boolean)
				.join(' ')}
			onMouseDown={(e) => e.preventDefault()}
			onClick={(event) => void handleClick(event)}
			disabled={!buttonsEnabled}
		>
			{letter}
		</button>
	);
};

const GMLWKeyboard = () => (
	<Keyboard
		renderKey={(key, bigKey) => (
			<GMLWKey
				key={key}
				letter={key}
				bigKey={bigKey}
			/>
		)}
	/>
);

export default GMLWKeyboard;
