import { useState } from 'react';
import GMLWResultsCard from 'components/index/GMLWResultsCard';
import MINICard from 'components/index/MINICard';
import MiniResultsCard from 'components/index/MINIResultsCard';
import GMLWCard from 'components/index/GMLWCard';
import SocialLinkModal from './SocialLinkModal';
import Button from 'components/shared/Button/Button';
import GameContainer from './GameContainer';

const Index = () => {
	const [showSocialLinkModal, setShowSocialLinkModal] = useState(false);
	const socialLink = import.meta.env.VITE_SOCIAL_LINK;
	const socialLinkButtonText = import.meta.env.VITE_SOCIAL_LINK_BUTTON_TEXT;
	const socialLinkText = import.meta.env.VITE_SOCIAL_LINK_TEXT;
	// oxlint-disable-next-line no-console
	console.log(
		'socialLink, socialLinkbuttonText, socialLinkText: ',
		socialLink,
		socialLinkButtonText,
		socialLinkText
	);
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
			{socialLink && (
				<Button
					onClick={() => {
						setShowSocialLinkModal(true);
					}}
				>
					{socialLinkButtonText}
				</Button>
			)}
			<br />

			{showSocialLinkModal && socialLink && (
				<SocialLinkModal
					socialLink={socialLink}
					onClose={() => setShowSocialLinkModal(false)}
				/>
			)}
		</>
	);
};

export default Index;
