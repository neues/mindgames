import { leaderboardStatusMessage } from './leaderboardstatusmessage.css';

interface LeaderboardStatusMessageProps {
	text: string;
}

const LeaderboardStatusMessage = ({ text }: LeaderboardStatusMessageProps) => (
	<span className={leaderboardStatusMessage}>{text}</span>
);

export default LeaderboardStatusMessage;
