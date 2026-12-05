import { ReactNode, useReducer } from 'react';
import { MiniContext, MiniDispatchContext, MiniState, miniReducer } from './miniContext';

interface MiniProviderProps {
	children: ReactNode;
	initialState: MiniState;
}

export function MiniProvider({ children, initialState }: MiniProviderProps) {
	const [state, dispatch] = useReducer(miniReducer, initialState);

	return (
		<MiniContext value={state}>
			<MiniDispatchContext value={dispatch}>{children}</MiniDispatchContext>
		</MiniContext>
	);
}
