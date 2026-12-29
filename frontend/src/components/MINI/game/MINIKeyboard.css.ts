import { style } from '@vanilla-extract/css';

export const MINIKeyboard = style({
	'@media': {
		'(pointer: fine)': {
			display: 'none',
		},
	},
});
