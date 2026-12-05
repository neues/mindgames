import { style } from '@vanilla-extract/css';

export const creditsBody = style({
	maxWidth: '48rem',
	marginInline: 'auto',
	textAlign: 'start',
});

export const list = style({
	listStyle: 'none',
	margin: 0,
	paddingInlineStart: 0,
	display: 'grid',
	gap: '0.4rem',
});

export const inlineCode = style({
	fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
	fontSize: '0.9em',
});

export const notice = style({
	whiteSpace: 'pre-wrap',
	overflowWrap: 'anywhere',
	fontSize: '0.85rem',
	textAlign: 'start',
});
