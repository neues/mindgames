import { useMiniDispatch } from 'contexts/miniContext';
import Modal from 'components/shared/Modal';
import { modalActions, modalBtn, modalText } from 'components/shared/modal.css';
import Button from 'components/shared/Button/Button';

const MINIStartModal = () => {
	const dispatch = useMiniDispatch();

	return (
		<Modal>
			<h2>Mini Crossword</h2>
			<div className={modalText}>
				<p>Solve a timed 5x5 crossword. See if you can solve it the fastest.</p>
				<p>Click a cell to begin typing, or use the on-screen keyboard on mobile.</p>
				<p>
					Tap <kbd>Tab</kbd> or <kbd>Enter</kbd> to jump to the next clue.
				</p>
				<p>
					Tap <kbd>Backspace</kbd> to erase a letter.
				</p>
				<p>
					Tap the clue or a filled cell twice to switch between <strong>Across</strong> and{' '}
					<strong>Down</strong> directions.
				</p>
			</div>
			<div className={modalActions}>
				<Button
					className={modalBtn}
					onClick={() => dispatch({ type: 'startGame' })}
				>
					Start
				</Button>
			</div>
		</Modal>
	);
};

export default MINIStartModal;
