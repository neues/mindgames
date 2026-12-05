import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const gameContainer = style({
	background: vars.mindgames.color.backdrop,
	width: 'calc(100% - 24px)',
	maxWidth: '960px',
	padding: '2px',
	margin: '4px auto 22px',
	borderRadius: '8px',
	boxShadow: vars.mindgames.shadow.boxShadowMedium,
});
