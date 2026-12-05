import type { ReactNode } from 'react';
import { keyboard, keyboardRow } from './keyboard.css';

export const ENTER_SYMBOL = '⏎';
export const BACKSPACE_SYMBOL = '⇐';

const ROW_1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const ROW_2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const ROW_3 = [ENTER_SYMBOL, 'Z', 'X', 'C', 'V', 'B', 'N', 'M', BACKSPACE_SYMBOL];

const isBigKey = (key: string) => key === ENTER_SYMBOL || key === BACKSPACE_SYMBOL;

interface KeyboardProps {
	renderKey: (key: string, bigKey: boolean) => ReactNode;
}

const Keyboard = ({ renderKey }: KeyboardProps) => (
	<div
		className={keyboard}
		data-testid='keyboard'
	>
		<div className={keyboardRow}>{ROW_1.map((key) => renderKey(key, isBigKey(key)))}</div>
		<div className={keyboardRow}>{ROW_2.map((key) => renderKey(key, isBigKey(key)))}</div>
		<div className={keyboardRow}>{ROW_3.map((key) => renderKey(key, isBigKey(key)))}</div>
	</div>
);

export default Keyboard;
