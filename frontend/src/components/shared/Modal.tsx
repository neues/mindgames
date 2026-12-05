import { modalOverlay, modal } from './modal.css';
import { ReactNode } from 'react';

interface ModalProps {
	children: ReactNode;
}

const Modal = ({ children }: ModalProps) => (
	<div className={modalOverlay}>
		<div className={modal}>{children}</div>
	</div>
);

export default Modal;
