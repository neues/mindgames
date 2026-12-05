import { style } from '@vanilla-extract/css';
import { MOBILE_BREAKPOINT } from 'styles/breakpoints';

export const titleImage = style({
	height: '80px',
	'@media': {
		[`screen and (max-width: ${MOBILE_BREAKPOINT})`]: {
			height: '48px',
		},
	},
});
