import { appTitle, appTitleImage } from './index.css';

const IndexTitle = () => (
	<h1 className={appTitle}>
		<img
			src='/title.svg'
			alt='Mind Games'
			className={appTitleImage}
		/>
		and merry christmas
	</h1>
);

export default IndexTitle;
