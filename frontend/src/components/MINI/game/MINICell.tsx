import {
	cellRect,
	cellRectGap,
	cellRectInActiveWord,
	cellRectInActiveWordVertical,
	cellRectActive,
	cellRectActiveVertical,
	cellRankFile,
	cellLetter,
} from './mini-board.css';
import { CELL_SIZE } from 'utils/miniUtils';

interface MINICellProps {
	row: number;
	col: number;
	letter: string;
	number?: number | string;
	isGap: boolean;
	isActiveCell: boolean;
	isInActiveWord: boolean;
	isDown: boolean;
	onClick: () => void;
}

const MINICell = ({
	row,
	col,
	letter,
	number,
	isGap,
	isActiveCell,
	isInActiveWord,
	isDown,
	onClick,
}: MINICellProps) => {
	const x = col * CELL_SIZE;
	const y = row * CELL_SIZE;

	if (isGap) {
		return (
			<rect
				x={x}
				y={y}
				width={CELL_SIZE}
				height={CELL_SIZE}
				className={cellRectGap}
			/>
		);
	}

	const rectClassName = [
		cellRect,
		isInActiveWord ? (isDown ? cellRectInActiveWordVertical : cellRectInActiveWord) : '',
		isActiveCell ? (isDown ? cellRectActiveVertical : cellRectActive) : '',
	]
		.filter(Boolean)
		.join(' ');

	return (
		<g onClick={onClick}>
			<rect
				x={x}
				y={y}
				width={CELL_SIZE}
				height={CELL_SIZE}
				className={rectClassName}
			/>
			{number !== undefined && (
				<text
					x={x + 3}
					y={y + 12}
					className={cellRankFile}
				>
					{number}
				</text>
			)}
			{letter !== '' && (
				<text
					x={x + CELL_SIZE / 2}
					y={y + CELL_SIZE / 2 + 2}
					className={cellLetter}
				>
					{letter}
				</text>
			)}
		</g>
	);
};

export default MINICell;
