import { PropsWithChildren } from 'react';
import { gameContainer } from './gamecontainer.css';

const GameContainer = ({ children }: PropsWithChildren) => {
	return <div className={gameContainer}>{children}</div>;
};

export default GameContainer;
