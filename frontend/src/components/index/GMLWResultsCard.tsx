import { getRouteApi } from '@tanstack/react-router';
import { useState, useRef, useEffect } from 'react';
import ResultsGrid from '../GMLW/results/ResultsGrid';
import { useLocale } from 'hooks/useLocale';
import { gameCard } from './gamecard.css';
import {
	resultsCardInner,
	currentDayContainer,
	resultsCardMessage,
	resultsList,
	gameCardDate,
	resultsHorizontalFlow,
} from './gmlwresultscard.css.ts';

const routeApi = getRouteApi('/');

const GMLWResultsCard = () => {
	const { results, todayResults, yesterdayResults } = routeApi.useLoaderData();
	const locale = useLocale();

	const [activeTodayIndex, setActiveTodayIndex] = useState<number | null>(null);
	const [activeYesterdayIndex, setActiveYesterdayIndex] = useState<number | null>(null);

	const todayScrollRef = useRef<HTMLDivElement>(null);
	const yesterdayScrollRef = useRef<HTMLDivElement>(null);

	const todayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const yesterdayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		const setupScroll = (
			container: HTMLDivElement | null,
			setActive: React.Dispatch<React.SetStateAction<number | null>>,
			timeoutRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>
		) => {
			if (!container) return null;

			let rafId: number | null = null;

			const handleScroll = () => {
				if (rafId !== null) return;

				rafId = requestAnimationFrame(() => {
					rafId = null;

					const maxScroll = container.scrollWidth - container.clientWidth;

					if (maxScroll <= 0) {
						setActive(null);
						return;
					}

					const progress = container.scrollLeft / maxScroll;
					const childrenCount = container.children.length;
					const active = Math.round(progress * (childrenCount - 1));

					setActive(active);

					if (timeoutRef.current) {
						clearTimeout(timeoutRef.current);
					}

					timeoutRef.current = setTimeout(() => {
						setActive(null);
					}, 600);
				});
			};

			container.addEventListener('scroll', handleScroll, { passive: true });

			return () => {
				container.removeEventListener('scroll', handleScroll);
				if (rafId !== null) cancelAnimationFrame(rafId);
				if (timeoutRef.current) clearTimeout(timeoutRef.current);
			};
		};

		const cleanupToday = setupScroll(todayScrollRef.current, setActiveTodayIndex, todayTimeoutRef);
		const cleanupYesterday = setupScroll(
			yesterdayScrollRef.current,
			setActiveYesterdayIndex,
			yesterdayTimeoutRef
		);

		return () => {
			cleanupToday?.();
			cleanupYesterday?.();
		};
	}, []);

	if (!results) {
		return (
			<div className={gameCard}>
				<div className={resultsCardInner}>
					<p className={resultsCardMessage}>Results unavailable.</p>
				</div>
			</div>
		);
	}

	const { today, yesterday, user_completed } = results;

	const todayLabel = new Date(today.date).toLocaleDateString(locale, {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
	});

	const yesterdayLabel = new Date(yesterday.date).toLocaleDateString(locale, {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
	});

	return (
		<div className={gameCard}>
			<div className={resultsCardInner}>
				<div className={currentDayContainer}>
					<h4 className={gameCardDate}>{todayLabel}</h4>
					<span>
						{!today.results.length &&
							!today.in_progress_players.length &&
							!today.completed_players.length && (
								<p className={resultsCardMessage}>No one has played yet today</p>
							)}
						{today.in_progress_players.length > 0 && (
							<p className={resultsCardMessage}>
								In progress: {today.in_progress_players.join(', ')}
							</p>
						)}
						{!user_completed && today.completed_players.length > 0 && (
							<p className={resultsCardMessage}>Completed: {today.completed_players.join(', ')}</p>
						)}
					</span>
				</div>

				{today.results.length > 0 && (
					<div
						ref={todayScrollRef}
						data-scroll-container
						className={`${resultsList} ${resultsHorizontalFlow}`}
					>
						{todayResults.map((result, index) => (
							<ResultsGrid
								key={result.display_name}
								result={result}
								isLowest={result.isLowest}
								isWinning={result.isWinning}
								wonLastWeek={result.wonLastWeek}
								isActive={index === activeTodayIndex}
							/>
						))}
					</div>
				)}

				<h4 className={gameCardDate}>{yesterdayLabel}</h4>
				{yesterday.results.length > 0 ? (
					<div
						ref={yesterdayScrollRef}
						data-scroll-container
						className={`${resultsList} ${resultsHorizontalFlow}`}
					>
						{yesterdayResults.map((result, index) => (
							<ResultsGrid
								key={result.display_name}
								result={result}
								isLowest={result.isLowest}
								isWinning={result.isWinning}
								wonLastWeek={result.wonLastWeek}
								isActive={index === activeYesterdayIndex}
							/>
						))}
					</div>
				) : (
					<p className={resultsCardMessage}>No results for yesterday.</p>
				)}
				{yesterday.in_progress_players.length > 0 && (
					<p className={resultsCardMessage}>
						In progress: {yesterday.in_progress_players.join(', ')}
					</p>
				)}
			</div>
		</div>
	);
};

export default GMLWResultsCard;
