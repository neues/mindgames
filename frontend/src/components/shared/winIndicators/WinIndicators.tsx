import { winIndicators } from './winindicators.css';
import WinIndicator from './WinIndicator';

interface WinIndicatorsProps {
	isLowest?: boolean;
	isWinning?: boolean;
	wonLastWeek?: boolean;
	theme: 'GMLW' | 'MINI';
}

const WinIndicators = ({ isLowest, isWinning, wonLastWeek, theme }: WinIndicatorsProps) => {
	if (!isLowest && !isWinning && !wonLastWeek) return null;
	return (
		<div className={winIndicators}>
			{isLowest && <WinIndicator variant={`${theme}lowest`} />}
			{isWinning && <WinIndicator variant={`${theme}winning`} />}
			{wonLastWeek && <WinIndicator variant={`${theme}wonLastWeek`} />}
		</div>
	);
};

export default WinIndicators;
