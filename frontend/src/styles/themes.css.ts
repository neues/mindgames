import { createGlobalTheme } from '@vanilla-extract/css';
import { vars } from './tokens.css.ts';

createGlobalTheme('[data-theme="light"]', vars, {
	mindgames: {
		color: {
			background: 'oklch(0.9702 0 0)',
			backdrop: 'oklch(0.9158 0 0)',
			surface: 'oklch(0.8699 0 0)',
			text: 'oklch(0 0 0 / 87%)',
			textDisabled: 'oklch(0 0 0 / 50%)',
			buttonText: 'oklch(0 0 0)',
			buttonBack: 'oklch(0.5063 0.1924 10.24)',
			button: 'oklch(0.6243 0.2158 6.15)',
		},
		shadow: {
			color: '0deg 0% 59%',
			boxShadowLow: `0.3px 0.5px 0.6px hsl(${vars.mindgames.shadow.color} / 0.4),
				0.4px 0.8px 1px -1.4px hsl(${vars.mindgames.shadow.color} / 0.37),
				1px 2.1px 2.5px -2.7px hsl(${vars.mindgames.shadow.color} / 0.35)`,
			boxShadowMedium: `0.3px 0.5px 0.6px hsl(${vars.mindgames.shadow.color} / 0.42),
				0.8px 1.6px 1.9px -0.9px hsl(${vars.mindgames.shadow.color} / 0.4),
				2.1px 4.1px 5px -1.8px hsl(${vars.mindgames.shadow.color} / 0.38),
				5.1px 10.3px 12.5px -2.7px hsl(${vars.mindgames.shadow.color} / 0.36)`,
			boxShadowHigh: `0.3px 0.5px 0.6px hsl(${vars.mindgames.shadow.color} / 0.39),
				1.4px 2.8px 3.4px -0.4px hsl(${vars.mindgames.shadow.color} / 0.38),
				2.6px 5.3px 6.4px -0.8px hsl(${vars.mindgames.shadow.color} / 0.37),
				4.4px 8.9px 10.8px -1.2px hsl(${vars.mindgames.shadow.color} / 0.36),
				7.3px 14.5px 17.7px -1.6px hsl(${vars.mindgames.shadow.color} / 0.35),
				11.5px 23px 28px -2px hsl(${vars.mindgames.shadow.color} / 0.34),
				17.7px 35.4px 43px -2.4px hsl(${vars.mindgames.shadow.color} / 0.33),
				26.3px 52.5px 63.9px -2.7px hsl(${vars.mindgames.shadow.color} / 0.33)`,
		},
		transition: {
			speed: '190ms',
			xOffset: '100%',
			yOffset: '4em',
		},
		notification: {
			infoBackground: 'oklch(1 0 0)',
			infoText: 'oklch(0 0 0)',
		},
	},
	gmlw: {
		color: {
			primary: 'oklch(0.6425 0.1695 149.68)',
			primaryBackdrop: 'oklch(0.8412 0.006 153.76)',
			primaryBackground: 'oklch(0.861 0.0136 152.57)',
			secondary: 'oklch(0.7326 0.1422 103.86)',
			primaryAccent: 'oklch(0.7261 0.0091 145.48)',
			primaryText: 'oklch(0.3302 0.0044 145.47)',
		},
	},
	mini: {
		color: {
			cell: 'oklch(1 0 0)',
			cellActiveWord: 'oklch(0.8319 0.0716 312.42)',
			cellActiveLetter: 'oklch(0.7077 0.108 311.58)',
			cellActiveWordVertical: 'oklch(0.8656 0.0401 240.06)',
			cellActiveLetterVertical: 'oklch(0.7729 0.059 223.4)',
			primaryBackground: 'oklch(0.8967 0.0282 311.3)',
			secondaryBackground: 'oklch(0.9036 0.0188 242.98)',
			gridBorder: 'oklch(0 0 0)',
			letter: 'oklch(0 0 0)',
			rankFile: 'oklch(0.4892 0.0385 313.24)',
		},
	},
});
