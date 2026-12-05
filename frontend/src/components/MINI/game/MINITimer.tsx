import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMini } from 'contexts/miniContext';
import { useTimerPortal } from 'contexts/TimerPortalContext';
import { formatTime } from 'utils/dateTimeUtils';

interface MINITimerProps {
	getElapsedSeconds: () => number;
}

const MINITimer = ({ getElapsedSeconds }: MINITimerProps) => {
	const { submitResult } = useMini();
	const portalNode = useTimerPortal();

	const [displaySeconds, setDisplaySeconds] = useState(getElapsedSeconds);

	useEffect(() => {
		if (submitResult?.all_correct) return;

		const interval = setInterval(() => {
			setDisplaySeconds(getElapsedSeconds());
		}, 1000);

		return () => clearInterval(interval);
	}, [submitResult?.all_correct, getElapsedSeconds]);

	// Wait for the layout to mount the node and update state
	if (!portalNode) return null;

	return createPortal(<span>{formatTime(displaySeconds)}</span>, portalNode);
};

export default MINITimer;
