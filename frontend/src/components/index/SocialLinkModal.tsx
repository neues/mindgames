import Modal from 'components/shared/Modal';
import { modalActions, modalBtn, modalText } from 'components/shared/modal.css';
import Button from 'components/shared/Button/Button';

interface SocialLinkModalProps {
	onClose: () => void;
	onClick?: () => void;
	socialLink: string;
}

const SocialLinkModal = ({ onClose, socialLink }: SocialLinkModalProps) => {
	const socialLinkText = import.meta.env.VITE_SOCIAL_LINK_TEXT;
	return (
		<Modal>
			{socialLinkText && (
				<div
					className={modalText}
					dangerouslySetInnerHTML={{ __html: socialLinkText }}
				/>
			)}
			<div className={modalActions}>
				<Button
					className={modalBtn}
					onClick={onClose}
				>
					Return
				</Button>
				<Button
					className={modalBtn}
					onClick={onClose}
					href={socialLink}
					target='_blank'
					rel='noreferrer'
				>
					Join
				</Button>
			</div>
		</Modal>
	);
};

export default SocialLinkModal;
