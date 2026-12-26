import Button from 'components/shared/Button/Button';
import { useInstallPrompt } from 'utils/useInstallPrompt';

const InstallButton = () => {
	const { canInstall, standalone, mobile, prompt } = useInstallPrompt();

	if (!canInstall || standalone || !mobile) {
		return null;
	}

	return <Button onClick={() => void prompt()}>Add to Home Screen</Button>;
};

export default InstallButton;
