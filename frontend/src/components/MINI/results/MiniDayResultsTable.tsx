import type { AnnotatedMiniPlayerResult, MiniPlayerResult } from 'types/miniResults.types';
import { miniDayTable, resultRow, winIndicatorColumn } from './minidayresultstable.css';
import WinIndicators from 'components/shared/winIndicators/WinIndicators';
import { formatTime } from 'utils/dateTimeUtils';
import OverflowMarquee from 'components/shared/overflowMarquee/OverflowMarquee';

interface MiniResultsGridProps {
	results: AnnotatedMiniPlayerResult[] | MiniPlayerResult[];
	day: 'today' | 'yesterday';
}

const isAnnotated = (
	result: MiniPlayerResult | AnnotatedMiniPlayerResult
): result is AnnotatedMiniPlayerResult => {
	return 'isLowest' in result;
};

const MiniResultsGrid = ({ results, day }: MiniResultsGridProps) => {
	const minTime = results.length ? Math.min(...results.map((r) => r.time_taken_seconds)) : Infinity;
	return (
		<table className={miniDayTable[day]}>
			<thead>
				<tr>
					<th
						className={winIndicatorColumn}
						aria-label='win descriptors'
					></th>
					<th>Name</th>
					<th>Time</th>
				</tr>
			</thead>
			<tbody>
				{results.map((result) => {
					const annotated = isAnnotated(result);
					return (
						<tr
							key={`${result.display_name}-${day}`}
							className={resultRow}
						>
							<td>
								<WinIndicators
									isLowest={annotated ? result.isLowest : result.time_taken_seconds === minTime}
									isWinning={annotated ? result.isWinning : false}
									wonLastWeek={annotated ? result.wonLastWeek : false}
									theme={'MINI'}
								/>
							</td>
							<td>
								<OverflowMarquee>{result.display_name}</OverflowMarquee>
							</td>
							<td>{formatTime(result.time_taken_seconds)}</td>
						</tr>
					);
				})}
			</tbody>
		</table>
	);
};

export default MiniResultsGrid;
