import { style, styleVariants } from '@vanilla-extract/css';
import { vars } from 'styles/tokens.css';

export const winIndicators = style({
	fontSize: '0.9rem',
});

export type WinIndicatorVariant =
	| 'GMLWlowest'
	| 'GMLWwinning'
	| 'GMLWwonLastWeek'
	| 'MINIlowest'
	| 'MINIwinning'
	| 'MINIwonLastWeek';

export const winIndicatorVariants = styleVariants({
	GMLWlowest: { color: vars.gmlw.color.primary },
	GMLWwinning: { color: vars.gmlw.color.secondary },
	GMLWwonLastWeek: { color: vars.gmlw.color.primaryText },
	MINIlowest: { color: vars.mini.color.cellActiveLetter },
	MINIwinning: { color: vars.gmlw.color.secondary },
	MINIwonLastWeek: { color: vars.mini.color.cellActiveLetterVertical },
});
