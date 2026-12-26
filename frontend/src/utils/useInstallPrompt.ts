import { useEffect, useState, useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
	readonly prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
	readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Fixed for the lifetime of the page so store never emits
const subscribe = () => () => {
	/* noop */
};

const getMobileSnapshot = () =>
	(navigator as Navigator & { userAgentData?: { mobile: boolean } }).userAgentData?.mobile ??
	/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

const getStandaloneSnapshot = () =>
	window.matchMedia('(display-mode: standalone)').matches ||
	(window.navigator as Navigator & { standalone?: boolean }).standalone === true;

// False during SSR and hydration, client value applies after hydration
const getServerSnapshot = () => false;

export function useInstallPrompt() {
	const standalone = useSyncExternalStore(subscribe, getStandaloneSnapshot, getServerSnapshot);
	const mobile = useSyncExternalStore(subscribe, getMobileSnapshot, getServerSnapshot);
	const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

	useEffect(() => {
		const onBeforeInstallPrompt = (event: Event) => {
			event.preventDefault();
			setDeferred(event as BeforeInstallPromptEvent);
		};
		const onAppInstalled = () => setDeferred(null);

		window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
		window.addEventListener('appinstalled', onAppInstalled);
		return () => {
			window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
			window.removeEventListener('appinstalled', onAppInstalled);
		};
	}, []);

	const prompt = async () => {
		if (!deferred) return;
		await deferred.prompt();
		setDeferred(null);
	};

	return { canInstall: deferred !== null, standalone, mobile, prompt };
}
