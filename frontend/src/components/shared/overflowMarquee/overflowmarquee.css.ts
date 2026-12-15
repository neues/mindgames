import { style, keyframes, createVar } from '@vanilla-extract/css';

export const marqueeDistance = createVar();
export const marqueeDuration = createVar();
export const marqueeGap = createVar();

const scroll = keyframes({
	'0%, 20%': { transform: 'translateX(0)' },
	'100%': { transform: `translateX(${marqueeDistance})` },
});

export const marqueeContents = style({
	display: 'contents',
});

export const marqueeContainer = style({
	display: 'block',
	overflow: 'hidden',
	whiteSpace: 'nowrap',
	paddingLeft: '1px',
	maskImage:
		'linear-gradient(to right, transparent, black 3px, black calc(100% - 3px), transparent)',
	WebkitMaskImage:
		'linear-gradient(to right, transparent, black 3px, black calc(100% - 3px), transparent)',
});

export const marqueeTrack = style({
	display: 'inline-flex',
	gap: marqueeGap,
	whiteSpace: 'nowrap',
	animation: `${scroll} ${marqueeDuration} linear infinite`,
	willChange: 'transform',
	selectors: {
		'&:hover': { animationPlayState: 'paused' },
	},
	'@media': {
		'(prefers-reduced-motion: reduce)': { animation: 'none' },
	},
});
