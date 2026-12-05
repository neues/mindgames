import { useEffect, useState, useRef } from 'react';
import { useGMLWDispatch, useGMLW } from 'contexts/gmlwContext';
import { gmlwContent } from './GMLWApp.css';
import WordBoard from './WordBoard';
import Input from './Input';
import GMLWKeyboard from './GMLWKeyboard';
import Toast from 'components/shared/Toast';
import StatsModal from './StatsModal';
import DevResetButton from './DevResetButton';

function GMLWApp() {
	const dispatch = useGMLWDispatch();
	const { last_guess_status, game_over, statsData } = useGMLW();
	const [showStats, setShowStats] = useState(false);
	const statsModalShown = useRef(false);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		void (async () => {
			if (game_over && statsData && !statsModalShown.current) {
				await new Promise((resolve) => setTimeout(resolve, 1000));
				statsModalShown.current = true;
				setShowStats(true);
			}
		})();
	}, [statsData, game_over]);

	return (
		<div className={gmlwContent}>
			{last_guess_status &&
				last_guess_status !== 'accepted' &&
				last_guess_status !== 'puzzle_expired' && (
					<Toast
						guessStatus={last_guess_status}
						onClose={() => dispatch({ type: 'clearGuessStatus' })}
					/>
				)}
			<WordBoard />
			<Input inputRef={inputRef} />
			<GMLWKeyboard />
			{showStats && (
				<StatsModal
					onClose={() => {
						setShowStats(false);
						// TODO: puzzle_expired reset
					}}
				/>
			)}
			{import.meta.env.DEV && <DevResetButton />}
		</div>
	);
}

export default GMLWApp;
