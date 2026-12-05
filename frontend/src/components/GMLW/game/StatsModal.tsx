import { useGMLW } from 'contexts/gmlwContext';
import { LinkedButton } from 'components/shared/RouterButton';
import Modal from 'components/shared/Modal';
import Stats from '../results/Stats';
import { modalActions, modalBtn } from 'components/shared/modal.css';
import Button from 'components/shared/Button/Button';

interface StatsModalProps {
	onClose: () => void;
}

const StatsModal = ({ onClose }: StatsModalProps) => {
	const { statsData, status, correct_answer } = useGMLW();

	if (!statsData) return null;

	const winLoseMessage =
		status === 'won' ? 'You got it.' : `You missed it. The word was ${correct_answer ?? '?'}.`;

	return (
		<Modal>
			<h2>{winLoseMessage}</h2>
			<Stats statsData={statsData} />
			<div className={modalActions}>
				<Button
					className={modalBtn}
					onClick={onClose}
				>
					Back to Board
				</Button>
				<LinkedButton
					to='/gmlw/results'
					viewTransition={{ types: ['slide-left'] }}
					className={modalBtn}
				>
					Results
				</LinkedButton>
			</div>
		</Modal>
	);
};

export default StatsModal;
