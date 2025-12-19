
import { Piece, PieceType, Position, Side, Difficulty, LevelObjective } from '../types';

export const BOARD_WIDTH = 7;
export const BOARD_HEIGHT = 15;

// The Goal is the Top 2 Rows (Visual "Chu River")
export const GOAL_ROWS = [0, 1]; 
// Player Starts at Bottom Row (Internal y=14)
export const START_ROW = 14; 
// Enemies generated in between
export const ENEMY_ROW_MIN = 2;
export const ENEMY_ROW_MAX = 13;

// --- LEVEL CONFIGURATION (CHALLENGE MODE) ---

// Helper: Convert User Coords (Row 0=Bottom, Col 0=Left) to Internal (y 0=Top)
// Input: { row: 3, col: 3 } -> Output: { x: 3, y: 11 }
const toInternalPos = (row: number, col: number): Position => {
    return { x: col, y: BOARD_HEIGHT - 1 - row };
};

interface LevelConfig {
    id: number;
    title: string;
    startPos: { row: number, col: number };
    enemies: { type: PieceType, pos: { row: number, col: number } }[];
    objective: Omit<LevelObjective, 'currentCount'>;
}

const LEVEL_DATABASE: LevelConfig[] = [
    {
        id: 1,
        title: '初出茅庐',
        startPos: { row: 3, col: 3 },
        enemies: [
            { type: 'SOLDIER', pos: { row: 7, col: 3 } },
            { type: 'SOLDIER', pos: { row: 9, col: 5 } },
            { type: 'SOLDIER', pos: { row: 12, col: 2 } },
        ],
        objective: {
            type: 'KILL_ALL',
            targetType: 'SOLDIER',
            description: '吃掉全部3个卒'
        }
    },
    {
        id: 2,
        title: '小试牛刀',
        startPos: { row: 3, col: 3 },
        enemies: [
            { type: 'SOLDIER', pos: { row: 5, col: 5 } },
            { type: 'SOLDIER', pos: { row: 7, col: 1 } },
            { type: 'SOLDIER', pos: { row: 8, col: 1 } },
            { type: 'SOLDIER', pos: { row: 8, col: 5 } },
            { type: 'CANNON', pos: { row: 10, col: 5 } },
        ],
        objective: {
            type: 'KILL_COUNT',
            targetType: 'SOLDIER',
            targetCount: 2,
            description: '吃掉任意2个卒'
        }
    },
    {
        id: 3,
        title: '双炮拦路',
        startPos: { row: 3, col: 3 },
        enemies: [
            { type: 'SOLDIER', pos: { row: 6, col: 3 } },
            { type: 'SOLDIER', pos: { row: 7, col: 3 } },
            // Cannon at (6,0)
            { type: 'CANNON', pos: { row: 6, col: 0 } },
            // Cannon at (6,6) - Adjusted from (6,7) to fit board width 0-6
            { type: 'CANNON', pos: { row: 6, col: 6 } }, 
        ],
        objective: {
            type: 'KILL_ALL',
            targetType: 'CANNON',
            description: '吃掉2个炮'
        }
    },
    {
        id: 4,
        title: '巨象镇守',
        startPos: { row: 3, col: 3 },
        enemies: [
            { type: 'SOLDIER', pos: { row: 6, col: 1 } },
            { type: 'SOLDIER', pos: { row: 6, col: 6 } },
            { type: 'SOLDIER', pos: { row: 7, col: 5 } },
            { type: 'SOLDIER', pos: { row: 10, col: 1 } },
            { type: 'SOLDIER', pos: { row: 10, col: 6 } },
            { type: 'ELEPHANT', pos: { row: 8, col: 3 } },
        ],
        objective: {
            type: 'KILL_ALL',
            targetType: 'ELEPHANT',
            description: '吃掉1个象'
        }
    },
    {
        id: 5,
        title: '独闯士阵',
        startPos: { row: 3, col: 3 },
        enemies: [
            { type: 'SOLDIER', pos: { row: 6, col: 3 } },
            { type: 'SOLDIER', pos: { row: 7, col: 2 } },
            { type: 'SOLDIER', pos: { row: 8, col: 1 } },
            { type: 'SOLDIER', pos: { row: 8, col: 5 } },
            { type: 'SOLDIER', pos: { row: 9, col: 4 } },
            { type: 'SOLDIER', pos: { row: 10, col: 3 } },
            { type: 'ADVISOR', pos: { row: 8, col: 3 } },
        ],
        objective: {
            type: 'KILL_ALL',
            targetType: 'ADVISOR',
            description: '吃掉1个士'
        }
    }
];

export const getLevels = () => LEVEL_DATABASE;

export const loadLevel = (levelId: number): { pieces: Piece[], startPos: Position, objective: LevelObjective, title: string } => {
    const config = LEVEL_DATABASE.find(l => l.id === levelId);
    if (!config) throw new Error(`Level ${levelId} not found`);

    const startPos = toInternalPos(config.startPos.row, config.startPos.col);
    
    const pieces: Piece[] = [];
    
    // Add Enemies (Fixed positions, no random generation)
    config.enemies.forEach((e, idx) => {
        pieces.push({
            id: `enemy-${idx}`,
            type: e.type,
            side: 'BLACK',
            position: toInternalPos(e.pos.row, e.pos.col)
        });
    });

    // Add Player 
    const player: Piece = {
        id: 'player',
        type: 'HORSE',
        side: 'RED',
        position: startPos
    };
    pieces.push(player);

    // Hydrate Objective with Runtime Data
    const totalTargetType = pieces.filter(p => p.side === 'BLACK' && p.type === config.objective.targetType).length;
    
    const objective: LevelObjective = {
        ...config.objective,
        currentCount: 0,
        totalAvailable: totalTargetType
    };

    return { pieces, startPos, objective, title: config.title };
};

// --- EXISTING LOGIC ---

export const isValidPos = (pos: Position) => {
  return pos.x >= 0 && pos.x < BOARD_WIDTH && pos.y >= 0 && pos.y < BOARD_HEIGHT;
};

export const isSamePos = (p1: Position, p2: Position) => p1.x === p2.x && p1.y === p2.y;

export const getPieceAt = (pos: Position, pieces: Piece[]): Piece | undefined => {
  return pieces.find(p => !p.isDead && isSamePos(p.position, pos));
};

/**
 * PLAYER HORSE LOGIC
 * Rule: "Ma moves Day" WITH Blocking Leg (蹩马腿).
 */
export const getValidHorseMoves = (current: Position, pieces: Piece[]): Position[] => {
  const moves: Position[] = [];
  const offsets = [
    { dx: 1, dy: -2 }, { dx: 2, dy: -1 },
    { dx: 2, dy: 1 }, { dx: 1, dy: 2 },
    { dx: -1, dy: 2 }, { dx: -2, dy: 1 },
    { dx: -2, dy: -1 }, { dx: -1, dy: -2 },
  ];

  offsets.forEach(o => {
    const target = { x: current.x + o.dx, y: current.y + o.dy };
    
    if (isValidPos(target)) {
        // BLOCKING LEG CHECK
        const legX = current.x + (Math.abs(o.dx) === 2 ? Math.sign(o.dx) : 0);
        const legY = current.y + (Math.abs(o.dy) === 2 ? Math.sign(o.dy) : 0);
        const legPos = { x: legX, y: legY };

        if (!getPieceAt(legPos, pieces)) {
            const p = getPieceAt(target, pieces);
            if (!p || p.side !== 'RED') {
                moves.push(target);
            }
        }
    }
  });

  return moves;
};

/**
 * PATHFINDING VALIDATOR
 */
const hasSafePath = (startPos: Position, pieces: Piece[]): boolean => {
  const queue: Position[] = [startPos];
  const visited = new Set<string>();
  visited.add(`${startPos.x},${startPos.y}`);

  while (queue.length > 0) {
    const current = queue.shift()!;

    if (GOAL_ROWS.includes(current.y)) return true;

    const candidates = getValidHorseMoves(current, pieces);

    for (const next of candidates) {
      const key = `${next.x},${next.y}`;
      if (!visited.has(key)) {
        const piecesAfterMove = pieces.filter(p => !isSamePos(p.position, next));
        if (!isUnderAttack(next, piecesAfterMove)) {
          visited.add(key);
          queue.push(next);
        }
      }
    }
  }
  return false;
};

// --- DENSITY CHECK UTILS ---
const SECTORS = [
    { id: 'TL', rMin: 2, rMax: 7, cMin: 0, cMax: 3 }, 
    { id: 'TR', rMin: 2, rMax: 7, cMin: 3, cMax: 6 }, 
    { id: 'BL', rMin: 8, rMax: 13, cMin: 0, cMax: 3 }, 
    { id: 'BR', rMin: 8, rMax: 13, cMin: 3, cMax: 6 }, 
];

const checkSectorDensity = (pos: Position, currentPieces: Piece[], limitRatio: number = 0.35): boolean => {
    const targetSectors = SECTORS.filter(s => 
        pos.y >= s.rMin && pos.y <= s.rMax && pos.x >= s.cMin && pos.x <= s.cMax
    );

    for (const sector of targetSectors) {
        const count = currentPieces.filter(p => 
            p.position.y >= sector.rMin && p.position.y <= sector.rMax &&
            p.position.x >= sector.cMin && p.position.x <= sector.cMax
        ).length;

        const capacity = (sector.rMax - sector.rMin + 1) * (sector.cMax - sector.cMin + 1);
        if ((count + 1) / capacity > limitRatio) {
            return false;
        }
    }
    return true;
};

const isTooCloseToSameType = (pos: Position, type: PieceType, currentPieces: Piece[], minDistance: number = 2): boolean => {
    if (!['ROOK', 'CANNON', 'HORSE'].includes(type)) return false;
    const sameTypePieces = currentPieces.filter(p => p.type === type);
    for (const p of sameTypePieces) {
        const dist = Math.abs(p.position.x - pos.x) + Math.abs(p.position.y - pos.y);
        if (dist <= minDistance) return true;
    }
    return false;
};

/**
 * LEVEL GENERATION (FREE MODE)
 */
export const generateLevel = (difficulty: Difficulty, startPos: Position): Piece[] => {
  let pieces: Piece[] = [];
  let solvable = false;
  
  const BASE_COUNT = 18; 
  let enemyCount = 18;
  const highThreatTypes: PieceType[] = ['ROOK', 'CANNON']; 
  const lowThreatTypes: PieceType[] = ['SOLDIER', 'HORSE', 'ELEPHANT', 'ADVISOR']; 

  let globalAttempts = 0;
  const GLOBAL_MAX = 2000;

  while (!solvable) {
    globalAttempts++;
    pieces = [];
    
    const piecesToPlace: PieceType[] = [];

    if (difficulty === 'EASY' || difficulty === 'NORMAL') {
        enemyCount = difficulty === 'EASY' ? Math.floor(BASE_COUNT * 0.6) : Math.floor(BASE_COUNT * 0.8);
        const highThreatRatio = difficulty === 'EASY' ? 0.1 : 0.3;
        
        let highCount = Math.max(2, Math.floor(enemyCount * highThreatRatio)); 
        let lowCount = Math.max(0, enemyCount - highCount);
        
        piecesToPlace.push('ROOK', 'CANNON');
        highCount -= 2;

        for (let i = 0; i < highCount; i++) {
            piecesToPlace.push(highThreatTypes[Math.floor(Math.random() * highThreatTypes.length)]);
        }
        for (let i = 0; i < lowCount; i++) {
            piecesToPlace.push(lowThreatTypes[Math.floor(Math.random() * lowThreatTypes.length)]);
        }
    } else {
        enemyCount = difficulty === 'HARD' ? BASE_COUNT : Math.floor(BASE_COUNT * 1.3);
        const highThreatRatio = difficulty === 'HARD' ? 0.5 : 0.7; 

        const totalHigh = Math.floor(enemyCount * highThreatRatio);
        
        const countPerType = Math.floor(totalHigh / 3);
        let remainder = totalHigh % 3;

        for (let k = 0; k < countPerType; k++) {
            piecesToPlace.push('ROOK', 'CANNON', 'HORSE');
        }
        const htPool: PieceType[] = ['ROOK', 'CANNON', 'HORSE'];
        while (remainder > 0) {
            piecesToPlace.push(htPool[Math.floor(Math.random() * htPool.length)]);
            remainder--;
        }

        const hardLowThreats: PieceType[] = ['SOLDIER', 'ELEPHANT', 'ADVISOR'];
        while (piecesToPlace.length < enemyCount) {
            piecesToPlace.push(hardLowThreats[Math.floor(Math.random() * hardLowThreats.length)]);
        }

        piecesToPlace.sort((a, b) => {
            const isHighA = ['ROOK', 'CANNON', 'HORSE'].includes(a);
            const isHighB = ['ROOK', 'CANNON', 'HORSE'].includes(b);
            if (isHighA && !isHighB) return -1;
            if (!isHighA && isHighB) return 1;
            return Math.random() - 0.5;
        });
    }

    let placed = 0;
    let localRetries = 0;
    const densityLimit = globalAttempts > 500 ? 0.5 : 0.35;
    const distanceConstraint = globalAttempts > 800 ? 1 : 2;

    while (placed < piecesToPlace.length && localRetries < 2000) {
      const y = Math.floor(Math.random() * (ENEMY_ROW_MAX - ENEMY_ROW_MIN + 1)) + ENEMY_ROW_MIN; 
      const x = Math.floor(Math.random() * BOARD_WIDTH);
      const pos = { x, y };
      const type = piecesToPlace[placed];

      const isEmpty = !getPieceAt(pos, pieces);
      const isNotStart = !isSamePos(pos, startPos);
      const isDensityOk = checkSectorDensity(pos, pieces, densityLimit);
      
      let isDistanceOk = true;
      if (difficulty === 'HARD' || difficulty === 'INFERNO') {
         isDistanceOk = !isTooCloseToSameType(pos, type, pieces, distanceConstraint);
      }

      if (isEmpty && isNotStart && isDensityOk && isDistanceOk) {
          pieces.push({
            id: `enemy-${placed}`,
            type: type,
            side: 'BLACK',
            position: pos
          });
          placed++;
          localRetries = 0;
      } else {
          localRetries++;
      }
    }

    const placementRatio = pieces.length / enemyCount;
    if (placementRatio > 0.85) {
        const playerMock: Piece = { id: 'player', type: 'HORSE', side: 'RED', position: startPos };
        if (hasSafePath(startPos, [playerMock, ...pieces])) {
            solvable = true;
        }
    }

    if (globalAttempts >= GLOBAL_MAX) {
        break;
    }
  }

  return pieces;
};

export const isUnderAttack = (pos: Position, pieces: Piece[]): boolean => {
  return getAttacker(pos, pieces) !== undefined;
};

export const getAttacker = (pos: Position, pieces: Piece[]): Piece | undefined => {
  const enemies = pieces.filter(p => p.side === 'BLACK' && !p.isDead);
  for (const enemy of enemies) {
    if (canCapture(enemy, pos, pieces)) return enemy;
  }
  return undefined;
};

const canCapture = (attacker: Piece, target: Position, allPieces: Piece[]): boolean => {
  const { x, y } = attacker.position;
  const tx = target.x;
  const ty = target.y;

  if (isSamePos(attacker.position, target)) return false; 

  const dx = tx - x;
  const dy = ty - y;

  switch (attacker.type) {
    case 'ROOK': 
      if (x !== tx && y !== ty) return false;
      if (countObstacles(attacker.position, target, allPieces) === 0) return true;
      break;

    case 'CANNON': 
      if (x !== tx && y !== ty) return false;
      if (countObstacles(attacker.position, target, allPieces) === 1) return true;
      break;

    case 'SOLDIER': 
      if (dy === 1 && dx === 0) return true; // Forward (Down)
      if (dy === 0 && Math.abs(dx) === 1) return true; // Side
      break;

    case 'HORSE': 
       if (!((Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1))) return false;
       const legX = x + (Math.abs(dx) === 2 ? Math.sign(dx) : 0);
       const legY = y + (Math.abs(dy) === 2 ? Math.sign(dy) : 0);
       if (getPieceAt({ x: legX, y: legY }, allPieces)) return false; 
       return true;

    case 'ELEPHANT': 
       if (Math.abs(dx) !== 2 || Math.abs(dy) !== 2) return false;
       if (getPieceAt({ x: x + dx/2, y: y + dy/2 }, allPieces)) return false; 
       return true;

    case 'ADVISOR': 
       if (Math.abs(dx) === 1 && Math.abs(dy) === 1) return true;
       break;

    case 'GENERAL': 
       if ((Math.abs(dx) === 1 && dy === 0) || (dx === 0 && Math.abs(dy) === 1)) return true;
       break;
  }
  return false;
};

const countObstacles = (p1: Position, p2: Position, pieces: Piece[]): number => {
  let count = 0;
  if (p1.x === p2.x) { 
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    for (let y = minY + 1; y < maxY; y++) {
      if (getPieceAt({ x: p1.x, y }, pieces)) count++;
    }
  } else if (p1.y === p2.y) { 
    const minX = Math.min(p1.x, p2.x);
    const maxX = Math.max(p1.x, p2.x);
    for (let x = minX + 1; x < maxX; x++) {
      if (getPieceAt({ x, y: p1.y }, pieces)) count++;
    }
  }
  return count;
};
