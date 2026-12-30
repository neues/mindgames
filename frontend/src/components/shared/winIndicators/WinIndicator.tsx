import {
	winIndicatorVariants,
	WinIndicatorVariant,
	winIndicator,
} from 'components/shared/winIndicators/winindicators.css';

interface WinIndicatorProps {
	variant: WinIndicatorVariant;
}

const WinIndicator = ({ variant }: WinIndicatorProps) => (
	<div className={`${winIndicator} ${winIndicatorVariants[variant]}`}>🜲</div>
);

export default WinIndicator;
