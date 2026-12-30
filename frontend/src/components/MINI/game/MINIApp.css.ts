import { style } from '@vanilla-extract/css';

export const miniCrosswordContainer = style({
	height: '100%',
	display: 'flex',
	alignItems: 'center',
	flexDirection: 'column',
	justifyContent: 'space-between',
	maxWidth: '1280px',
	margin: '0 auto',
	textAlign: 'center',
});

export const boardAndHints = style({
	width: '100%',
	height: '100%',
	display: 'flex',
	flexDirection: 'column',
	'@media': {
		'(max-width: 768px)': {
			maxHeight: '450px',
		},
	},
});
