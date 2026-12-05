import { ReactNode, useReducer } from 'react';
import {
	GMLWContext,
	GMLWDispatchContext,
	GameState,
	GameAction,
	emptyGameState,
} from './gmlwContext';

interface GMLWProviderProps {
	children: ReactNode;
	initialState: GameState;
}

export function GMLWProvider({ children, initialState }: GMLWProviderProps) {
	const [gameState, dispatch] = useReducer(gmlwReducer, initialState);

	return (
		<GMLWContext value={gameState}>
			<GMLWDispatchContext value={dispatch}>{children}</GMLWDispatchContext>
		</GMLWContext>
	);
}

const gmlwReducer = (gameState: GameState, action: GameAction): GameState => {
	switch (action.type) {
		case 'guessUpdate': {
			return {
				...gameState,
				currentGuess: action.guess,
			};
		}
		case 'guessAccepted': {
			return {
				...gameState,
				status: action.status,
				boardState:
					action.guess_status === 'accepted'
						? [...gameState.boardState, action.evaluated_guess]
						: gameState.boardState,
				attempts_remaining: action.attempts_remaining,
				game_over: action.game_over,
				currentGuess: action.guess_status === 'accepted' ? '' : gameState.currentGuess,
				last_guess_status: action.guess_status,
				correct_answer: action.correct_answer,
			};
		}
		case 'clearGuessStatus': {
			return {
				...gameState,
				last_guess_status: null,
			};
		}
		case 'loadStats': {
			return { ...gameState, statsData: action.statsData };
		}
		case 'setActiveLetterIndex': {
			return { ...gameState, activeLetterIndex: action.index };
		}
		case 'resetGameState': {
			return { ...emptyGameState };
		}
		default:
			return gameState;
	}
};
