import { useEffect, useRef, useState, useCallback } from 'react';
import { ClientOnly } from '@tanstack/react-router';
import {
	saveMiniCrosswordProgress,
	submitMiniCrossword,
	saveMiniCrosswordProgressBeacon,
} from 'api/miniCrossword';
import { useMini, useMiniDispatch, getMiniActiveWord, type MiniAction } from 'contexts/miniContext';
import { isGridComplete } from './miniCrosswordGrid';
import { getStoredElapsedSeconds, setStoredElapsedSeconds } from './miniStorage';
import { useTimer } from 'hooks/useTimer';
import MINIBoard from './MINIBoard';
import MINIHints from './MINIHints';
import MINIKeyboard from './MINIKeyboard';
import MINIGameOverModal from './MINIGameOverModal';
import MINIStartModal from './MINIStartModal';
import MINITimer from './MINITimer';
import MINIIdleModal from './MINIIdleModal';
import MINIIncorrectModal from './MINIIncorrectModal';

import { miniCrosswordContainer, boardAndHints } from './MINIApp.css';

const AUTOSAVE_DELAY_MS = 5_000;

const MINIApp = () => {
	const state = useMini();
	const dispatch = useMiniDispatch();
	const activeWord = getMiniActiveWord(state);
	const [showResult, setShowResult] = useState(false);
	const [isIdlePaused, setIsIdlePaused] = useState(false);
	const [showIncorrectModal, setShowIncorrectModal] = useState(false);

	const hasShownIncorrectModalRef = useRef(false);
	const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const latestGridRef = useRef(state.grid);
	const submittedRef = useRef(false);
	const IDLE_TIMEOUT_MS = 30_000;
	const idleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const gameOver = state.submitResult?.all_correct ?? false;

	// Single source of truth for time
	const initialSeconds = state.puzzle
		? (getStoredElapsedSeconds(state.puzzle.id) ?? state.session?.time_taken_seconds ?? 0)
		: (state.session?.time_taken_seconds ?? 0);

	const { getElapsedSeconds, pause, resume } = useTimer(initialSeconds, state.started, gameOver);

	const getElapsedSecondsAndPersist = useCallback((): number => {
		const seconds = getElapsedSeconds();
		if (state.puzzle) {
			setStoredElapsedSeconds(state.puzzle.id, seconds);
		}
		return seconds;
	}, [getElapsedSeconds, state.puzzle]);

	const resetIdleTimer = useCallback(() => {
		if (idleTimeoutRef.current) {
			clearTimeout(idleTimeoutRef.current);
		}
		idleTimeoutRef.current = setTimeout(() => {
			pause();
			setIsIdlePaused(true);
		}, IDLE_TIMEOUT_MS);
	}, [pause]);

	useEffect(() => {
		latestGridRef.current = state.grid;

		// Auto-submit whenever the grid becomes complete
		if (
			isGridComplete(state.grid, state.words) &&
			state.started &&
			!gameOver &&
			!submittedRef.current &&
			state.puzzle?.date
		) {
			submittedRef.current = true; // Lock to prevent double submissions

			void (async () => {
				const result = await submitMiniCrossword(
					state.grid,
					state.puzzle!.date,
					getElapsedSecondsAndPersist()
				);
				if (result) {
					dispatch({ type: 'submitResult', result });

					if (result.all_correct) {
						setShowResult(true);
					} else {
						if (!hasShownIncorrectModalRef.current) {
							setShowIncorrectModal(true);
							hasShownIncorrectModalRef.current = true;
						}
						submittedRef.current = false; // Unlock if they got it wrong
					}
				} else {
					submittedRef.current = false; // Unlock if the request failed
				}
			})();
		}
	}, [
		state.grid,
		state.words,
		state.started,
		gameOver,
		state.puzzle,
		dispatch,
		getElapsedSecondsAndPersist,
	]);

	const handleDispatch = useCallback(
		(action: MiniAction) => {
			if (state.started && !gameOver) {
				if (isIdlePaused) {
					resume();
					setIsIdlePaused(false);
				}
				resetIdleTimer();
			}
			dispatch(action);
		},
		[state.started, gameOver, isIdlePaused, resume, resetIdleTimer, dispatch]
	);

	useEffect(() => {
		const handleSave = () => {
			if (!state.started || gameOver || !state.puzzle || submittedRef.current) return;

			if (saveTimeoutRef.current) {
				clearTimeout(saveTimeoutRef.current);
				saveTimeoutRef.current = null;
			}

			saveMiniCrosswordProgressBeacon(
				latestGridRef.current,
				getElapsedSecondsAndPersist(),
				state.puzzle.id
			);
		};

		const handleVisibilityChange = () => {
			if (document.visibilityState === 'hidden') handleSave();
		};
		const handlePageHide = () => handleSave();
		const handleBeforeUnload = () => handleSave();

		document.addEventListener('visibilitychange', handleVisibilityChange); // mobile
		window.addEventListener('pagehide', handlePageHide); // desktop / unloading
		window.addEventListener('beforeunload', handleBeforeUnload); // required for avoiding stale timer

		return () => {
			document.removeEventListener('visibilitychange', handleVisibilityChange);
			window.removeEventListener('pagehide', handlePageHide);
			window.removeEventListener('beforeunload', handleBeforeUnload);
		};
	});

	useEffect(() => {
		// start the timer on mount if the game is already in progress it's not set yet
		if (state.started && !gameOver && !idleTimeoutRef.current) {
			resetIdleTimer();
		}
		return () => {
			if (idleTimeoutRef.current) {
				clearTimeout(idleTimeoutRef.current);
			}
		};
	}, [state.started, gameOver, resetIdleTimer]);

	useEffect(() => {
		return () => {
			if (state.started && !gameOver && !submittedRef.current && state.puzzle) {
				void saveMiniCrosswordProgress(
					latestGridRef.current,
					getElapsedSecondsAndPersist(),
					state.puzzle.id
				);
			}
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const prevGridRef = useRef(state.grid);

	useEffect(() => {
		// Only trigger when the grid reference actually changes
		if (prevGridRef.current === state.grid) return;
		prevGridRef.current = state.grid;

		if (!state.started || gameOver || !state.puzzle || submittedRef.current) return;

		if (saveTimeoutRef.current) {
			clearTimeout(saveTimeoutRef.current);
		}

		saveTimeoutRef.current = setTimeout(() => {
			if (!submittedRef.current && !gameOver && state.puzzle) {
				void saveMiniCrosswordProgress(
					latestGridRef.current,
					getElapsedSecondsAndPersist(),
					state.puzzle.id
				);
			}
		}, AUTOSAVE_DELAY_MS);
	}, [state.grid, state.started, gameOver, state.puzzle, getElapsedSecondsAndPersist]);

	useEffect(() => {
		if (state.started && !gameOver && !idleTimeoutRef.current) {
			resetIdleTimer();
		}
		return () => {
			if (idleTimeoutRef.current) {
				clearTimeout(idleTimeoutRef.current);
			}
		};
	}, [state.started, gameOver, resetIdleTimer]);

	if (state.words.length === 0) {
		return <div>No puzzle available.</div>;
	}

	return (
		<div className={miniCrosswordContainer}>
			<ClientOnly fallback={null}>
				<MINITimer getElapsedSeconds={getElapsedSeconds} />
			</ClientOnly>
			<div className={boardAndHints}>
				<MINIBoard
					words={state.words}
					session={state.session}
					state={state}
					dispatch={handleDispatch}
					activeWord={activeWord}
					disabled={gameOver}
				/>
				<MINIHints
					words={state.words}
					activeCell={state.activeCell}
					activeDirection={state.activeDirection}
					dispatch={handleDispatch}
				/>
			</div>
			<MINIKeyboard
				dispatch={handleDispatch}
				disabled={gameOver}
			/>
			{!state.started && <MINIStartModal />}
			{showResult && <MINIGameOverModal onClose={() => setShowResult(false)} />}
			{isIdlePaused && !gameOver && (
				<MINIIdleModal
					onResume={() => {
						resume();
						setIsIdlePaused(false);
						resetIdleTimer();
					}}
				/>
			)}
			{showIncorrectModal && <MINIIncorrectModal onClose={() => setShowIncorrectModal(false)} />}
		</div>
	);
};

export default MINIApp;
