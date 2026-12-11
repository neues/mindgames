import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css.ts';

export const leaderboardTableMessage = style({
	backgroundColor: vars.mindgames.notification.infoBackground,
	color: vars.mindgames.notification.infoText,
	fontSize: '0.7rem',
	borderRadius: '4px',
	display: 'block',
	maxWidth: '40px',
	margin: '0 auto',
});
