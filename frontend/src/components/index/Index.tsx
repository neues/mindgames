import { useState } from 'react';
import GMLWResultsCard from 'components/index/GMLWResultsCard';
import MINICard from 'components/index/MINICard';
import MiniResultsCard from 'components/index/MINIResultsCard';
import GMLWCard from 'components/index/GMLWCard';
import SocialLinkModal from './SocialLinkModal';
import Button from 'components/shared/Button/Button';
import GameContainer from './GameContainer';
import InstallButton from './InstallButton';
import { indexButtons } from './index.css';

const Index = () => {
	const [showSocialLinkModal, setShowSocialLinkModal] = useState(false);
	const socialLink = import.meta.env.VITE_SOCIAL_LINK;
	const socialLinkButtonText = import.meta.env.VITE_SOCIAL_LINK_BUTTON_TEXT;
	return (
		<>
			<GameContainer>
				<GMLWCard />
				<GMLWResultsCard />
			</GameContainer>
			<GameContainer>
				<MINICard />
				<MiniResultsCard />
			</GameContainer>
			<div className={indexButtons}>
				{socialLink && (
					<Button
						onClick={() => {
							setShowSocialLinkModal(true);
						}}
					>
						{socialLinkButtonText}
					</Button>
				)}
				{showSocialLinkModal && socialLink && (
					<SocialLinkModal
						socialLink={socialLink}
						onClose={() => setShowSocialLinkModal(false)}
					/>
				)}
				<InstallButton />
			</div>
		</>
	);
};

export default Index;
