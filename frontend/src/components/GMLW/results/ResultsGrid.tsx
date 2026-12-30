import { useEffect, useRef } from 'react';
import { assignInlineVars } from '@vanilla-extract/dynamic';
import type { PlayerResult } from 'types/gmlwResults.types.ts';
import WinIndicators from 'components/shared/winIndicators/WinIndicators.tsx';
import {
	resultsGrid,
	lowest,
	resultsGridHeader,
	resultsGridName,
	resultsGridScore,
	resultsGridBoard,
	resultsRow,
	resultsBox,
	resultsBoxVariants,
	gmlwWinIndicators,
	resultCardShadow,
	ResultCard,
	lift,
	shadowY,
	shadowScale,
	shadowBlur,
	shadowOpacity,
	rotateX,
	rotateY,
	pointerX,
	pointerY,
	pointerFromCenter,
} from './resultsgrid.css.ts';
import OverflowMarquee from 'components/shared/overflowMarquee/OverflowMarquee.tsx';

interface ResultsGridProps {
	result: PlayerResult;
	isLowest: boolean;
	isWinning: boolean;
	wonLastWeek: boolean;
	isActive?: boolean;
}

interface AnimationState {
	lift: number;
	shadowY: number;
	shadowScale: number;
	shadowBlur: number;
	shadowOpacity: number;
	rotateX: number;
	rotateY: number;
	pointerX: number;
	pointerY: number;
	pointerFromCenter: number;
}

const STATES: Record<string, AnimationState> = {
	neutral: {
		lift: 0,
		shadowY: 4,
		shadowScale: 0.99,
		shadowBlur: 1,
		shadowOpacity: 0.32,
		rotateX: 0,
		rotateY: 0,
		pointerX: 100,
		pointerY: 100,
		pointerFromCenter: 0.25,
	},
	active: {
		lift: -6,
		shadowY: 5,
		shadowScale: 1.02,
		shadowBlur: 3,
		shadowOpacity: 0.15,
		rotateX: 0,
		rotateY: 0,
		pointerX: 100,
		pointerY: 100,
		pointerFromCenter: 0.25,
	},
	pop: {
		lift: -12,
		shadowY: 8,
		shadowScale: 1.05,
		shadowBlur: 3,
		shadowOpacity: 0.11,
		rotateX: 0,
		rotateY: 0,
		pointerX: 100,
		pointerY: 100,
		pointerFromCenter: 0.25,
	},
};

const ResultsGrid = ({
	result,
	isLowest,
	isWinning,
	wonLastWeek,
	isActive = false,
}: ResultsGridProps) => {
	const ResultCardRef = useRef<HTMLButtonElement>(null);

	const targets = useRef({ ...STATES.neutral });
	const current = useRef({ ...STATES.neutral });

	const rafId = useRef<number | null>(null);
	const wiggleRafId = useRef<number | null>(null);
	const isHoveredOrIntersecting = useRef(false);
	const isWiggling = useRef(false);
	const animateRef = useRef<() => void>(() => {
		/* empty */
	});
	const scrollTimeoutRef = useRef<number | null>(null);
	const prevScroll = useRef<{ x: number; y: number } | null>(null);
	const startAnimation = () => {
		rafId.current ??= requestAnimationFrame(() => {
			animateRef.current();
		});
	};

	const setHoverState = (active: boolean) => {
		isHoveredOrIntersecting.current = active;
		const state = active ? STATES.active : STATES.neutral;

		// Only update lift, shadow, pointer
		// Do NOT overwrite rotateX/rotateY so scroll/hover tilt isn't interrupted
		targets.current.lift = state.lift;
		targets.current.shadowY = state.shadowY;
		targets.current.shadowScale = state.shadowScale;
		targets.current.shadowBlur = state.shadowBlur;
		targets.current.shadowOpacity = state.shadowOpacity;
		targets.current.pointerX = state.pointerX;
		targets.current.pointerY = state.pointerY;
		targets.current.pointerFromCenter = state.pointerFromCenter;

		startAnimation();
	};

	// apply tilt and holo pointer effects
	const applyPointerEffects = (x: number, y: number) => {
		const centerX = x - 50;
		const centerY = y - 50;

		targets.current.rotateX = -(centerY / 2);
		targets.current.rotateY = centerX / 3;

		targets.current.pointerX = x;
		targets.current.pointerY = y;

		const xDist = Math.abs(x - 50) / 50;
		const yDist = Math.abs(y - 50) / 50;
		targets.current.pointerFromCenter = Math.sqrt(xDist * xDist + yDist * yDist) / 1.414;
	};

	useEffect(() => {
		const el = ResultCardRef.current;
		if (!el) return;

		// Initialize scroll baseline after mount (browser-only)
		prevScroll.current ??= {
			x: window.scrollX,
			y: window.scrollY,
		};

		const animate = () => {
			const lerpFactor = isWiggling.current ? 0.12 : 0.03;
			let needsUpdate = false;

			const smallThreshold = 0.002; // For opacity & scale
			const largeThreshold = 0.1; // For rotation

			const smallKeys = [
				'shadowScale',
				'shadowBlur',
				'shadowOpacity',
				'pointerFromCenter',
			] as const;

			const largeKeys = ['lift', 'shadowY', 'pointerX', 'pointerY'] as const;

			// smallThreshold
			for (const key of smallKeys) {
				const diff = targets.current[key] - current.current[key];
				if (Math.abs(diff) > smallThreshold) {
					current.current[key] += diff * lerpFactor;
					needsUpdate = true;
				} else if (current.current[key] !== targets.current[key]) {
					current.current[key] = targets.current[key];
					needsUpdate = true;
				}
			}

			// largeThreshold
			for (const key of largeKeys) {
				const diff = targets.current[key] - current.current[key];
				if (Math.abs(diff) > largeThreshold) {
					current.current[key] += diff * lerpFactor;
					needsUpdate = true;
				} else if (current.current[key] !== targets.current[key]) {
					current.current[key] = targets.current[key];
					needsUpdate = true;
				}
			}

			// rotation
			if (!isWiggling.current) {
				const rotKeys = ['rotateX', 'rotateY'] as const;
				for (const key of rotKeys) {
					const diff = targets.current[key] - current.current[key];
					if (Math.abs(diff) > largeThreshold) {
						current.current[key] += diff * lerpFactor;
						needsUpdate = true;
					} else if (current.current[key] !== targets.current[key]) {
						current.current[key] = targets.current[key];
						needsUpdate = true;
					}
				}
			}

			if (needsUpdate) {
				const varsToAssign = assignInlineVars({
					[lift]: `${current.current.lift}px`,
					[shadowY]: `${current.current.shadowY}px`,
					[shadowScale]: current.current.shadowScale.toFixed(3),
					[shadowBlur]: `${current.current.shadowBlur}px`,
					[shadowOpacity]: current.current.shadowOpacity.toFixed(3),
					[rotateX]: `${current.current.rotateX}deg`,
					[rotateY]: `${current.current.rotateY}deg`,
					[pointerX]: `${current.current.pointerX}%`,
					[pointerY]: `${current.current.pointerY}%`,
					[pointerFromCenter]: current.current.pointerFromCenter.toFixed(3),
				});

				for (const [key, value] of Object.entries(varsToAssign)) {
					el.style.setProperty(key, value);
				}

				rafId.current = requestAnimationFrame(() => animateRef.current());
			} else {
				rafId.current = null;
			}
		};

		animateRef.current = animate;
		startAnimation();

		let isScrollUpdating = false;

		const scrollableParent = el.closest('[data-scroll-container]');

		const handleScroll = () => {
			if (isScrollUpdating) return;
			isScrollUpdating = true;

			if (scrollTimeoutRef.current !== null) {
				clearTimeout(scrollTimeoutRef.current);
			}

			requestAnimationFrame(() => {
				const currentY = window.scrollY;
				const currentX = scrollableParent ? scrollableParent.scrollLeft : window.scrollX;

				const deltaY = currentY - prevScroll.current!.y;
				const deltaX = currentX - prevScroll.current!.x;

				const scrollMultiplier = 25;
				const amplifiedDeltaY = deltaY * scrollMultiplier;
				const amplifiedDeltaX = deltaX * scrollMultiplier;

				const clampedY = Math.max(0, Math.min(135, 50 + amplifiedDeltaY));
				const clampedX = Math.max(0, Math.min(135, 50 + amplifiedDeltaX));

				applyPointerEffects(clampedX, clampedY);

				targets.current.pointerX = 50;
				targets.current.pointerY = 50;
				targets.current.pointerFromCenter = 0;
				startAnimation();

				prevScroll.current!.y = currentY;
				prevScroll.current!.x = currentX;

				isScrollUpdating = false;

				scrollTimeoutRef.current = window.setTimeout(() => {
					Object.assign(targets.current, STATES.neutral);
					startAnimation();
					scrollTimeoutRef.current = null;
				}, 150);
			});
		};

		window.addEventListener('scroll', handleScroll, { passive: true });
		window.addEventListener('resize', handleScroll, { passive: true });

		if (scrollableParent) {
			scrollableParent.addEventListener('scroll', handleScroll, { passive: true });
		}

		return () => {
			if (rafId.current !== null) {
				cancelAnimationFrame(rafId.current);
				rafId.current = null;
			}
			if (wiggleRafId.current !== null) {
				cancelAnimationFrame(wiggleRafId.current);
				wiggleRafId.current = null;
			}
			if (scrollTimeoutRef.current !== null) {
				clearTimeout(scrollTimeoutRef.current);
				scrollTimeoutRef.current = null;
			}

			window.removeEventListener('scroll', handleScroll);
			window.removeEventListener('resize', handleScroll);
			if (scrollableParent) {
				scrollableParent.removeEventListener('scroll', handleScroll);
			}
		};
	}, []);

	useEffect(() => {
		if (isActive) {
			setHoverState(true);
		} else {
			setHoverState(false);
			// targets.current.rotateX = 0;
			// targets.current.rotateY = 0;
		}
	}, [isActive]);

	const handlePointerEnter = () => setHoverState(true);

	const handlePointerLeave = () => {
		setHoverState(false);
		targets.current.rotateX = 0;
		targets.current.rotateY = 0;
		targets.current.pointerX = STATES.neutral.pointerX;
		targets.current.pointerY = STATES.neutral.pointerY;
		targets.current.pointerFromCenter = STATES.neutral.pointerFromCenter;
		startAnimation();
	};

	const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
		if (e.pointerType !== 'mouse' || isWiggling.current) return;
		const rect = e.currentTarget.getBoundingClientRect();

		if (
			e.clientX < rect.left ||
			e.clientX > rect.right ||
			e.clientY < rect.top ||
			e.clientY > rect.bottom
		) {
			return;
		}

		const x = ((e.clientX - rect.left) / rect.width) * 100;
		const y = ((e.clientY - rect.top) / rect.height) * 100;

		applyPointerEffects(x, y);
		startAnimation();
	};

	const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
		if (wiggleRafId.current !== null) {
			cancelAnimationFrame(wiggleRafId.current);
		}

		const start = performance.now();
		const duration = 1000;
		isWiggling.current = true;

		// Calculate click coordinates relative to the card (0 to 100)
		const rect = e.currentTarget.getBoundingClientRect();
		const clickX = ((e.clientX - rect.left) / rect.width) * 100;
		const clickY = ((e.clientY - rect.top) / rect.height) * 100;

		const basePointerX = clickX;
		const basePointerY = clickY;

		// Calculate the base tilt towards the click (using same math as handlePointerMove)
		const centerX = clickX - 50;
		const centerY = clickY - 50;
		const baseTiltX = -(centerY / 2);
		const baseTiltY = centerX / 3;

		const wiggle = (now: number) => {
			const elapsed = now - start;
			const progress = Math.min(elapsed / duration, 1);

			const decay = 1 - progress;
			const frequency = 3;
			const rotAmplitude = 12 * decay;

			const wiggleRotY = Math.sin(progress * Math.PI * frequency) * rotAmplitude;
			const wiggleRotX = Math.cos(progress * Math.PI * frequency) * (rotAmplitude * 0.4);

			// Combine base tilt with wiggle so it oscillates around the clicked position
			const finalRotY = baseTiltY + wiggleRotY;
			const finalRotX = baseTiltX + wiggleRotX;

			const easeOut = 1 - Math.pow(1 - progress, 1.2);

			const initialNeutral = isHoveredOrIntersecting.current ? STATES.active : STATES.neutral;

			targets.current.lift = STATES.pop.lift + (initialNeutral.lift - STATES.pop.lift) * easeOut;
			targets.current.shadowY =
				STATES.pop.shadowY + (initialNeutral.shadowY - STATES.pop.shadowY) * easeOut;
			targets.current.shadowScale =
				STATES.pop.shadowScale + (initialNeutral.shadowScale - STATES.pop.shadowScale) * easeOut;
			targets.current.shadowBlur =
				STATES.pop.shadowBlur + (initialNeutral.shadowBlur - STATES.pop.shadowBlur) * easeOut;
			targets.current.shadowOpacity =
				STATES.pop.shadowOpacity +
				(initialNeutral.shadowOpacity - STATES.pop.shadowOpacity) * easeOut;

			current.current.rotateY = finalRotY;
			current.current.rotateX = finalRotX;
			targets.current.rotateY = finalRotY;
			targets.current.rotateX = finalRotX;

			// Holo glare centers on the click and moves with the wiggle
			targets.current.pointerX = basePointerX + wiggleRotY * 1.2;
			targets.current.pointerY = basePointerY - wiggleRotX * 1.2;

			const xDist = Math.abs(targets.current.pointerX - 50) / 50;
			const yDist = Math.abs(targets.current.pointerY - 50) / 50;
			targets.current.pointerFromCenter = Math.sqrt(xDist * xDist + yDist * yDist) / 1.414;

			if (progress < 1) {
				wiggleRafId.current = requestAnimationFrame(wiggle);
			} else {
				wiggleRafId.current = null;
				isWiggling.current = false;

				const finalNeutral = isHoveredOrIntersecting.current ? STATES.active : STATES.neutral;

				// back to neutral state
				Object.assign(targets.current, finalNeutral);
				startAnimation();
			}
		};
		wiggleRafId.current = requestAnimationFrame(wiggle);
		startAnimation();
	};

	return (
		<button
			className={ResultCard}
			ref={ResultCardRef}
			onPointerEnter={handlePointerEnter}
			onPointerLeave={handlePointerLeave}
			onPointerMove={handlePointerMove}
			onClick={handleClick}
			type='button'
			aria-label={`${result.display_name}'s result`}
			// Initialize with neutral state for first paint
			style={assignInlineVars({
				[lift]: `${STATES.neutral.lift}px`,
				[shadowY]: `${STATES.neutral.shadowY}px`,
				[shadowScale]: STATES.neutral.shadowScale.toFixed(3),
				[shadowBlur]: `${STATES.neutral.shadowBlur}px`,
				[shadowOpacity]: STATES.neutral.shadowOpacity.toFixed(3),
				[rotateX]: `${STATES.neutral.rotateX}deg`,
				[rotateY]: `${STATES.neutral.rotateY}deg`,
				[pointerX]: `${STATES.neutral.pointerX}%`,
				[pointerY]: `${STATES.neutral.pointerY}%`,
				[pointerFromCenter]: STATES.neutral.pointerFromCenter.toFixed(3),
			})}
		>
			<span className={resultCardShadow} />
			<div className={`${resultsGrid} ${isLowest ? lowest : ''}`.trim()}>
				<div className={gmlwWinIndicators}>
					<WinIndicators
						isLowest={isLowest}
						isWinning={isWinning}
						wonLastWeek={wonLastWeek}
						theme='GMLW'
					/>
				</div>

				<div className={resultsGridHeader}>
					<span className={resultsGridName}>
						<OverflowMarquee>{result.display_name}</OverflowMarquee>
					</span>
					<span className={resultsGridScore}>
						{result.game_status === 'won' ? `${result.attempts_used}/6` : 'X/6'}
					</span>
				</div>
				<table className={resultsGridBoard}>
					<tbody>
						{result.evaluations.map((row, rowIndex) => (
							<tr
								key={rowIndex}
								className={resultsRow}
							>
								{row.map((letterResult, colIndex) => (
									<td
										key={colIndex}
										className={`${resultsBox} ${resultsBoxVariants[letterResult]}`}
										aria-label={letterResult} // TODO label row concisely instead of every td
									/>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</button>
	);
};

export default ResultsGrid;
