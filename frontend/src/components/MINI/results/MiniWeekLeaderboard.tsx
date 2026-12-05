import type { MiniDailyTime, AnnotatedMiniWeeklyPlayerTime } from 'types/miniResults.types';
import { useLocale } from 'hooks/useLocale';
import {
	leaderboardTable,
	leaderboardRow,
	winningRow,
	winIndicatorColumn,
} from './miniweekleaderboard.css';
import LeaderboardStatusMessage from 'components/shared/LeaderboardStatusMessage';
import WinIndicators from 'components/shared/winIndicators/WinIndicators';
import { formatTime } from 'utils/dateTimeUtils';

const getTimeEntryDisplayValue = (timeEntry: MiniDailyTime) => {
	switch (timeEntry.status) {
		case 'completed':
			return timeEntry.time !== null ? formatTime(timeEntry.time) : '-';
		case 'over_limit':
			return <LeaderboardStatusMessage text='10:00†' />;
		case 'incomplete':
			return <LeaderboardStatusMessage text='inc.' />;
		case 'missed':
			return <LeaderboardStatusMessage text='miss!' />;
		default:
			return '-';
	}
};

const getCellTitle = (timeEntry: MiniDailyTime): string => {
	switch (timeEntry.status) {
		case 'over_limit':
			return 'Took longer than 10 minutes (capped at 10:00)';
		case 'incomplete':
			return 'Puzzle started but not completed (10:00 penalty)';
		case 'missed':
			return 'Puzzle not attempted (10:00 penalty)';
		default:
			return '';
	}
};

interface MiniWeekLeaderboardProps {
	players: AnnotatedMiniWeeklyPlayerTime[];
	week: 'currentWeek' | 'previousWeek';
}

const MiniWeekLeaderboard = ({ players, week }: MiniWeekLeaderboardProps) => {
	const locale = useLocale();
	if (players.length === 0) return <p>No completed puzzles this week.</p>;

	const dates = players[0]?.daily_times.map((d) => d.date) ?? [];

	const validPlayers = players.filter((p) => p.average_time !== null);
	const minAvg =
		validPlayers.length > 0 ? Math.min(...validPlayers.map((p) => p.average_time!)) : Infinity;

	return (
		<table className={leaderboardTable[week]}>
			<thead>
				<tr>
					<th
						className={winIndicatorColumn}
						aria-label='win descriptors'
					/>
					<th>Player</th>
					<th>Avg</th>
					{dates.map((date) => (
						<th key={date}>
							{new Date(date + 'T00:00:00').toLocaleDateString(locale, {
								weekday: 'short',
							})}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{players.map((player) => {
					const isWinning = player.average_time === minAvg;

					return (
						<tr
							key={player.display_name}
							className={[leaderboardRow, isWinning ? winningRow : ''].filter(Boolean).join(' ')}
						>
							<td className={winIndicatorColumn}>
								<WinIndicators
									isLowest={player.isLowest}
									isWinning={player.isWinning}
									wonLastWeek={player.wonLastWeek}
									theme='MINI'
								/>
							</td>
							<td>{player.display_name}</td>
							<td>
								{player.average_time !== null ? formatTime(Math.round(player.average_time)) : '-'}
							</td>
							{player.daily_times.map((day) => (
								<td
									key={day.date}
									title={getCellTitle(day)}
								>
									{getTimeEntryDisplayValue(day)}
								</td>
							))}
						</tr>
					);
				})}
			</tbody>
		</table>
	);
};

export default MiniWeekLeaderboard;
