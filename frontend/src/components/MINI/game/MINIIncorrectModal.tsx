import Modal from 'components/shared/Modal';
import { modalActions, modalBtn } from 'components/shared/modal.css';
import Button from 'components/shared/Button/Button';

interface MINIIncorrectModalProps {
	onClose: () => void;
}

const MINIIncorrectModal = ({ onClose }: MINIIncorrectModalProps) => {
	return (
		<Modal>
			<h2>You Got Something Wrong</h2>
			<p>You have something incorrect. Try to fix it.</p>
			<div className={modalActions}>
				<Button
					className={modalBtn}
					onClick={onClose}
				>
					Resume
				</Button>
			</div>
		</Modal>
	);
};

export default MINIIncorrectModal;
