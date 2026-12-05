import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const keyboard = style({
	width: '100vw',
	alignContent: 'stretch',
	alignItems: 'stretch',
	marginTop: 'auto',
});

export const keyboardRow = style({
	display: 'flex',
	justifyContent: 'center',
	width: '100vw',
	alignContent: 'stretch',
	alignItems: 'stretch',
	marginBottom: '2px',
});

export const keyboardButton = style({
	padding: 0,
	height: '54px',
	width: '40px',
	margin: '0 1px',
	background: vars.mindgames.color.surface,
	borderColor: vars.mindgames.color.surface,
});

export const keyboardBigKey = style({
	width: '60px',
});
