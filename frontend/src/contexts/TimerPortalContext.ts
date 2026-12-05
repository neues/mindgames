import { createContext, useContext } from 'react';

const TimerPortalContext = createContext<HTMLElement | null>(null);

export const TimerPortalProvider = TimerPortalContext.Provider;

export const useTimerPortal = () => {
	return useContext(TimerPortalContext);
};
