import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const boardContainer = style({
	position: 'relative',
	width: '100%',
	maxWidth: '500px',
	margin: '0 auto',
});

export const boardSvg = style({
	margin: '0 auto',
	height: 'auto',
	display: 'block',
	outline: `2px solid ${vars.mini.color.gridBorder}`,
	'@media': {
		'(max-width: 768px)': {
			maxHeight: '430px',
		},
	},
});

export const cellRect = style({
	fill: vars.mini.color.cell,
	stroke: vars.mini.color.gridBorder,
	strokeWidth: 1,
	cursor: 'pointer',
	paintOrder: 'fill',
	transition: 'fill 0.25s',
});

export const cellRectGap = style({
	fill: 'black',
	stroke: vars.mini.color.gridBorder,
	strokeWidth: 1,
});

export const cellRectInActiveWord = style({
	fill: vars.mini.color.cellActiveWord,
});

export const cellRectInActiveWordVertical = style({
	fill: vars.mini.color.cellActiveWordVertical,
});

export const cellRectActive = style({
	fill: vars.mini.color.cellActiveLetter,
});

export const cellRectActiveVertical = style({
	fill: vars.mini.color.cellActiveLetterVertical,
});

export const cellRankFile = style({
	fill: vars.mini.color.rankFile,
	fontSize: '10px',
	pointerEvents: 'none',
	userSelect: 'none',
});

export const cellLetter = style({
	fill: vars.mini.color.letter,
	fontSize: '24px',
	textAnchor: 'middle',
	dominantBaseline: 'central',
	pointerEvents: 'none',
	userSelect: 'none',
});

export const hiddenInput = style({
	position: 'absolute',
	opacity: 0,
	height: 0,
	width: 0,
	border: 'none',
	padding: 0,
});
