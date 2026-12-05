import { style } from '@vanilla-extract/css';

export const gameLayout = style({
	height: '100dvh',
	width: '100%',
	display: 'flex',
	justifyContent: 'space-around',
	flexDirection: 'column',
});

export const mainLayout = style({
	height: '100dvh',
	display: 'flex',
	flexDirection: 'column',
	justifyContent: 'space-between',
});

// export const title = style({
// 	color: 'blue',
// });

export const content = style({
	flexGrow: '1',
});

export const titleCell = style({
	gridColumn: 2,
	justifySelf: 'center',
});

export const titleRow = style({
	display: 'grid',
	gridTemplateColumns: '1fr auto 1fr',
	alignItems: 'center',
	width: '100%',
});

export const titleRowTimer = style({
	gridColumn: 3,
	justifySelf: 'center',
});

export const titleHeader = style([
	titleCell,
	{
		margin: '0',
	},
]);
