import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const miniDaysResults = style({
	display: 'flex',
	justifyContent: 'space-around',
	margin: '0 auto',
	gap: '8px',
	maxWidth: '720px',
});

export const miniDay = style({
	flexGrow: '1',
	backgroundColor: vars.mindgames.color.backdrop,
	borderRadius: '4px',
	width: '50%',
});
