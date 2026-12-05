import { createVar, style, globalStyle, styleVariants } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

const buttonBg = createVar();
const buttonText = createVar();
const buttonBorder = createVar();
const buttonFontSize = createVar();
const buttonPadding = createVar();

export const mgButton = style({
	borderRadius: '8px',
	position: 'relative',
	border: 'none',
	fontWeight: 500,
	background: 'transparent',
	padding: '0',
	outlineOffset: '4px',
	cursor: 'pointer',
	outline: 'none',
	WebkitTapHighlightColor: 'transparent',
	':focus': {
		outline: 'none',
	},
});

export const mgButtonVariants = styleVariants({
	default: {
		vars: {
			[buttonBg]: vars.mindgames.color.button,
			[buttonText]: vars.mindgames.color.buttonText,
			[buttonBorder]: vars.mindgames.color.buttonBack,
			[buttonFontSize]: '1em',
			[buttonPadding]: '8px',
		},
	},
	clue: {
		vars: {
			[buttonBg]: vars.mindgames.color.background,
			[buttonText]: vars.mindgames.color.text,
			[buttonBorder]: vars.mini.color.gridBorder,
			[buttonFontSize]: '0.8rem',
			[buttonPadding]: '2px 4px',
		},
	},
});

export const mgButtonFront = style({
	borderRadius: '8px',
	display: 'block',
	height: '100%',
	padding: buttonPadding,
	fontSize: buttonFontSize,
	border: `1px solid ${buttonBorder}`,
	background: buttonBg,
	color: buttonText,
	willChange: 'transform',
	transform: 'translateY(-3px)',
	transition: 'transform 50ms cubic-bezier(0.3, 0.7, 0.4, 1)',
	alignContent: 'center',
});

export const mgButtonShadow = style({
	borderRadius: '8px',
	position: 'absolute',
	top: 0,
	left: 0,
	width: '100%',
	height: '100%',
	background: `oklch(0 0 0 / 25%)`,
	willChange: 'transform',
	transform: 'translateY(3px)',
	transition: 'transform 50ms cubic-bezier(0.3, 0.7, 0.4, 1)',
});

export const mgButtonEdge = style({
	borderRadius: '8px',
	position: 'absolute',
	top: 0,
	left: 0,
	width: '100%',
	height: '100%',
	background: `linear-gradient(
      to left,
      color-mix(in srgb, ${buttonBorder} 80%, black) 0%,
      ${buttonBorder} 6%,
      ${buttonBorder} 94%,
      color-mix(in srgb, ${buttonBorder} 80%, black) 100%
    )`,
});

globalStyle(`${mgButton}:hover ${mgButtonFront}`, {
	'@media': {
		'(hover: none)': {
			transform: 'translateY(-3px)',
		},
	},
});

globalStyle(`${mgButton}:hover ${mgButtonShadow}`, {
	'@media': {
		'(hover: none)': {
			transform: 'translateY(3px)',
		},
	},
});

globalStyle(`${mgButton}:hover ${mgButtonFront}`, {
	transform: 'translateY(-5px)',
	transition: 'transform 250ms cubic-bezier(0.3, 0.7, 0.4, 1.5)',
});

globalStyle(`${mgButton}:active:active ${mgButtonFront}`, {
	transform: 'translateY(-2px)',
	transition: 'transform 34ms',
});

globalStyle(`${mgButton}:hover ${mgButtonShadow}`, {
	transform: 'translateY(4px)',
	transition: 'transform 250ms cubic-bezier(0.3, 0.7, 0.4, 1.5)',
});

globalStyle(`${mgButton}:active:active ${mgButtonShadow}`, {
	transform: 'translateY(1px)',
	transition: 'transform 34ms',
});
