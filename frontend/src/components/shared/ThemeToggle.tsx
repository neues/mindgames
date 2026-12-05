import { useState } from 'react';
import { navButton } from './headernav.css';

const ThemeToggle = () => {
	const [theme, setTheme] = useState<'dark' | 'light'>(() => {
		const stored = localStorage.getItem('theme');
		if (stored === 'light' || stored === 'dark') return stored;
		return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
	});

	const toggleTheme = () => {
		const next = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.setAttribute('data-theme', next);
		localStorage.setItem('theme', next);
		setTheme(next);
	};

	return (
		<button
			className={navButton}
			onClick={toggleTheme}
		>
			{theme === 'dark' ? '☾' : '☼'}
		</button>
	);
};

export default ThemeToggle;
