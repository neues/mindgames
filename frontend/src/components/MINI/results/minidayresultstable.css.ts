import { style, globalStyle, styleVariants } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css.ts';

export const miniDayTableBase = style({
	display: 'table',
	width: '100%',
	backgroundColor: vars.mindgames.color.backdrop,
	borderRadius: '4px',
	borderCollapse: 'collapse',
	borderSpacing: '0px',
	tableLayout: 'fixed',
	whiteSpace: 'nowrap',
});

export const miniDayTable = styleVariants({
	today: [
		miniDayTableBase,
		{
			vars: {
				'--even-row-bg': vars.mini.color.primaryBackground,
			},
		},
	],
	yesterday: [
		miniDayTableBase,
		{
			vars: {
				'--even-row-bg': vars.mini.color.secondaryBackground,
			},
		},
	],
});

export const resultRow = style({
	selectors: {
		'&:nth-of-type(even)': {
			backgroundColor: 'var(--even-row-bg)',
		},
	},
});

globalStyle(`${miniDayTableBase} th`, {
	padding: '0 2px',
});

globalStyle(`${miniDayTableBase} td`, {
	maxWidth: '200px',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
});

globalStyle(`${miniDayTableBase} td:first-child`, {
	borderTopLeftRadius: '4px',
	borderBottomLeftRadius: '4px',
});

globalStyle(`${miniDayTableBase} td:last-child`, {
	borderBottomRightRadius: '4px',
	borderTopRightRadius: '4px',
});

export const winIndicatorColumn = style({
	width: '30px',
	fontSize: '1.15rem',
	lineHeight: '1rem',
});

globalStyle(`${miniDayTableBase} td, ${miniDayTableBase} th`, {
	border: 'none',
});
