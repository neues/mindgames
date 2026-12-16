import { useEffect, useRef, useState, type ReactNode } from 'react';
import { assignInlineVars } from '@vanilla-extract/dynamic';
import {
	marqueeContents,
	marqueeContainer,
	marqueeTrack,
	marqueeText,
	marqueeGap,
} from './overflowmarquee.css';

interface OverflowMarqueeProps {
	children: ReactNode;
	className?: string;
	gap?: number;
}

/**
 * scrolls text that overflows its container, renders bare text when it fits
 *
 * Marquee effect is 100% CSS: container-query units (`100cqw`) gate and distance
 * the scroll, a `::before` sizer reserves width, and a `::after` duplicate creates the loop
 *
 * `useEffect` measures the text width against the parent's available width
 * (re-measuring via ResizeObserver) to decide when to apply the marquee
 * If text fits, children render as-is with no extra DOM. otherwise, marquee wrappers mount
 *
 * Props: `children` (text), `className`, `speed` (px/s), `gap` (px between end & beginning of text)
 * Respects `prefers-reduced-motion`.
 */
const OverflowMarquee = ({ children, className, gap = 12 }: OverflowMarqueeProps) => {
	const parentRef = useRef<HTMLElement | null>(null);
	const [over, setOver] = useState<boolean | null>(null);

	const captureParent = (node: HTMLElement | null) => {
		if (node?.parentElement) parentRef.current = node.parentElement;
	};

	useEffect(() => {
		const parent = parentRef.current;
		if (!parent || typeof children !== 'string') return;
		const ctx = document.createElement('canvas').getContext('2d');
		const measure = () => {
			if (!ctx) return;
			const cs = getComputedStyle(parent);
			ctx.font = cs.font;
			// measureText allows measurement without bounding dom node
			// will break if letter-spacing, text-transform, font-feature-settings introduced
			const width = ctx.measureText(children).width;
			const available =
				parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
			setOver((prev) => (prev === null ? width > available : width > available - (prev ? 1 : 0)));
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(parent);
		return () => observer.disconnect();
	}, [children]);

	if (over === null) {
		return (
			<span
				ref={captureParent}
				className={marqueeContents}
			>
				{children}
			</span>
		);
	}

	if (!over) return <>{children}</>;

	return (
		<div
			ref={captureParent}
			className={[marqueeContainer, className].filter(Boolean).join(' ')}
			data-text={children}
		>
			<div
				className={marqueeTrack}
				data-text={children}
				style={assignInlineVars({ [marqueeGap]: `${gap}px` })}
			>
				<span className={marqueeText}>{children}</span>
			</div>
		</div>
	);
};

export default OverflowMarquee;
