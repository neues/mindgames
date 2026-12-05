import { style, styleVariants, globalStyle, createVar } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css.ts';

const evenRowBg = createVar();

export const leaderboardTableBase = style({
	lineHeight: '1.5',
	margin: '0 auto',
	padding: '4px',
	borderRadius: '4px',
	backgroundColor: vars.mindgames.color.backdrop,
	borderCollapse: 'collapse',
	borderSpacing: '0px',
	tableLayout: 'fixed',
	maxWidth: '1280px',
	width: '100%',
	whiteSpace: 'nowrap',
	fontSize: '0.85rem',
});

export const leaderboardTable = styleVariants({
	currentWeek: [
		leaderboardTableBase,
		{
			vars: {
				[evenRowBg]: vars.mini.color.primaryBackground,
			},
		},
	],
	previousWeek: [
		leaderboardTableBase,
		{
			vars: {
				[evenRowBg]: vars.mini.color.secondaryBackground,
			},
		},
	],
});

export const leaderboardRow = style({
	selectors: {
		'&:nth-of-type(even)': {
			backgroundColor: evenRowBg,
		},
	},
});

globalStyle(`${leaderboardTableBase} th`, {
	padding: '0 2px',
	fontSize: '0.6rem',
	background: vars.mindgames.color.backdrop,
});

globalStyle(`${leaderboardTableBase} td`, {
	maxWidth: '80px',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
});

globalStyle(`${leaderboardTableBase} td:first-child`, {
	borderTopLeftRadius: '4px',
	borderBottomLeftRadius: '4px',
});

globalStyle(`${leaderboardTableBase} td:last-child`, {
	borderBottomRightRadius: '4px',
	borderTopRightRadius: '4px',
});

export const winningRow = style({
	fontWeight: 'bold',
});

export const winIndicatorColumn = style({
	width: '20px',
	fontSize: '1.15rem',
	lineHeight: '1rem',
});
