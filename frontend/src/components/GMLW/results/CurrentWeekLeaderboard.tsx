import type { ReactNode } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import { useLocale } from 'hooks/useLocale';
import WinIndicator from 'components/shared/winIndicators/WinIndicator';
import { DailyScore } from 'types/results.types';
import LeaderboardTable from 'components/shared/leaderboard/LeaderboardTable';
import { leaderboardTableMessage } from './leaderboardtable.css.ts';
import {
	leaderboardRow,
	winningRow,
	winIndicatorColumn,
	leaderboardCell,
} from 'components/shared/leaderboard/leaderboard.css';

const routeApi = getRouteApi('/gmlw/results');

const statusSpan = (text: string) => <span className={leaderboardTableMessage}>{text}</span>;

interface CurrentWeekLeaderboardProps {
	title?: ReactNode;
}

const CurrentWeekLeaderboard = ({ title }: CurrentWeekLeaderboardProps) => {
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
		<LeaderboardTable
			variant='gmlwCurrentWeek'
			title={title}
			winningRowClassName={winningRow}
			rowClassName={leaderboardRow}
			winIndicatorColumnClassName={winIndicatorColumn}
			players={leaderboard.current_week}
			isWinning={(player) => currentAvgMinPlayers.includes(player.display_name)}
			renderWinIndicator={(player) =>
				currentAvgMinPlayers.includes(player.display_name) && <WinIndicator variant='GMLWwinning' />
			}
			renderAvg={(player) =>
				player.current_avg === null
					? statusSpan('hidden')
					: player.qualified
						? player.current_avg
						: `${player.current_avg}*`
			}
			renderTotal={(player) =>
				player.current_avg === null
					? statusSpan('hidden')
					: player.qualified
						? player.total_guesses
						: `${player.total_guesses}*`
			}
			dates={allDates}
			renderDayHeader={(date) =>
				new Date(date).toLocaleDateString(locale, { weekday: 'short', day: 'numeric' })
			}
			renderDays={(player) =>
				allDates.map((date) => {
					const entry = player.daily_scores.find((d) => d.date === date);
					return (
						<td
							key={date}
							className={leaderboardCell}
						>
							{getScoreEntryDisplayValue(entry)}
						</td>
					);
				})
			}
		/>
	);
};

export default CurrentWeekLeaderboard;
