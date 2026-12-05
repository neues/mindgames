import { LinkedButton } from '../shared/RouterButton';
import {
	gameCard,
	gameCardButton,
	gameButtonInner,
	gameButtonLeft,
	gmlwAnimation,
	gameButtonTitle,
	gameButtonStack,
} from './gamecard.css';
import GMLWAnimation from './GMLWAnimation';

const GMLWCard = () => {
	return (
		<div className={gameCard}>
			<div className={gameButtonInner}>
				<div className={gameButtonLeft}>
					<h3 className={gameButtonTitle}>Guess My Little Word</h3>
					<GMLWAnimation
						boxSize={28}
						gap={6}
						className={gmlwAnimation}
					/>
				</div>
				<div className={gameButtonStack}>
					<LinkedButton
						to='/gmlw'
						viewTransition={{ types: ['slide-left', 'slide-out-up', 'slide-in-down'] }}
						className={gameCardButton}
					>
						<div>{'Play ➤'}</div>
					</LinkedButton>
					<LinkedButton
						to='/gmlw/results'
						viewTransition={{ types: ['slide-left', 'slide-out-up', 'slide-in-down'] }}
						className={gameCardButton}
					>
						<div>{'View Results ➤'}</div>
					</LinkedButton>
				</div>
			</div>
		</div>
	);
};

export default GMLWCard;
