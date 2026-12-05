/// <reference types="vite/client" />
interface ImportMetaEnv {
	readonly VITE_SOCIAL_LINK: string;
	readonly VITE_SOCIAL_LINK_TEXT: string;
	readonly VITE_API_URL: string;
	readonly VITE_SOCIAL_LINK_BUTTON_TEXT: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
