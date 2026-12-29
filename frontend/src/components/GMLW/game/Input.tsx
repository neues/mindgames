import { useEffect, useRef } from 'react';
import { useGMLW, useGMLWDispatch } from 'contexts/gmlwContext';
import { useGameActions } from 'hooks/useGameActions';
import { isTouchDevice } from 'utils/deviceAndSizeUtils';

interface InputProps {
	inputRef: React.RefObject<HTMLInputElement | null>;
}

const Input = ({ inputRef }: InputProps) => {
	const { activeLetterIndex, game_over } = useGMLW();
	const dispatch = useGMLWDispatch();
	const { handleLetterInput, handleBackspace, handleGuessSubmit, handleLetterReplace } =
		useGameActions();

	const handlersRef = useRef({
		handleLetterInput,
		handleBackspace,
		handleGuessSubmit,
		handleLetterReplace,
	});

	useEffect(() => {
		handlersRef.current = {
			handleLetterInput,
			handleBackspace,
			handleGuessSubmit,
			handleLetterReplace,
		};
	}, [handleLetterInput, handleBackspace, handleGuessSubmit, handleLetterReplace]);

	useEffect(() => {
		if (inputRef.current && !game_over && !isTouchDevice()) {
			inputRef.current.focus();
		}

		const handleKeyDown = (e: globalThis.KeyboardEvent) => {
			if (game_over) return;

			if (inputRef.current && !isTouchDevice()) {
				inputRef.current.focus();
			}

			const { handleLetterInput, handleBackspace, handleGuessSubmit, handleLetterReplace } =
				handlersRef.current;

			if (activeLetterIndex !== null) {
				if (/^[a-zA-Z]$/.test(e.key)) {
					e.preventDefault();
					handleLetterReplace(activeLetterIndex, e.key.toUpperCase());
					dispatch({ type: 'setActiveLetterIndex', index: null });
				} else if (e.key === 'Backspace' || e.key === 'Delete') {
					e.preventDefault();
					handleBackspace();
				}
				return;
			}

			if (/^[a-zA-Z]$/.test(e.key)) {
				handleLetterInput(e.key.toUpperCase());
			} else if (e.key === 'Backspace' || e.key === 'Delete') {
				handleBackspace();
			} else if (e.key === 'Enter') {
				void handleGuessSubmit();
			}
		};

		document.addEventListener('keydown', handleKeyDown);
		return () => {
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, [activeLetterIndex, game_over, dispatch, inputRef]);

	return (
		<input
			ref={inputRef}
			type='text'
			maxLength={5}
			inputMode='none'
			autoComplete='off'
			autoCorrect='off'
			autoCapitalize='off'
			spellCheck='false'
			disabled={game_over}
			onChange={(_: React.ChangeEvent<HTMLInputElement>) => {
				/* controlled input - value managed by reducer */
			}}
			style={{
				position: 'absolute',
				opacity: 0,
				pointerEvents: 'none',
			}}
		/>
	);
};

export default Input;
