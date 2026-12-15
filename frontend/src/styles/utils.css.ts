import { style } from '@vanilla-extract/css';
import { vars } from './tokens.css.ts';

export const boxShadowMedium = style({
	boxShadow: vars.mindgames.shadow.boxShadowMedium,
});

export const boxShadowLow = style({
	boxShadow: vars.mindgames.shadow.boxShadowLow,
});

export const surfaceBorder = style({
	border: `1px solid ${vars.mindgames.color.surface}`,
});
