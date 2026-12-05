import { useEffect } from 'react';
import Modal from 'components/shared/Modal';
import { modalActions, modalBtn } from 'components/shared/modal.css';
import Button from 'components/shared/Button/Button';

interface MINIIdleModalProps {
	onResume: () => void;
}

const MINIIdleModal = ({ onResume }: MINIIdleModalProps) => {
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				onResume();
			}
		};
		document.addEventListener('keydown', handleKeyDown);
		return () => document.removeEventListener('keydown', handleKeyDown);
	}, [onResume]);

	return (
		<Modal>
			<h2>Hello?</h2>
			<p>Did you go somewhere?</p>
			<div className={modalActions}>
				<Button
					className={modalBtn}
					onClick={onResume}
				>
					Resume
				</Button>
			</div>
		</Modal>
	);
};

export default MINIIdleModal;
