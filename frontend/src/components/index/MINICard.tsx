import { LinkedButton } from '../shared/RouterButton';
import {
	gameCard,
	gameCardButton,
	gameButtonInner,
	gameButtonLeft,
	gameButtonTitleNoMargin,
	gameButtonStack,
	titleImage,
} from './gamecard.css';

const MINICard = () => {
	return (
		<div className={gameCard}>
			<div className={gameButtonInner}>
				<div className={gameButtonLeft}>
					<img
						src='/mini.svg'
						alt='Mini Crossword'
						className={titleImage}
					/>
					<h3 className={gameButtonTitleNoMargin}>Mini Crossword</h3>
				</div>
				<div className={gameButtonStack}>
					<LinkedButton
						to='/mini'
						viewTransition={{ types: ['slide-left', 'slide-out-up', 'slide-in-down'] }}
						className={gameCardButton}
					>
						<div>{'Play ➤'}</div>
					</LinkedButton>
					<LinkedButton
						to='/mini/results'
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

export default MINICard;
