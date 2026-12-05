import {
	winIndicatorVariants,
	WinIndicatorVariant,
} from 'components/shared/winIndicators/winindicators.css';

interface WinIndicatorProps {
	variant: WinIndicatorVariant;
}

const WinIndicator = ({ variant }: WinIndicatorProps) => (
	<span className={winIndicatorVariants[variant]}>🜲</span>
);

export default WinIndicator;
