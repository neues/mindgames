import * as React from 'react';
import {
	mgButton,
	mgButtonVariants,
	mgButtonFront,
	mgButtonShadow,
	mgButtonEdge,
} from './button.css';

interface ButtonBaseProps {
	children?: React.ReactNode;
	className?: string;
	variant?: keyof typeof mgButtonVariants;
}

type ButtonAsButton = ButtonBaseProps &
	React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

type ButtonAsAnchor = ButtonBaseProps & React.AnchorHTMLAttributes<HTMLAnchorElement>;

export type ButtonProps = ButtonAsButton | ButtonAsAnchor;

const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
	(props, ref) => {
		const { children, className, variant = 'default', ...rest } = props;

		const buttonClasses = [mgButton, mgButtonVariants[variant], className ?? '']
			.filter(Boolean)
			.join(' ');

		if ('href' in rest && rest.href !== undefined) {
			const { href, ...anchorProps } = rest as React.AnchorHTMLAttributes<HTMLAnchorElement>;
			return (
				<a
					ref={ref as React.Ref<HTMLAnchorElement>}
					href={href}
					{...anchorProps}
					className={buttonClasses}
				>
					<span className={mgButtonShadow}></span>
					<span className={mgButtonEdge}></span>
					<span className={mgButtonFront}>{children}</span>
				</a>
			);
		}

		const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
		return (
			<button
				ref={ref as React.Ref<HTMLButtonElement>}
				{...buttonProps}
				className={buttonClasses}
			>
				<span className={mgButtonShadow}></span>
				<span className={mgButtonEdge}></span>
				<span className={mgButtonFront}>{children}</span>
			</button>
		);
	}
);

Button.displayName = 'MGButton';

export default Button;
