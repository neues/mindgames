import { style, styleVariants, createVar } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css.ts';

const evenRowBg = createVar();

export const leaderboardContainer = style({
	boxShadow: vars.mindgames.shadow.boxShadowMedium,
	borderRadius: '8px',
	margin: '32px auto',
	width: 'calc(100% - 16px)',
	maxWidth: '720px',
	// border: `1px solid ${vars.mindgames.color.surface}`,
});

export const leaderboardScroll = style({
	overflowX: 'auto',
	scrollbarColor: `${vars.mindgames.color.surface} ${vars.mindgames.color.backdrop}`,
	scrollbarWidth: 'none',
	borderRadius: '0 0 8px 8px',
});

export const leaderboardTableBase = style({
	lineHeight: '1.5',
	margin: '0 auto',
	borderRadius: '4px',
	backgroundColor: vars.mindgames.color.backdrop,
	borderCollapse: 'separate',
	borderSpacing: '0px',
	tableLayout: 'fixed',
	width: '100%',
	minWidth: 'max-content',
	maxWidth: '720px',
	whiteSpace: 'nowrap',
	fontSize: '0.85rem',
});

export const leaderboardHeaderCell = style({
	padding: '0 2px',
	fontSize: '0.6rem',
	background: vars.mindgames.color.backdrop,
});

export const leaderboardCell = style({
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
});

export const dayColumn = style({
	width: '36px',
	minWidth: '36px',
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

export const leaderboardScrollable = style({
	minWidth: '425px',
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

const frozenCellBase = style({
	position: 'sticky',
	zIndex: 2,
	backgroundColor: vars.mindgames.color.backdrop,
	selectors: {
		'tr:nth-of-type(even) &': {
			backgroundColor: evenRowBg,
		},
	},
});

export const frozenIndicator = style([
	frozenCellBase,
	{ left: 0, width: '16px', minWidth: '16px', maxWidth: '16px' },
]);
export const frozenName = style([
	frozenCellBase,
	{ left: '16px', width: '70px', minWidth: '70px', maxWidth: '130px' },
]);
export const frozenAvg = style([frozenCellBase, { left: '86px', width: '32px', minWidth: '32px' }]);
export const frozenTotal = style([
	frozenCellBase,
	{ left: '118px', width: '30px', minWidth: '30px' },
]);

export const frozenColGroupEdge = style({
	borderRight: `1px solid ${vars.gmlw.color.primaryAccent}`,
	boxShadow: vars.mindgames.shadow.boxShadowMedium,
});

export const leaderboardCompact = style({
	width: 'max-content',
});

export const leaderboardContainerCompact = style({
	width: 'max-content',
});
