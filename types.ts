
export type PieceType = 'HORSE' | 'ROOK' | 'CANNON' | 'SOLDIER' | 'ELEPHANT' | 'ADVISOR' | 'GENERAL';
export type Side = 'RED' | 'BLACK';
export type Difficulty = 'EASY' | 'NORMAL' | 'HARD' | 'INFERNO';
export type GameMode = 'FREE' | 'CHALLENGE';

export interface Position {
  x: number;
  y: number;
}

export interface Piece {
  id: string;
  type: PieceType;
  side: Side;
  position: Position;
  isDead?: boolean;
}

export interface LevelObjective {
  description: string;
  type: 'KILL_ALL' | 'KILL_COUNT';
  targetType: PieceType;
  targetCount?: number; // Total needed to kill
  currentCount?: number; // Runtime tracker
  totalAvailable?: number; // Total enemies of this type on board
}

export interface GameState {
  pieces: Piece[];
  initialPieces: Piece[]; 
  playerPos: Position;
  moveCount: number;
  status: 'PLAYING' | 'WON' | 'LOST';
  message: string;
  history: Position[];
  difficulty?: Difficulty;
  gameMode: GameMode;
  levelId?: number; // For Challenge Mode
  objective?: LevelObjective; // For Challenge Mode
}
