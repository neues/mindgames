import { getRouteApi } from '@tanstack/react-router';
import { useLocale } from 'hooks/useLocale';
import WinIndicator from 'components/shared/winIndicators/WinIndicator';
import { DailyScore } from 'types/results.types';
import {
	leaderboardTable,
	leaderboardTableMessage,
	winIndicatorColumn,
	winningRow,
} from './leaderboardtable.css.ts';

const routeApi = getRouteApi('/gmlw/results');

const statusSpan = (text: string) => <span className={leaderboardTableMessage}>{text}</span>;

const CurrentWeekLeaderboard = () => {
	const { leaderboard, currentAvgMinPlayers } = routeApi.useLoaderData({
		select: (d) => ({
			leaderboard: d.leaderboard,
			currentAvgMinPlayers: d.currentAvgMinPlayers,
		}),
	});
	const locale = useLocale();

	if (!leaderboard) return null;

	const allDates = Array.from(
		new Set(leaderboard.current_week.flatMap((p) => p.daily_scores.map((d) => d.date)))
	).sort();

	const getScoreEntryDisplayValue = (scoreEntry: DailyScore | undefined) => {
		if (!scoreEntry) return '—';

		switch (scoreEntry.status) {
			case 'won':
				return scoreEntry.score;
			case 'lost':
				return statusSpan('lost');
			case 'incomplete':
				return statusSpan('inc.');
			case 'miss':
				return statusSpan('miss!');
			case 'hidden':
				return statusSpan('hidden');
		}
	};

	return (
		<table className={leaderboardTable}>
			<thead>
				<tr>
					<th
						className={winIndicatorColumn}
						aria-label='win descriptors'
					></th>

					<th>Player</th>
					<th>Avg</th>
					<th>Total</th>
					{allDates.map((date) => (
						<th key={date}>
							{new Date(date).toLocaleDateString(locale, {
								weekday: 'short',
								day: 'numeric',
							})}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{leaderboard.current_week.map((player) => (
					<tr
						key={player.display_name}
						className={currentAvgMinPlayers.includes(player.display_name) ? winningRow : undefined}
					>
						<td className={winIndicatorColumn}>
							{currentAvgMinPlayers.includes(player.display_name) && (
								<WinIndicator variant='GMLWwinning' />
							)}
						</td>

						<td>{player.display_name}</td>
						<td>
							{player.current_avg === null
								? statusSpan('hidden')
								: player.qualified
									? player.current_avg
									: `${player.current_avg}*`}
						</td>
						<td>
							{player.current_avg === null
								? statusSpan('hidden')
								: player.qualified
									? player.total_guesses
									: `${player.total_guesses}*`}
						</td>
						{allDates.map((date) => {
							const entry = player.daily_scores.find((d) => d.date === date);
							return <td key={date}>{getScoreEntryDisplayValue(entry)}</td>;
						})}
					</tr>
				))}
			</tbody>
		</table>
	);
};

export default CurrentWeekLeaderboard;
