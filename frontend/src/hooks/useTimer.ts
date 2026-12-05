import { useEffect, useRef, useState, useCallback } from 'react';

export function useTimer(initialSeconds: number, shouldBeRunning: boolean, isGameOver: boolean) {
	const accumulatedRef = useRef(initialSeconds);
	const startedAtRef = useRef<number | null>(null);
	const [, setTick] = useState(0);

	// track running status for safe render-time derivation
	const [isRunning, setIsRunning] = useState(shouldBeRunning && !isGameOver);

	// Sync if initialSeconds changes from backend (e.g., session fetched after mount)
	const prevInitialRef = useRef(initialSeconds);
	useEffect(() => {
		if (initialSeconds !== prevInitialRef.current) {
			if (startedAtRef.current !== null) {
				const currentSegment = Math.floor((Date.now() - startedAtRef.current) / 1000);
				accumulatedRef.current += currentSegment;
			}
			accumulatedRef.current = initialSeconds;
			startedAtRef.current = shouldBeRunning && !isGameOver ? Date.now() : null;
			setIsRunning(shouldBeRunning && !isGameOver); // Sync state with ref
			prevInitialRef.current = initialSeconds;
			setTick((t) => t + 1);
		}
	}, [initialSeconds, shouldBeRunning, isGameOver]);

	// Handle transitions to "running" state
	useEffect(() => {
		if (shouldBeRunning && !isGameOver && startedAtRef.current === null) {
			startedAtRef.current = Date.now();
			setIsRunning(true);
			setTick((t) => t + 1);
		}
	}, [shouldBeRunning, isGameOver]);

	const getElapsedSeconds = useCallback(() => {
		if (startedAtRef.current === null) {
			return accumulatedRef.current;
		}
		const currentSegment = Math.floor((Date.now() - startedAtRef.current) / 1000);
		return accumulatedRef.current + currentSegment;
	}, []);

	const pause = useCallback(() => {
		if (startedAtRef.current !== null) {
			const currentSegment = Math.floor((Date.now() - startedAtRef.current) / 1000);
			accumulatedRef.current += currentSegment;
			startedAtRef.current = null;
			setIsRunning(false);
			setTick((t) => t + 1);
		}
	}, []);

	const resume = useCallback(() => {
		if (startedAtRef.current === null && shouldBeRunning && !isGameOver) {
			startedAtRef.current = Date.now();
			setIsRunning(true);
			setTick((t) => t + 1);
		}
	}, [shouldBeRunning, isGameOver]);

	// Stop on game over
	useEffect(() => {
		if (isGameOver) {
			pause();
		}
	}, [isGameOver, pause]);

	const isTicking = isRunning && !isGameOver;

	// Tick interval for UI updates (forces re-render so MINITimer can read getElapsedSeconds)
	useEffect(() => {
		if (!isTicking) return;

		const interval = setInterval(() => {
			setTick((t) => t + 1);
		}, 1000);

		return () => clearInterval(interval);
	}, [isTicking]);

	return { getElapsedSeconds, pause, resume };
}
