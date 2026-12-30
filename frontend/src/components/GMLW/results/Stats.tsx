import type { StatsResponse } from 'types/gmlwResults.types';
import {
	statsBar,
	distributionBar,
	distributionRow,
	distributionLabel,
	distributionFill,
	distributionCount,
} from './stats.css';

interface StatsProps {
	statsData: StatsResponse;
}

const Stats = ({ statsData }: StatsProps) => {
	const maxCount = Math.max(...Object.values(statsData.guess_distribution), 1);

	return (
		<div
			className={statsBar}
			data-testid='stats'
		>
			<div>
				<span>{statsData.streak}</span>
				<span> Day Streak | </span>
				<span>{Math.round(statsData.success_rate)}%</span>
				<span> Success Rate | </span>
				<span>{statsData.games_solved}</span>
				<span>{` Word${statsData.games_played > 1 ? 's' : ''} Solved`} | </span>
				<span>{statsData.games_played}</span>
				<span>{` Game${statsData.games_played > 1 ? 's' : ''} Played | `}</span>
				<span>{statsData.average_attempts?.toFixed(1)}</span>
				<span> Average Attempts</span>
			</div>
			<div className={distributionBar}>
				Guess Distribution
				{[1, 2, 3, 4, 5, 6].map((n) => {
					const count = statsData.guess_distribution[n] ?? 0;
					return (
						<div
							key={n}
							className={distributionRow}
						>
							<span className={distributionLabel}>{n}</span>
							<div
								className={distributionFill}
								style={{ width: `${(count / maxCount) * 100}%` }}
							>
								{count !== 0 && <span className={distributionCount}>{count}</span>}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
};

export default Stats;
