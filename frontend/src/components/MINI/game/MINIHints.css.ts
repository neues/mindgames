import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const crosswordClues = style({
	textAlign: 'left',
	margin: '0 auto',
	'@media': {
		'(max-width: 768px)': {
			padding: '6px',
			boxSizing: 'border-box',
			width: '100%',
			flexGrow: 1,
			display: 'flex',
			flexDirection: 'column',
			justifyContent: 'center',
		},
	},
});

export const mobileHintContainer = style({
	display: 'none',
	'@media': {
		'(max-width: 768px)': {
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: '0.5rem',
			height: '100%',
		},
	},
});

export const navButton = style({
	minWidth: '45px',
});

export const activeClueButton = style({
	flex: 1,
	textAlign: 'center',
	height: 'calc(100% - 12px)',
});

export const mobileOnly = style({
	display: 'none',
	'@media': {
		'(max-width: 768px)': {
			display: 'block',
		},
	},
});

export const desktopOnly = style({
	display: 'flex',
	gap: '24px',
	'@media': {
		'(max-width: 768px)': {
			display: 'none',
		},
	},
});

export const acrossCluesLabel = style({
	display: 'inline-block',
	background: vars.mini.color.primaryBackground,
	color: vars.mini.color.letter,
	padding: '12px 32px',
	borderRadius: '4px',
	margin: '8px 0',
});

export const downCluesLabel = style({
	display: 'inline-block',
	background: vars.mini.color.secondaryBackground,
	color: vars.mini.color.letter,
	padding: '12px 32px',
	borderRadius: '4px',
	margin: '8px 0',
});
