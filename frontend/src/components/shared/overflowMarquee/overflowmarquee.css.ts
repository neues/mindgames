import { style, keyframes, createVar } from '@vanilla-extract/css';

export const marqueeGap = createVar();

const marquee = `${keyframes({
	'0%, 20%': { transform: 'translateX(0)' },
	'100%': {
		transform: `translateX(calc(min(0, sign(100cqw - 100%)) * (100% + ${marqueeGap})))`,
	},
})} 12s linear infinite`;

export const marqueeContents = style({ display: 'contents' });

export const marqueeContainer = style({
	display: 'block',
	width: '100%',
	overflow: 'hidden',
	whiteSpace: 'nowrap',
	paddingLeft: '1px',
	maskImage:
		'linear-gradient(to right, transparent, black 1px, black calc(100% - 6px), transparent)',
	WebkitMaskImage:
		'linear-gradient(to right, transparent, black 1px, black calc(100% - 6px), transparent)',
	selectors: {
		'&::before': {
			content: 'attr(data-text)',
			display: 'block',
			height: 0,
			overflow: 'hidden',
			visibility: 'hidden',
			whiteSpace: 'nowrap',
		},
	},
});

export const marqueeTrack = style({
	containerType: 'inline-size',
	width: '100%',
	whiteSpace: 'nowrap',
	selectors: {
		'&::after': {
			content: 'attr(data-text)',
			display: 'inline-block',
			minWidth: '100cqw',
			marginLeft: marqueeGap,
			whiteSpace: 'nowrap',
			animation: marquee,
		},
		// '&:hover::after': { animationPlayState: 'paused' }, jank
	},
	'@media': {
		'(prefers-reduced-motion: reduce)': { selectors: { '&::after': { animation: 'none' } } },
	},
});

export const marqueeText = style({
	display: 'inline-block',
	minWidth: '100cqw',
	whiteSpace: 'nowrap',
	animation: marquee,
	selectors: { '&:hover': { animationPlayState: 'paused' } },
	'@media': { '(prefers-reduced-motion: reduce)': { animation: 'none' } },
});
