import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const headerNav = style({
	top: '6px',
	position: 'absolute',
	width: '100%',
	zIndex: 25,
});

export const headerNavInner = style({
	display: 'flex',
	flex: 1,
	justifyContent: 'space-between',
	padding: '0 6px',
});

export const side = style({
	display: 'flex',
	flexDirection: 'column',
	gap: '6px',
});

export const navButton = style({
	fontSize: '1em',
	boxSizing: 'content-box',
	width: '26px',
	aspectRatio: '1',
	borderRadius: '50%',
	display: 'flex',
	justifyContent: 'center',
	alignItems: 'center',
	textAlign: 'center',
	color: vars.mindgames.color.text,
	backgroundColor: vars.mindgames.color.backdrop,
	border: `2px solid ${vars.mindgames.color.surface}`,
	margin: '0',
	padding: '0',
	lineHeight: '20px',
	WebkitTapHighlightColor: 'transparent',
	':focus': {
		outline: 'none',
	},
});

export const navRight = style({});
export const navLeft = style({});
