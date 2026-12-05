import { style } from '@vanilla-extract/css';

export const devResetButton = style({
	position: 'fixed',
	bottom: '12px',
	right: '12px',
	zIndex: 50,
	background: 'red',
	color: 'white',
	fontSize: '0.7rem',
});
