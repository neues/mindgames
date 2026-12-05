import Keyboard, { ENTER_SYMBOL, BACKSPACE_SYMBOL } from 'components/shared/keyboard/Keyboard';
import { keyboardButton, keyboardBigKey } from 'components/shared/keyboard/keyboard.css';
import { MINIKeyboard } from './MINIKeyboard.css';
import type { MiniAction } from 'contexts/miniContext';

interface CROSSWORDKeyProps {
	letter: string;
	bigKey: boolean;
	dispatch: (action: MiniAction) => void;
	disabled: boolean;
}

const CROSSWORDKey = ({ letter, bigKey, disabled, dispatch }: CROSSWORDKeyProps) => {
	const handleClick = () => {
		if (letter === ENTER_SYMBOL) {
			dispatch({ type: 'advanceWord' });
		} else if (letter === BACKSPACE_SYMBOL) {
			dispatch({ type: 'backspace' });
		} else {
			dispatch({ type: 'typeLetter', letter });
		}
	};

	return (
		<button
			type='button'
			className={[keyboardButton, bigKey ? keyboardBigKey : ''].filter(Boolean).join(' ')}
			onMouseDown={(e) => e.preventDefault()}
			onClick={handleClick}
			disabled={disabled}
		>
			{letter}
		</button>
	);
};

interface CROSSWORDKeyboardProps {
	dispatch: (action: MiniAction) => void;
	disabled: boolean;
}

const CROSSWORDKeyboard = ({ dispatch, disabled }: CROSSWORDKeyboardProps) => (
	<div className={MINIKeyboard}>
		<Keyboard
			renderKey={(key, bigKey) => (
				<CROSSWORDKey
					key={key}
					letter={key}
					bigKey={bigKey}
					dispatch={dispatch}
					disabled={disabled}
				/>
			)}
		/>
	</div>
);

export default CROSSWORDKeyboard;
