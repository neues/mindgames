import { style, styleVariants, keyframes } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const wordBoardContainer = style({
	height: '50vh',
	marginTop: 'auto',
});

export const wordBoard = style({
	display: 'grid',
	gridTemplateRows: 'repeat(6, 1fr)',
	gap: '4px',
	height: 'inherit',
	aspectRatio: '5 / 6',
	margin: '0 auto',
});

export const guessRow = style({
	display: 'grid',
	gridGap: '4px',
	gridTemplateColumns: 'repeat(5, 1fr)',
});

const growFade = keyframes({
	'0%': { boxShadow: `0 0 0 0 ${vars.gmlw.color.primaryText}` },
	'100%': { boxShadow: `0 0 0 8px transparent` },
});

export const letterBox = style({
	display: 'inline-flex',
	WebkitTapHighlightColor: 'hsl(339.55 80.27% 56.27% / 0.25)',
	justifyContent: 'center',
	alignItems: 'center',
	lineHeight: 1,
	aspectRatio: '1 / 1',
	fontSize: '2rem',
	width: '100%',
	textTransform: 'uppercase',
	userSelect: 'none',
	boxSizing: 'border-box',
	border: `2px solid ${vars.gmlw.color.primaryAccent}`,
	background: vars.gmlw.color.primaryAccent,
	borderRadius: '0',
	padding: 0,
	margin: 0,
	font: 'inherit',
	color: 'inherit',
	cursor: 'pointer',
	WebkitAppearance: 'none',
	appearance: 'none',
	touchAction: 'manipulation',
});

export const letterBoxInputAnimation = style({
	animation: `${growFade} 200ms ease-out`,
});

export const letterBoxVariants = styleVariants({
	correct: {
		background: vars.gmlw.color.primary,
		borderColor: vars.gmlw.color.primary,
		color: vars.mindgames.color.text,
	},
	present: {
		background: vars.gmlw.color.secondary,
		borderColor: vars.gmlw.color.secondary,
		color: vars.mindgames.color.text,
	},
	absent: {
		background: vars.mindgames.color.backdrop,
		borderColor: vars.mindgames.color.backdrop,
		color: vars.mindgames.color.textDisabled,
	},
});

const EASING = 'cubic-bezier(0.4, 0, 0.6, 1)';

export const letterBoxFlipVariants = styleVariants({
	correct: {
		animation: `${keyframes({
			'0%': {
				transform: 'scaleY(1)',
				background: vars.gmlw.color.primaryAccent,
				borderColor: vars.gmlw.color.primaryAccent,
			},
			'49%': {
				transform: 'scaleY(0)',
				background: vars.gmlw.color.primaryAccent,
				borderColor: vars.gmlw.color.primaryAccent,
			},
			'50%': {
				transform: 'scaleY(0)',
				background: vars.gmlw.color.primary,
				borderColor: vars.gmlw.color.primary,
				color: vars.mindgames.color.text,
			},
			'100%': {
				transform: 'scaleY(1)',
				background: vars.gmlw.color.primary,
				borderColor: vars.gmlw.color.primary,
				color: vars.mindgames.color.text,
			},
		})} 550ms ${EASING} forwards`,
	},
	present: {
		animation: `${keyframes({
			'0%': {
				transform: 'scaleY(1)',
				background: vars.gmlw.color.primaryAccent,
				borderColor: vars.gmlw.color.primaryAccent,
			},
			'49%': {
				transform: 'scaleY(0)',
				background: vars.gmlw.color.primaryAccent,
				borderColor: vars.gmlw.color.primaryAccent,
			},
			'50%': {
				transform: 'scaleY(0)',
				background: vars.gmlw.color.secondary,
				borderColor: vars.gmlw.color.secondary,
				color: vars.mindgames.color.text,
			},
			'100%': {
				transform: 'scaleY(1)',
				background: vars.gmlw.color.secondary,
				borderColor: vars.gmlw.color.secondary,
				color: vars.mindgames.color.text,
			},
		})} 550ms ${EASING} forwards`,
	},
	absent: {
		animation: `${keyframes({
			'0%': {
				transform: 'scaleY(1)',
				background: vars.gmlw.color.primaryAccent,
				borderColor: vars.gmlw.color.primaryAccent,
			},
			'49%': {
				transform: 'scaleY(0)',
				background: vars.gmlw.color.primaryAccent,
				borderColor: vars.gmlw.color.primaryAccent,
			},
			'50%': {
				transform: 'scaleY(0)',
				background: vars.mindgames.color.backdrop,
				borderColor: vars.mindgames.color.backdrop,
				color: vars.mindgames.color.textDisabled,
			},
			'100%': {
				transform: 'scaleY(1)',
				background: vars.mindgames.color.backdrop,
				borderColor: vars.mindgames.color.backdrop,
				color: vars.mindgames.color.textDisabled,
			},
		})} 550ms ${EASING} forwards`,
	},
});

export const letterBoxActive = style({
	backgroundColor: vars.mindgames.notification.infoBackground,
	color: vars.mindgames.notification.infoText,
	border: `1px solid ${vars.mindgames.color.text}`,
});
