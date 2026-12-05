import * as React from 'react';
import { createLink, LinkComponent } from '@tanstack/react-router';
import Button from 'components/shared/Button/Button';

// Wrapper that absorbs the href TanStack Router injects,
// ensuring Button always renders as a <button> for navigation
const RouterButton = React.forwardRef<
	HTMLButtonElement,
	React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: string }
>(({ href: _href, children, ...props }, ref) => {
	return (
		<Button
			ref={ref}
			{...props}
		>
			{children}
		</Button>
	);
});

RouterButton.displayName = 'RouterButton';

const LinkedButtonComponent = createLink(RouterButton);

export const LinkedButton: LinkComponent<typeof RouterButton> = (props) => {
	return (
		<LinkedButtonComponent
			preload={'intent'}
			{...props}
		/>
	);
};
