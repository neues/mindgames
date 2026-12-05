import { globalStyle, keyframes } from '@vanilla-extract/css';
import { vars } from './tokens.css.ts';

globalStyle('html', {
	boxSizing: 'border-box',
});

globalStyle('*, *::before, *::after', {
	boxSizing: 'inherit',
});

globalStyle(':root', {
	fontFamily: 'Inter, system-ui, Avenir, Helvetica, Arial, sans-serif',
	lineHeight: 1.25,
	fontWeight: 400,
	colorScheme: 'dark',
	color: vars.mindgames.color.text,
	backgroundColor: vars.mindgames.color.background,
	fontSynthesis: 'none',
	textRendering: 'optimizeLegibility',
	WebkitFontSmoothing: 'antialiased',
	MozOsxFontSmoothing: 'grayscale',
});

globalStyle('#root', {
	display: 'flex',
	justifyContent: 'center',
	textAlign: 'center',
	margin: 0,
	minWidth: '320px',
});

globalStyle('main', {
	width: '100%',
});

globalStyle('a', {
	fontWeight: 500,
	textDecoration: 'inherit',
});

globalStyle('h1', {
	fontSize: '3.2em',
	lineHeight: 1.1,
});

globalStyle('button', {
	borderRadius: '8px',
	WebkitTapHighlightColor: 'transparent',

	fontFamily: 'inherit',
	fontSize: 'inherit',
	fontWeight: 'inherit',
	fontStyle: 'inherit',
	lineHeight: 'inherit',
	letterSpacing: 'inherit',
	textAlign: 'center',
	textTransform: 'none',
	textIndent: 0,
	textShadow: 'none',
	textDecoration: 'none',
	color: 'inherit',
	cursor: 'pointer',
	margin: 0,
	padding: 0,
	border: 'none',
	background: 'none',
	appearance: 'none',
	WebkitAppearance: 'none',
});

globalStyle('button:focus, button:focus-visible', {
	outline: '4px auto -webkit-focus-ring-color',
});

const slideOutLeft = keyframes({
	from: { transform: 'translateX(0)', opacity: 1 },
	to: {
		transform: `translateX(calc(0px - ${vars.mindgames.transition.xOffset}))`,
		opacity: 0,
	},
});

const slideInLeft = keyframes({
	from: {
		transform: `translateX(${vars.mindgames.transition.xOffset})`,
		opacity: 0,
	},
	to: { transform: 'translateX(0)', opacity: 1 },
});

const slideOutRight = keyframes({
	from: { transform: 'translateX(0)', opacity: 1 },
	to: {
		transform: `translateX(${vars.mindgames.transition.xOffset})`,
		opacity: 0,
	},
});

const slideInRight = keyframes({
	from: {
		transform: `translateX(calc(0px - ${vars.mindgames.transition.xOffset}))`,
		opacity: 0,
	},
	to: { transform: 'translateX(0)', opacity: 1 },
});

const slideOutUp = keyframes({
	from: { transform: 'translateY(0) scaleY(1)' },
	to: {
		transform: `translateY(calc(0px - ${vars.mindgames.transition.yOffset})) scaleY(0.2)`,
	},
});

const slideInDown = keyframes({
	from: {
		transform: `translateY(calc(0px - ${vars.mindgames.transition.yOffset})) scaleY(0.2)`,
	},
	to: { transform: 'translateY(0) scaleY(1)' },
});

globalStyle('html:active-view-transition-type(slide-left)::view-transition-old(main-content)', {
	animation: `${vars.mindgames.transition.speed} linear ${slideOutLeft} both`,
});

globalStyle('html:active-view-transition-type(slide-left)::view-transition-new(main-content)', {
	animation: `${vars.mindgames.transition.speed} linear ${slideInLeft} both`,
});

globalStyle('html:active-view-transition-type(slide-right)::view-transition-old(main-content)', {
	animation: `${vars.mindgames.transition.speed} linear ${slideOutRight} both`,
});

globalStyle('html:active-view-transition-type(slide-right)::view-transition-new(main-content)', {
	animation: `${vars.mindgames.transition.speed} linear ${slideInRight} both`,
});

globalStyle('html:active-view-transition-type(slide-out-up)::view-transition-old(title-content)', {
	animation: `${vars.mindgames.transition.speed} linear ${slideOutUp} both`,
});

globalStyle('html:active-view-transition-type(slide-in-down)::view-transition-new(title-content)', {
	animation: `${vars.mindgames.transition.speed} linear calc(${vars.mindgames.transition.speed} / 2) ${slideInDown} both`,
});
