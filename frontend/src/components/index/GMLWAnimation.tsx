import { useEffect, useRef } from 'react';
import { vars } from 'styles/tokens.css';

interface Props {
	boxSize?: number;
	gap?: number;
	className?: string;
}

const outerStyle = (size: number): React.CSSProperties => ({
	width: `${size}px`,
	height: `${size}px`,
	transformOrigin: 'center center',
	flexShrink: 0,
});

const innerStyle = (size: number): React.CSSProperties => ({
	width: `${size}px`,
	height: `${size}px`,
	background: vars.gmlw.color.primaryAccent,
	transformOrigin: 'center center',
	display: 'block',
});

export default function GMLWAnimation({ boxSize = 32, gap = 4, className }: Props) {
	const outerRefs = useRef<HTMLDivElement[]>([]);
	const innerRefs = useRef<HTMLDivElement[]>([]);

	useEffect(() => {
		const outers = outerRefs.current;
		const inners = innerRefs.current;

		const STAGGER = 300;
		const SPIN = 550;
		const FLIP = 550;
		const CYCLE = 8000;
		const EASE_SPRING = 'cubic-bezier(0.22, 1.8, 0.36, 1)';
		const EASE_SMOOTH = 'cubic-bezier(0.4, 0, 0.6, 1)';

		function hardReset(o: HTMLDivElement, b: HTMLDivElement) {
			o.getAnimations().forEach((a) => a.cancel());
			b.getAnimations().forEach((a) => a.cancel());
			o.style.cssText = '';
			b.style.cssText = `width:${boxSize}px;height:${boxSize}px;background:${vars.gmlw.color.primaryAccent};transform-origin:center center;display:block`;
		}

		function goGreen() {
			inners.forEach((b, i) => {
				const o = outers[i];
				setTimeout(() => {
					hardReset(o, b);

					b.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(90deg)' }], {
						duration: SPIN,
						easing: EASE_SPRING,
						fill: 'forwards',
					});

					b.animate(
						[
							{ background: vars.gmlw.color.primaryAccent },
							{ background: vars.gmlw.color.primary },
						],
						{ duration: SPIN * 0.6, delay: SPIN * 0.4, fill: 'forwards' }
					);
				}, i * STAGGER);
			});
		}

		function goGrey() {
			inners.forEach((b, i) => {
				const o = outers[i];
				setTimeout(() => {
					void (async () => {
						try {
							o.getAnimations().forEach((a) => a.cancel());
							await o.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], {
								duration: FLIP,
								easing: EASE_SMOOTH,
								fill: 'forwards',
							}).finished;

							o.getAnimations().forEach((a) => a.cancel());
							b.getAnimations().forEach((a) => a.cancel());
							b.style.background = vars.gmlw.color.primaryAccent;
							b.style.transform = '';
							o.style.transform = 'scaleY(0)';

							await new Promise<void>((res) =>
								requestAnimationFrame(() => requestAnimationFrame(() => res()))
							);

							await o.animate(
								[
									{ transform: 'scaleY(0)' },
									{ transform: 'scaleY(1.08)' },
									{ transform: 'scaleY(1)' },
								],
								{ duration: FLIP, easing: EASE_SMOOTH }
							).finished;

							o.style.transform = '';
						} catch {
							// cancelled — safe to ignore
						}
					})();
				}, i * STAGGER);
			});
		}

		function cycle() {
			goGreen();
			setTimeout(goGrey, CYCLE * 0.72);
		}

		cycle();
		const interval = setInterval(cycle, CYCLE);
		return () => {
			clearInterval(interval);
			inners.forEach((b, i) => hardReset(outers[i], b));
		};
	}, [boxSize, gap]);

	return (
		<div
			className={className}
			style={{
				display: 'flex',
				gap: `${gap}px`,
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			{[0, 1, 2, 3, 4].map((i) => (
				<div
					key={i}
					ref={(el) => {
						if (el) outerRefs.current[i] = el;
					}}
					style={outerStyle(boxSize)}
				>
					<div
						ref={(el) => {
							if (el) innerRefs.current[i] = el;
						}}
						style={innerStyle(boxSize)}
					/>
				</div>
			))}
		</div>
	);
}
