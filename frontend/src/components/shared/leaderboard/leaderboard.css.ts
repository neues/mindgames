import { style, styleVariants, createVar } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css.ts';

const evenRowBg = createVar();

export const leaderboardContainer = style({
	margin: '32px 8px',
	boxShadow: vars.mindgames.shadow.boxShadowMedium,
	borderRadius: '8px',
});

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

export const leaderboardHeaderCell = style({
	padding: '0 2px',
	fontSize: '0.6rem',
	background: vars.mindgames.color.backdrop,
});

export const leaderboardCell = style({
	maxWidth: '80px',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
	selectors: {
		'&:first-child': {
			borderTopLeftRadius: '4px',
			borderBottomLeftRadius: '4px',
		},
		'&:last-child': {
			borderBottomRightRadius: '4px',
			borderTopRightRadius: '4px',
		},
	},
});

export const leaderboardTable = styleVariants({
	miniCurrentWeek: [
		leaderboardTableBase,
		{ vars: { [evenRowBg]: vars.mini.color.primaryBackground } },
	],
	miniPreviousWeek: [
		leaderboardTableBase,
		{ vars: { [evenRowBg]: vars.mini.color.secondaryBackground } },
	],
	gmlwCurrentWeek: [
		leaderboardTableBase,
		{ vars: { [evenRowBg]: vars.gmlw.color.primaryBackground } },
	],
	gmlwPreviousWeek: [
		leaderboardTableBase,
		{ vars: { [evenRowBg]: vars.gmlw.color.primaryBackground } },
	],
});

const leaderboardTitleBase = style({
	padding: '4px 0',
	margin: 0,
	borderRadius: '4px 4px 0 0',
});

export const leaderboardTitle = styleVariants({
	miniPrimary: [leaderboardTitleBase, { backgroundColor: vars.mini.color.primaryBackground }],
	miniSecondary: [leaderboardTitleBase, { backgroundColor: vars.mini.color.secondaryBackground }],
	gmlwPrimary: [leaderboardTitleBase, { backgroundColor: vars.gmlw.color.primaryBackdrop }],
	gmlwSecondary: [leaderboardTitleBase, { backgroundColor: vars.gmlw.color.primaryBackground }],
});

export type LeaderboardTitleVariant = keyof typeof leaderboardTitle;

export type LeaderboardVariant = keyof typeof leaderboardTable;

export const titleVariantByLeaderboardVariant: Record<LeaderboardVariant, LeaderboardTitleVariant> =
	{
		miniCurrentWeek: 'miniPrimary',
		miniPreviousWeek: 'miniSecondary',
		gmlwCurrentWeek: 'gmlwPrimary',
		gmlwPreviousWeek: 'gmlwSecondary',
	};

export const leaderboardRow = style({
	selectors: {
		'&:nth-of-type(even)': {
			backgroundColor: evenRowBg,
		},
	},
});

export const winningRow = style({
	fontWeight: 'bold',
});

export const wonLastWeekRow = style({
	fontWeight: 'bold',
});

export const winIndicatorColumn = style({
	width: '20px',
	fontSize: '1.15rem',
	lineHeight: '1rem',
});
