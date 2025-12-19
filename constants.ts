
import { PieceType, Side } from './types';

export const getPieceLabel = (type: PieceType, side: Side): string => {
  if (side === 'RED') {
    const map: Record<PieceType, string> = {
      'HORSE': '马',
      'ROOK': '车',
      'CANNON': '炮',
      'SOLDIER': '兵',
      'ELEPHANT': '相',
      'ADVISOR': '仕',
      'GENERAL': '帅',
    };
    return map[type];
  } else {
    const map: Record<PieceType, string> = {
      'HORSE': '马',
      'ROOK': '车',
      'CANNON': '炮',
      'SOLDIER': '卒',
      'ELEPHANT': '象',
      'ADVISOR': '士',
      'GENERAL': '将',
    };
    return map[type];
  }
};

// Keeping generic map for fallback if needed, though getPieceLabel is preferred
export const PIECE_LABELS: Record<string, string> = {
  'HORSE': '马',
  'ROOK': '车',
  'CANNON': '炮',
  'SOLDIER': '卒',
  'ELEPHANT': '象',
  'ADVISOR': '士',
  'GENERAL': '将',
};
