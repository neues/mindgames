import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const modalOverlay = style({
	zIndex: 30,
	position: 'fixed',
	height: '100%',
	width: '100%',
	top: '50%',
	left: '50%',
	transform: 'translate(-50%, -50%)',
	backgroundColor: 'hsl(0 0% 39.2% / 0.4)',
	backdropFilter: 'blur(6px)',
	WebkitBackdropFilter: 'blur(5px)',
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
});

export const modal = style({
	position: 'fixed',
	padding: '16px 8px',
	width: '60%',
	background: vars.mindgames.color.surface,
	borderRadius: '8px',
	display: 'flex',
	flexDirection: 'column',
	justifyContent: 'space-between',
	border: `1px solid ${vars.gmlw.color.primaryText}`,
});

export const modalActions = style({
	marginTop: '12px',
	display: 'flex',
	justifyContent: 'space-around',
});

export const modalBtn = style({
	width: '40%',
});

export const modalText = style({
	fontSize: '0.7em',
});
