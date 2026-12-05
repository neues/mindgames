import { style, globalStyle } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css.ts';

export const leaderboardTable = style({
	lineHeight: '1.5',
	margin: '0 auto',
	padding: '4px',
	borderRadius: '4px',
	backgroundColor: vars.mindgames.color.backdrop,
	borderCollapse: 'separate',
	borderSpacing: '0px',
	tableLayout: 'fixed',
	maxWidth: '800px',
	width: '100%',
	whiteSpace: 'nowrap',
	fontSize: '0.85rem',
});

globalStyle(`${leaderboardTable} th`, {
	padding: '0 2px',
	fontSize: '0.6rem',
	background: vars.mindgames.color.backdrop,
});

globalStyle(`${leaderboardTable} td`, {
	maxWidth: '80px',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
});

globalStyle(`${leaderboardTable} td:first-child`, {
	borderTopLeftRadius: '4px',
	borderBottomLeftRadius: '4px',
});

globalStyle(`${leaderboardTable} td:last-child`, {
	borderBottomRightRadius: '4px',
	borderTopRightRadius: '4px',
});

globalStyle(`${leaderboardTable} tbody tr:nth-of-type(even)`, {
	backgroundColor: vars.gmlw.color.primaryBackground,
});

export const winningRow = style({
	// outline: `2px solid ${vars.gmlw.color.secondary}`,
	// outlineOffset: '-1px',
	// borderRadius: '4px',
	// backgroundColor: `color-mix(in srgb, ${vars.gmlw.color.secondary} 15%, transparent) !important`,
	fontWeight: 'bold',
});

export const wonLastWeekRow = style({
	// outline: `2px solid ${vars.gmlw.color.primaryText}`,
	// outlineOffset: '-1px',
	// borderRadius: '4px',
	// backgroundColor: `color-mix(in srgb, ${vars.gmlw.color.primaryText} 15%, transparent) !important`,
	// backgroundColor: `color-mix(in srgb, ${vars.gmlw.color.secondary} 15%, transparent) !important`,
	fontWeight: 'bold',
});

export const leaderboardTableMessage = style({
	backgroundColor: vars.mindgames.notification.infoBackground,
	color: vars.mindgames.notification.infoText,
	fontSize: '0.7rem',
	borderRadius: '4px',
	display: 'block',
	maxWidth: '40px',
	margin: '0 auto',
});

// globalStyle(
// 	`${winningRow} td:first-child span, ${wonLastWeekRow} td:first-child span`,
// 	{
// 		// backgroundColor: vars.mindgames.notification.infoBackground,
// 		// fontSize: '0.7rem',
// 		// borderRadius: '4px',
// 		marginRight: '2px',
// 		padding: '0 2px',
// 	}
// );

export const winIndicatorColumn = style({
	width: '20px',
	fontSize: '1.15rem',
	lineHeight: '1rem',
});
