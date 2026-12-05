import { style, keyframes } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

const slideIn = keyframes({
	from: {
		opacity: 0,
		transform: 'translateX(-50%) translateY(-10px)',
	},
	to: {
		opacity: 1,
		transform: 'translateX(-50%) translateY(0)',
	},
});

export const toast = style({
	position: 'fixed',
	top: '100px',
	left: '50%',
	transform: 'translateX(-50%)',
	background: vars.mindgames.notification.infoBackground,
	color: vars.mindgames.notification.infoText,
	padding: '16px 24px',
	borderRadius: '4px',
	boxShadow: '0 4px 12px oklch(0 0 0 / 15%)',
	fontWeight: 500,
	zIndex: 1000,
	animation: `${slideIn} 0.2s ease-out`,
});
