import type { ReactNode } from 'react';
import type { MiniDailyTime, AnnotatedMiniWeeklyPlayerTime } from 'types/miniResults.types';
import { useLocale } from 'hooks/useLocale';
import {
	leaderboardRow,
	winningRow,
	winIndicatorColumn,
	leaderboardCell,
} from 'components/shared/leaderboard/leaderboard.css';
import LeaderboardStatusMessage from 'components/shared/LeaderboardStatusMessage';
import WinIndicators from 'components/shared/winIndicators/WinIndicators';
import LeaderboardTable from 'components/shared/leaderboard/LeaderboardTable';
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
	title?: ReactNode;
}

const MiniWeekLeaderboard = ({ players, week, title }: MiniWeekLeaderboardProps) => {
	const locale = useLocale();
	if (players.length === 0) return <p>No completed puzzles this week.</p>;

	const dates = players[0]?.daily_times.map((d) => d.date) ?? [];

	const validPlayers = players.filter((p) => p.average_time !== null);
	const minAvg =
		validPlayers.length > 0 ? Math.min(...validPlayers.map((p) => p.average_time!)) : Infinity;

	return (
		<LeaderboardTable
			variant={week === 'currentWeek' ? 'miniCurrentWeek' : 'miniPreviousWeek'}
			title={title}
			winningRowClassName={winningRow}
			rowClassName={leaderboardRow}
			winIndicatorColumnClassName={winIndicatorColumn}
			players={players}
			isWinning={(player) => player.average_time === minAvg}
			renderWinIndicator={(player) => (
				<WinIndicators
					isLowest={player.isLowest}
					isWinning={player.isWinning}
					wonLastWeek={player.wonLastWeek}
					theme='MINI'
				/>
			)}
			renderAvg={(player) =>
				player.average_time !== null ? formatTime(Math.round(player.average_time)) : '-'
			}
			dates={dates}
			renderDayHeader={(date) =>
				new Date(date + 'T00:00:00').toLocaleDateString(locale, { weekday: 'short' })
			}
			renderDays={(player) =>
				player.daily_times.map((day) => (
					<td
						key={day.date}
						className={leaderboardCell}
						title={getCellTitle(day)}
					>
						{getTimeEntryDisplayValue(day)}
					</td>
				))
			}
		/>
	);
};

export default MiniWeekLeaderboard;
