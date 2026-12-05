import { useMini } from 'contexts/miniContext';
import { LinkedButton } from 'components/shared/RouterButton';
import Modal from 'components/shared/Modal';
import { modalActions, modalBtn } from 'components/shared/modal.css';
import Button from 'components/shared/Button/Button';

interface MINIGameOverModalProps {
	onClose: () => void;
}

const MINIGameOverModal = ({ onClose }: MINIGameOverModalProps) => {
	const { submitResult } = useMini();

	if (!submitResult) return null;

	const message = submitResult.puzzle_expired
		? "Time's up — this puzzle has expired."
		: submitResult.all_correct
			? 'Solved it.'
			: 'Not quite — some letters are incorrect.';

	return (
		<Modal>
			<h2>{message}</h2>
			<div className={modalActions}>
				<Button
					className={modalBtn}
					onClick={onClose}
				>
					Back to Board
				</Button>
				<LinkedButton
					to='/mini/results'
					viewTransition={{ types: ['slide-left'] }}
					className={modalBtn}
				>
					Results
				</LinkedButton>
			</div>
		</Modal>
	);
};

export default MINIGameOverModal;
