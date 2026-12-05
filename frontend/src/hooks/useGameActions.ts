import { useCallback } from 'react';
import { useGMLW, useGMLWDispatch } from 'contexts/gmlwContext';
import { submitGuess, getStats } from 'api/gmlw';
import { validateGuess } from 'utils/validation';

export const useGameActions = () => {
	const gameState = useGMLW();
	const dispatch = useGMLWDispatch();

	const handleGuessSubmit = useCallback(async () => {
		if (gameState.currentGuess.length !== 5) return;

		const validation = validateGuess(gameState.currentGuess, gameState.boardState);
		if (!validation.valid) {
			dispatch({
				type: 'guessAccepted',
				status: gameState.status,
				evaluated_guess: { value: '', evaluation: [] },
				attempts_remaining: gameState.attempts_remaining,
				game_over: gameState.game_over,
				guess_status: validation.error!,
				correct_answer: gameState.correct_answer,
			});
			return;
		}

		const response = await submitGuess(gameState.currentGuess, gameState.puzzle_date);

		if (response) {
			dispatch({
				type: 'guessAccepted',
				...response,
			});

			if (response.game_over) {
				const statsResult = await getStats();
				if (statsResult.status === 'ok') {
					dispatch({ type: 'loadStats', statsData: statsResult.data });
				}
			}
		}
	}, [gameState, dispatch]);

	const handleLetterInput = useCallback(
		(letter: string) => {
			dispatch({
				type: 'guessUpdate',
				guess: `${gameState.currentGuess}${letter}`.slice(0, 5).toUpperCase(),
			});
		},
		[gameState.currentGuess, dispatch]
	);

	const handleBackspace = useCallback(() => {
		if (gameState.activeLetterIndex !== null) {
			dispatch({
				type: 'setActiveLetterIndex',
				index: null,
			});
		} else {
			dispatch({
				type: 'guessUpdate',
				guess: gameState.currentGuess.slice(0, -1),
			});
		}
	}, [gameState.activeLetterIndex, gameState.currentGuess, dispatch]);

	const handleLetterReplace = useCallback(
		(index: number, letter: string) => {
			const chars = gameState.currentGuess.split('');
			chars[index] = letter;
			dispatch({ type: 'guessUpdate', guess: chars.join('') });
		},
		[gameState.currentGuess, dispatch]
	);

	return {
		handleGuessSubmit,
		handleLetterInput,
		handleBackspace,
		handleLetterReplace,
	};
};
