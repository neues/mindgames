import { styleVariants } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const keyboardButtonVariants = styleVariants({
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
