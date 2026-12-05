import { style, keyframes } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const gameCard = style({
	margin: '8px 8px',
});

export const gameButtonStack = style({
	display: 'flex',
	flexDirection: 'column',
	width: '50%',
	alignItems: 'flex-end',
});

export const gameCardButton = style({
	width: '100%',
	margin: '5px 0',
	maxWidth: '300px',
});

export const gameButtonInner = style({
	display: 'flex',
	alignItems: 'center',
	width: '100%',
	boxSizing: 'border-box',
	textAlign: 'left',
	justifyContent: 'space-between',
});

export const gameButtonTitle = style({
	minWidth: '110px',
	maxWidth: '120px',
	margin: '12px 0 0 0',
	zIndex: '10',
	lineHeight: '0.75',
});

export const gameButtonTitleNoMargin = style({
	width: '100px',
	margin: '0',
	zIndex: '10',
	lineHeight: '0.7',
	textAlign: 'right',
});

export const gameButtonLeft = style({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	flex: 1,
	maxWidth: '200px',
});

export const gmlwAnimation = style({
	position: 'relative',
	top: '-12px',
	padding: '8px',
	maskImage: `linear-gradient(to left, ${vars.mindgames.color.backdrop}, oklch(0.628 0.2577 29.23 / 0%) 95%)`,
});

const wigglePause = keyframes({
	'0%': { transform: 'rotate(0deg)' },
	'5%': { transform: 'rotate(3deg)' },
	'10%': { transform: 'rotate(-3deg)' },
	'15%': { transform: 'rotate(3deg)' },
	'20%': { transform: 'rotate(-3deg)' },
	'25%': { transform: 'rotate(0deg)' },
	'100%': { transform: 'rotate(0deg)' },
});

export const titleImage = style({
	height: '60px',
	animation: `${wigglePause} 8s ease-in-out infinite`,
});
