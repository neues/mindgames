import type { ReactNode } from 'react';
import {
	leaderboardTable,
	leaderboardTitle,
	leaderboardHeaderCell,
	leaderboardCell,
	leaderboardContainer,
	titleVariantByLeaderboardVariant,
	type LeaderboardVariant,
} from './leaderboard.css';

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
	return (
		<div className={leaderboardContainer}>
			{title && (
				<h3 className={leaderboardTitle[titleVariantByLeaderboardVariant[variant]]}>{title}</h3>
			)}
			<table className={leaderboardTable[variant]}>
				<thead>
					<tr>
						<th
							className={[leaderboardHeaderCell, winIndicatorColumnClassName].join(' ')}
							aria-label='win descriptors'
						/>
						<th className={leaderboardHeaderCell}>Player</th>
						<th className={leaderboardHeaderCell}>Avg</th>
						{renderTotal && <th className={leaderboardHeaderCell}>Total</th>}
						{dates?.map((date) => (
							<th
								key={date}
								className={leaderboardHeaderCell}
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
								<td className={[leaderboardCell, winIndicatorColumnClassName].join(' ')}>
									{renderWinIndicator(player)}
								</td>
								<td className={leaderboardCell}>{player.display_name}</td>
								<td className={leaderboardCell}>{renderAvg(player)}</td>
								{renderTotal && <td className={leaderboardCell}>{renderTotal(player)}</td>}
								{renderDays?.(player)}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}

export default LeaderboardTable;
