import { style, globalStyle, keyframes, createVar } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const resultsCardInner = style({
	display: 'flex',
	flexDirection: 'column',
	width: '100%',
	boxSizing: 'border-box',
	textAlign: 'left',
});

globalStyle(`${resultsCardInner} p`, {
	margin: 0,
});

export const currentDayContainer = style({
	display: 'flex',
	gap: '16px',
	alignItems: 'center',
});

export const gameCardDate = style({
	margin: '0',
});

export const resultsCardMessage = style({
	margin: 0,
	color: vars.gmlw.color.primaryText,
	fontSize: '0.7rem',
});

export const fade = createVar({
	syntax: '<percentage>',
	inherits: false,
	initialValue: '0%',
});

const fadeEnd = keyframes({
	'0%, 85%': {
		vars: {
			[fade]: '10%',
		},
	},
	to: {
		vars: {
			[fade]: '0%',
		},
	},
});

export const resultsList = style({
	display: 'flex',
	justifyContent: 'space-around',
	padding: '28px 8px 12px 8px',

	gap: '22px 8px',
	flexWrap: 'wrap',
});

export const resultsHorizontalFlow = style({
	'@media': {
		'(max-width: 768px)': {
			position: 'relative',
			left: '-8px',
			overflowX: 'auto',
			flexWrap: 'nowrap',
			mask: `linear-gradient(to right, #000 calc(100% - ${fade}), transparent 100%)`,
			animation: `${fadeEnd} linear both`,
			animationTimeline: 'scroll(self inline)',
		},
	},
	scrollbarWidth: 'none',
	msOverflowStyle: 'none',
});
