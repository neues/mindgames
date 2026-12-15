import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const miniDaysResults = style({
	display: 'flex',
	justifyContent: 'space-around',
	margin: '16px 0',
});

export const miniDay = style({
	flexGrow: '1',
	margin: '0 8px',
	backgroundColor: vars.mindgames.color.backdrop,
	borderRadius: '4px',
	width: '50%',
	// border: `1px solid ${vars.mindgames.color.surface}`,
});
