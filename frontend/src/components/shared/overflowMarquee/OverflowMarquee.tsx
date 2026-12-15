import { useEffect, useRef, useState, type ReactNode } from 'react';
import { assignInlineVars } from '@vanilla-extract/dynamic';
import {
	marqueeContainer,
	marqueeContents,
	marqueeTrack,
	marqueeDistance,
	marqueeDuration,
	marqueeGap,
} from './overflowmarquee.css';

interface OverflowMarqueeProps {
	children: ReactNode;
	className?: string;
	speed?: number;
	gap?: number;
}

const OverflowMarquee = ({ children, className, speed = 20, gap = 24 }: OverflowMarqueeProps) => {
	const parentRef = useRef<HTMLElement | null>(null);
	const contentRef = useRef<HTMLSpanElement>(null);
	const [metrics, setMetrics] = useState<{ overflowing: boolean; distance: number } | null>(null);

	const measured = metrics !== null;
	const overflowing = metrics?.overflowing ?? false;
	const distance = metrics?.distance ?? 0;

	useEffect(() => {
		const parent = parentRef.current;
		if (!parent) return;
		const measure = () => {
			const textWidth = contentRef.current ? contentRef.current.scrollWidth : parent.scrollWidth;
			setMetrics({ overflowing: textWidth > parent.clientWidth, distance: textWidth + gap });
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(parent);
		return () => observer.disconnect();
	}, [children, gap, measured, overflowing]);

	const captureParent = (node: HTMLSpanElement | null) => {
		if (node?.parentElement) parentRef.current = node.parentElement;
	};

	if (!measured) {
		return (
			<span
				ref={captureParent}
				className={marqueeContents}
			>
				{children}
			</span>
		);
	}

	if (!overflowing) {
		return <>{children}</>;
	}

	return (
		<span
			ref={captureParent}
			className={[marqueeContainer, className].filter(Boolean).join(' ')}
		>
			<span
				className={marqueeTrack}
				style={assignInlineVars({
					[marqueeDistance]: `-${distance}px`,
					[marqueeDuration]: `${distance / speed / 0.8}s`,
					[marqueeGap]: `${gap}px`,
				})}
			>
				<span ref={contentRef}>{children}</span>
				<span aria-hidden='true'>{children}</span>
			</span>
		</span>
	);
};

export default OverflowMarquee;
