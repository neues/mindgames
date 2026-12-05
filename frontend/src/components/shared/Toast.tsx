import { useEffect } from 'react';
import { toast } from './Toast.css';

interface ToastProps {
	guessStatus: string;
	onClose: () => void;
	duration?: number;
}

const GUESS_STATUS_MESSAGES: Record<string, string> = {
	not_in_dictionary: 'Not in word list',
	invalid_length: 'Not enough letters',
	game_already_over: 'Game is already over',
	already_guessed: 'Already guessed',
};

const Toast = ({ guessStatus, onClose, duration = 2000 }: ToastProps) => {
	let message = GUESS_STATUS_MESSAGES[guessStatus];

	if (!message) {
		if (guessStatus.startsWith('must_include_')) {
			const letter = guessStatus.replace('must_include_', '');
			message = `Guess must include ${letter}`;
		} else if (guessStatus.startsWith('position_')) {
			const match = /position_(\d+)_must_be_(.)/.exec(guessStatus);
			if (match) {
				message = `Letter ${match[1]} must be ${match[2]}`;
			}
		} else {
			message = 'Invalid guess';
		}
	}

	useEffect(() => {
		const timer = setTimeout(onClose, duration);
		return () => clearTimeout(timer);
	}, [duration, onClose]);

	return (
		<div
			data-testid='toast'
			className={toast}
		>
			{message}
		</div>
	);
};

export default Toast;
