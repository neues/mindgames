import { style } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const statsBar = style({
	fontSize: '0.7rem',
	color: vars.gmlw.color.primaryText,
	margin: '0 16px',
});

export const distributionBar = style({
	margin: '2rem auto',
	display: 'flex',
	flexDirection: 'column',
	gap: '0.7rem',
	width: '100%',
	maxWidth: '500px',
});

export const distributionRow = style({
	display: 'flex',
	alignItems: 'center',
	gap: '0.4rem',
	borderRadius: '4px',
	backgroundColor: vars.gmlw.color.primaryBackdrop,
});

export const distributionLabel = style({
	width: '0.7rem',
	textAlign: 'right',
	flexShrink: 0,
});

export const distributionFill = style({
	height: '1.2rem',
	backgroundColor: vars.gmlw.color.primary,
	minWidth: '2px',
	transition: 'width 0.3s ease',
	borderRadius: '4px',
	textAlign: 'right',
	lineHeight: '1.2rem',
});

export const distributionCount = style({
	flexShrink: 0,
	width: '0.7rem',
	margin: '0 0.2rem',
	color: vars.gmlw.color.primaryBackground,
});
