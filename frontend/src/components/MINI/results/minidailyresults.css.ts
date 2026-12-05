import { style, styleVariants } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const miniDaysResults = style({
	display: 'flex',
	justifyContent: 'space-around',
	marginBottom: '16px',
});

export const miniDay = style({
	flexGrow: '1',
	margin: '0 8px',
	backgroundColor: vars.mindgames.color.backdrop,
	borderRadius: '4px',
	width: '50%',
});

const dayTitleBase = style({
	padding: '4px 0',
	margin: 0,
	borderRadius: '4px 4px 0 0',
});

export const dayTitle = styleVariants({
	today: [
		dayTitleBase,
		{
			backgroundColor: vars.mini.color.primaryBackground,
		},
	],
	yesterday: [
		dayTitleBase,
		{
			backgroundColor: vars.mini.color.secondaryBackground,
		},
	],
});
