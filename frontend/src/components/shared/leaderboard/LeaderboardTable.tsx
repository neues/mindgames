import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import {
	leaderboardTable,
	leaderboardTitle,
	leaderboardHeaderCell,
	leaderboardCell,
	leaderboardContainer,
	leaderboardContainerCompact,
	leaderboardScroll,
	leaderboardCompact,
	dayColumn,
	frozenIndicator,
	frozenName,
	frozenAvg,
	frozenTotal,
	frozenColGroupEdge,
	titleVariantByLeaderboardVariant,
	type LeaderboardVariant,
} from './leaderboard.css';
import OverflowMarquee from '../overflowMarquee/OverflowMarquee';

interface LeaderboardPlayer {
	display_name: string;
}

interface LeaderboardTableProps<T extends LeaderboardPlayer> {
	variant: LeaderboardVariant;
	title?: ReactNode;
	rowClassName?: string;
	winningRowClassName: string;
	winIndicatorColumnClassName: string;
	players: T[];
	isWinning: (player: T) => boolean;
	renderWinIndicator: (player: T) => ReactNode;
	renderAvg: (player: T) => ReactNode;
	renderTotal?: (player: T) => ReactNode;
	dates?: string[];
	renderDayHeader?: (date: string) => ReactNode;
	renderDays?: (player: T) => ReactNode;
}

function LeaderboardTable<T extends LeaderboardPlayer>({
	variant,
	title,
	rowClassName,
	winningRowClassName,
	winIndicatorColumnClassName,
	players,
	isWinning,
	renderWinIndicator,
	renderAvg,
	renderTotal,
	dates,
	renderDayHeader,
	renderDays,
}: LeaderboardTableProps<T>) {
	const orderedDates = dates ? [...dates].reverse() : undefined;
	const hasDays = !!dates?.length;
	const scrollRef = useRef<HTMLDivElement>(null);
	const [isOverflowing, setIsOverflowing] = useState(false);

	useEffect(() => {
		const el = scrollRef.current;
		if (!el) return;
		const check = () => setIsOverflowing(el.scrollWidth > el.clientWidth);
		check();
		const observer = new ResizeObserver(check);
		observer.observe(el);
		return () => observer.disconnect();
	}, [dates, players]);

	const edge = isOverflowing ? frozenColGroupEdge : '';

	return (
		<div
			className={[leaderboardContainer, hasDays ? '' : leaderboardContainerCompact]
				.filter(Boolean)
				.join(' ')}
		>
			{title && (
				<h3 className={leaderboardTitle[titleVariantByLeaderboardVariant[variant]]}>{title}</h3>
			)}
			<div
				className={leaderboardScroll}
				ref={scrollRef}
			>
				<table
					className={[leaderboardTable[variant], hasDays ? '' : leaderboardCompact]
						.filter(Boolean)
						.join(' ')}
				>
					<thead>
						<tr>
							<th
								className={[
									leaderboardHeaderCell,
									winIndicatorColumnClassName,
									frozenIndicator,
								].join(' ')}
								aria-label='win descriptors'
							/>
							<th className={[leaderboardHeaderCell, frozenName].join(' ')}>Player</th>
							<th
								className={[leaderboardHeaderCell, frozenAvg, renderTotal ? '' : edge]
									.filter(Boolean)
									.join(' ')}
							>
								Avg
							</th>
							{renderTotal && (
								<th
									className={[leaderboardHeaderCell, frozenTotal, edge].filter(Boolean).join(' ')}
								>
									Total
								</th>
							)}
							{orderedDates?.map((date) => (
								<th
									key={date}
									className={[leaderboardHeaderCell, dayColumn].join(' ')}
								>
									{renderDayHeader?.(date)}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{players.map((player) => {
							const rowClass =
								[rowClassName, isWinning(player) ? winningRowClassName : '']
									.filter(Boolean)
									.join(' ') || undefined;
							return (
								<tr
									key={player.display_name}
									className={rowClass}
								>
									<td
										className={[leaderboardCell, winIndicatorColumnClassName, frozenIndicator].join(
											' '
										)}
									>
										{renderWinIndicator(player)}
									</td>
									<td className={[leaderboardCell, frozenName].join(' ')}>
										<OverflowMarquee>{player.display_name}</OverflowMarquee>
									</td>
									<td
										className={[leaderboardCell, frozenAvg, renderTotal ? '' : edge]
											.filter(Boolean)
											.join(' ')}
									>
										{renderAvg(player)}
									</td>
									{renderTotal && (
										<td className={[leaderboardCell, frozenTotal, edge].filter(Boolean).join(' ')}>
											{renderTotal(player)}
										</td>
									)}
									{Children.toArray(renderDays?.(player)).reverse()}
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);
}

export default LeaderboardTable;
