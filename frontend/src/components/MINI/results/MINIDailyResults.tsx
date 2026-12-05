import MiniResultsGrid from './MiniDayResultsTable';
import { miniDaysResults, miniDay, dayTitle } from './minidailyresults.css';
import type { AnnotatedMiniPlayerResult, MiniPlayerResult } from 'types/miniResults.types';

interface MINIDailyResultsProps {
	todayResults: AnnotatedMiniPlayerResult[] | MiniPlayerResult[];
	yesterdayResults: AnnotatedMiniPlayerResult[] | MiniPlayerResult[];
}

const MINIDailyResults = ({ todayResults, yesterdayResults }: MINIDailyResultsProps) => {
	return (
		<div className={miniDaysResults}>
			<div className={miniDay}>
				<h3 className={dayTitle.today}>Today</h3>
				{todayResults.length > 0 ? (
					<MiniResultsGrid
						results={todayResults}
						day='today'
					/>
				) : (
					<p>No results for today yet.</p>
				)}
			</div>

			<div className={miniDay}>
				<h3 className={dayTitle.yesterday}>Yesterday</h3>
				{yesterdayResults.length > 0 ? (
					<MiniResultsGrid
						results={yesterdayResults}
						day='yesterday'
					/>
				) : (
					<p>No results for yesterday.</p>
				)}
			</div>
		</div>
	);
};

export default MINIDailyResults;
