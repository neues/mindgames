import { style } from '@vanilla-extract/css';

export const MINIKeyboard = style({
	'@media': {
		'(min-width: 768px)': {
			display: 'none',
		},
	},
});
