import { style, styleVariants, createVar, globalStyle } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

// animation variables
export const lift = createVar();
export const shadowY = createVar();
export const shadowScale = createVar();
export const shadowBlur = createVar();
export const shadowOpacity = createVar();
export const rotateX = createVar();
export const rotateY = createVar();
export const pointerX = createVar();
export const pointerY = createVar();
export const pointerFromCenter = createVar();

// theme variables
export const holoGradient = createVar();
export const holoBackgroundBlendMode = createVar();
export const holoMixBlendMode = createVar();
export const holoFilter = createVar();
export const glareGradient = createVar();
export const glareBlendMode = createVar();
export const glareFilter = createVar();

// dark themme
globalStyle(':root', {
	vars: {
		[holoGradient]: `repeating-linear-gradient( 
			-22deg,  
			oklch(0.6324 0.1612 315.69 / 18%) 5%,
			oklch(0.6298 0.1866 25.97 / 18%) 10%, 
			oklch(0.8144 0.154 101.48 / 18%) 15%,  
			oklch(0.76 0.1846 133.86 / 18%) 20%,  
			oklch(0.697469 0.091481 189.3599 / 18%) 25%,  
			oklch(0.731 0.1388 271.95 / 18%) 30%, 
			oklch(0.6411 0.1573 315.74 / 18%) 35%
		)`,
		[holoBackgroundBlendMode]: 'none',
		[holoMixBlendMode]: 'color-dodge',
		[glareBlendMode]: 'screen',
	},
});

// light
globalStyle('[data-theme="light"]', {
	vars: {
		[holoGradient]: `repeating-linear-gradient( 
			-22deg,  
			oklch(0.6324 0.1612 315.69 / 20%) 5%,
			oklch(0.6298 0.1866 25.97 / 20%) 10%, 
			oklch(0.8144 0.154 101.48 / 20%) 15%,  
			oklch(0.76 0.1846 133.86 / 20%) 20%,  
			oklch(0.697469 0.091481 189.3599 / 20%) 25%,  
			oklch(0.731 0.1388 271.95 / 20%) 30%, 
			oklch(0.6411 0.1573 315.74 / 20%) 35%
		)`,
		[holoMixBlendMode]: 'none',
		[holoBackgroundBlendMode]: 'screen',
		[glareBlendMode]: 'overlay',
	},
});

export const resultsGrid = style({
	position: 'relative',
	display: 'flex',
	flexDirection: 'column',
	outline: `1px solid ${vars.gmlw.color.primaryAccent}`,
	borderRadius: '4px',
	background: vars.gmlw.color.primaryBackdrop,
	zIndex: 0,
	height: '100%',
	willChange: 'transform',
	backfaceVisibility: 'hidden',
	transform: `translateY(${lift}) perspective(800px) rotateX(${rotateX}) rotateY(${rotateY})`,
	overflow: 'visible',
});
export const ResultCard = style({
	cursor: 'pointer',
	position: 'relative',
	display: 'block',
	padding: 0,
	border: 'none',
	background: 'transparent',
	font: 'inherit',
	textAlign: 'inherit',
	overflow: 'visible',
	outline: 'none',
	WebkitTapHighlightColor: 'transparent',
	selectors: {
		'&:focus, &:focus-visible': {
			outline: 'none',
		},
	},
});

export const lowestCard = style({
	outline: `3px solid ${vars.gmlw.color.primary}`,
});

export const resultCardShadow = style({
	position: 'absolute',
	inset: 0,
	borderRadius: '4px',
	background: `rgba(0, 0, 0, ${shadowOpacity})`,
	willChange: 'transform',
	filter: `blur(${shadowBlur})`,
	// zIndex: -1,
	pointerEvents: 'none',
	transform: `translateY(${shadowY}) scale(${shadowScale})`,
});

export const lowest = style({
	outline: `3px solid ${vars.gmlw.color.primary}`,
	'::before': {
		content: '""',
		position: 'absolute',
		inset: '-3px',
		borderRadius: '7px',
		zIndex: 1,
		backgroundImage: holoGradient,
		mixBlendMode: holoMixBlendMode,
		backgroundBlendMode: holoBackgroundBlendMode,
		backgroundSize: '300% 400%',
		backgroundPosition: `${pointerX} ${pointerY}`,
		filter: holoFilter,
		pointerEvents: 'none',
	},
	'::after': {
		content: '""',
		position: 'absolute',
		inset: '-3px',
		borderRadius: '7px',
		zIndex: 2,
		backgroundImage: glareGradient,
		backgroundPosition: `${pointerX} ${pointerY}`,
		backgroundSize: '300% 400%',
		mixBlendMode: glareBlendMode,
		filter: glareFilter,
		pointerEvents: 'none',
	},
});

// Scoped Dynamic Theme Variables
// Must be evaluated in ResultCard scope
// where pointerX, pointerY exist
globalStyle(`${ResultCard}`, {
	vars: {
		[holoFilter]: `brightness(calc((${pointerFromCenter} * 0.6) + 1.2)) contrast(0.5) saturate(0.35)`,
		[glareGradient]: `radial-gradient(farthest-corner circle at ${pointerX} ${pointerY}, hsla(0, 0%, 100%, 0.9) 6%, hsla(0, 0%, 100%, 0.4) 30%, hsla(180, 11%, 35%, 0.16) 50%)`,
		[glareFilter]: `brightness(calc(0.4 - (${pointerFromCenter} * 0.5))) contrast(1.5) saturate(1.4)`,
	},
});

globalStyle(`[data-theme="light"] ${ResultCard}`, {
	vars: {
		[holoFilter]: `brightness(calc((${pointerFromCenter} * 0.4) + 1.8)) contrast(0.6) saturate(calc(0.2 + (${pointerFromCenter} * 1.1)))`,
		[glareGradient]: `radial-gradient(farthest-corner circle at ${pointerX} ${pointerY}, hsla(0, 0%, 100%, 0.8) 6%, hsla(0, 0%, 100%, 0.4) 25%, hsla(200, 20%, 80%, 0.3) 60%)`,
		[glareFilter]: `brightness(calc(0.8 - (${pointerFromCenter} * 0.4))) contrast(1.1) saturate(1.1)`,
	},
});

export const resultsGridHeader = style({
	display: 'flex',
	justifyContent: 'space-between',
	alignItems: 'center',
	padding: '4px 2px',
	borderRadius: '4px',
});

export const resultsGridName = style({
	width: '100%',
	textAlign: 'left',
	maxWidth: '60px',
	fontSize: '0.7rem',
	overflow: 'hidden',
});

export const resultsGridScore = style({
	fontVariantNumeric: 'tabular-nums',
	fontSize: '0.75rem',
});

export const resultsGridBoard = style({
	display: 'flex',
	flexDirection: 'column',
	width: 'fit-content',
});

export const resultsRow = style({
	display: 'flex',
	margin: '1px',
});

export const resultsBox = style({
	width: '15px',
	height: '15px',
	boxSizing: 'border-box',
	marginRight: '1px',
	selectors: {
		'&:last-child': {
			marginRight: '0',
		},
	},
});

export const resultsBoxVariants = styleVariants({
	correct: { background: vars.gmlw.color.primary },
	present: { background: vars.gmlw.color.secondary },
	absent: { background: vars.mindgames.color.backdrop },
});

export const gmlwWinIndicators = style({
	position: 'absolute',
	top: '-20px',
});
