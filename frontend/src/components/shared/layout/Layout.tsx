import { mainLayout, content } from 'styles/layout.css';
import { ReactNode } from 'react';

interface LayoutProps {
	title: ReactNode;
	content: ReactNode;
	footer?: ReactNode;
}

interface TitleProps {
	children: ReactNode;
}

interface ContentProps {
	children: ReactNode;
}

interface FooterProps {
	children: ReactNode;
}

const Title = ({ children }: TitleProps) => (
	<div style={{ viewTransitionName: 'title-content' }}>{children}</div>
);

const Content = ({ children }: ContentProps) => (
	<div
		className={content}
		style={{ viewTransitionName: 'main-content' }}
	>
		{children}
	</div>
);

const Footer = ({ children }: FooterProps) => <>{children}</>;

const Layout = ({ title, content, footer }: LayoutProps) => (
	<main className={mainLayout}>
		<Title>{title}</Title>
		<Content>{content}</Content>
		{footer && <Footer>{footer}</Footer>}
	</main>
);

export default Layout;
