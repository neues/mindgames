import { devResetGame } from 'api/gmlw';
import { useGMLWDispatch } from 'contexts/gmlwContext';
import { devResetButton } from './devresetbutton.css';

const DevResetButton = () => {
	const dispatch = useGMLWDispatch();

	const handleReset = async () => {
		await devResetGame();
		dispatch({ type: 'resetGameState' });
	};

	return (
		<button
			className={devResetButton}
			onClick={() => void handleReset()}
		>
			reset
		</button>
	);
};

export default DevResetButton;
