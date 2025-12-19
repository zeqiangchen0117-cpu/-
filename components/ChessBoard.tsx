import React from 'react';
import { Piece, Position, PieceType, Side } from '../types';
import { getPieceLabel } from '../constants';
import { isSamePos, BOARD_WIDTH, BOARD_HEIGHT, getPieceAt } from '../services/chessLogic';

interface ChessBoardProps {
  pieces: Piece[];
  playerPos: Position;
  validMoves: Position[];
  onMove: (pos: Position) => void;
  status: 'PLAYING' | 'WON' | 'LOST';
  attackerId?: string | null;
  captureTargetPos?: Position | null;
}

const ChessBoard: React.FC<ChessBoardProps> = ({ 
  pieces, 
  playerPos, 
  validMoves, 
  onMove, 
  status,
  attackerId,
  captureTargetPos
}) => {

  const GridLines = () => (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" viewBox={`0 0 ${BOARD_WIDTH * 100} ${BOARD_HEIGHT * 100}`} preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="woodPattern" width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill="#d7ccc8" opacity="0.4"/>
            <path d="M0 0 Q50 50 100 0 T200 0" stroke="#a1887f" strokeWidth="2" fill="none" opacity="0.3"/>
            <path d="M0 50 Q50 100 100 50 T200 50" stroke="#a1887f" strokeWidth="2" fill="none" opacity="0.3"/>
        </pattern>
      </defs>
      
      {/* Main Background */}
      <rect width="100%" height="100%" fill="#f3dca2" /> 

      {/* --- GOAL AREA (Chu River) --- */}
      <rect x="0" y="0" width={BOARD_WIDTH * 100} height="200" fill="url(#woodPattern)" />
      
      {/* Top Border of River */}
      <line x1="20" y1="5" x2={BOARD_WIDTH * 100 - 20} y2="5" stroke="#5d4037" strokeWidth="5" />
      
      {/* Bottom Border of River */}
      <line x1="20" y1="200" x2={BOARD_WIDTH * 100 - 20} y2="200" stroke="#5d4037" strokeWidth="4" />

      {/* Chu River Text */}
      <text x={BOARD_WIDTH * 25} y="130" fontSize="80" fontFamily="'KaiTi', 'STKaiti', 'SimKai', serif" fill="#5d4037" opacity="0.3" textAnchor="middle" fontWeight="bold" style={{ letterSpacing: '0.2em' }}>楚河</text>
      <text x={BOARD_WIDTH * 75} y="130" fontSize="80" fontFamily="'KaiTi', 'STKaiti', 'SimKai', serif" fill="#5d4037" opacity="0.3" textAnchor="middle" fontWeight="bold" style={{ letterSpacing: '0.2em' }}>汉界</text>

      {/* --- REGULAR GRID --- */}
      {/* Horizontal Lines (start from y=200 for internal row 12 down to 0) */}
      {Array.from({ length: BOARD_HEIGHT }).map((_, i) => {
        if (i < 2) return null; // Skip river area rows
        const y = 50 + i * 100;
        return (
          <line key={`h-${i}`} x1="50" y1={y} x2={BOARD_WIDTH * 100 - 50} y2={y} stroke="#5d4037" strokeWidth="2" />
        );
      })}
      
      {/* Vertical Lines */}
      {Array.from({ length: BOARD_WIDTH }).map((_, i) => {
        const x = 50 + i * 100;
        return (
            <line key={`v-${i}`} x1={x} y1="200" x2={x} y2={BOARD_HEIGHT * 100 - 50} stroke="#5d4037" strokeWidth="2" />
        );
      })}
      
      {/* Outer Border */}
      <rect x="40" y="200" width={BOARD_WIDTH * 100 - 80} height={(BOARD_HEIGHT - 2) * 100 - 40} fill="none" stroke="#5d4037" strokeWidth="5" />
      
      {/* Labels - Only if enough space */}
      <g className="board-labels">
         {/* Row Labels */}
         {Array.from({ length: BOARD_HEIGHT }).map((_, i) => (
            <text key={`row-${i}`} x="20" y={50 + i * 100 + 10} fontSize="24" fill="#5d4037" textAnchor="middle" fontWeight="bold" fontFamily="'KaiTi', 'STKaiti', 'SimKai', serif">{BOARD_HEIGHT - 1 - i}</text>
        ))}
         {/* Col Labels */}
        {Array.from({ length: BOARD_WIDTH }).map((_, i) => (
            <text key={`col-${i}`} x={50 + i * 100} y={BOARD_HEIGHT * 100 - 15} fontSize="24" fill="#5d4037" textAnchor="middle" fontWeight="bold" fontFamily="'KaiTi', 'STKaiti', 'SimKai', serif">{i}</text>
        ))}
      </g>
    </svg>
  );

  const getPieceStyle = (type: PieceType, side: 'RED' | 'BLACK', isAttacking: boolean, isBeingCaptured: boolean) => {
    const isRed = side === 'RED';
    
    // Standard Chinese Chess Colors & Styles
    // Red: Red bg (#C82828), Yellow Text (#FFE680), Light Border (#F0D8B8)
    // Black: Dark Brown bg (#4A2F2A), White Text (#FFFFFF), Light Border (#D4C8B8)
    const colorClasses = isRed 
        ? 'bg-[#C82828] border-[#F0D8B8] text-[#FFE680]' 
        : 'bg-[#4A2F2A] border-[#D4C8B8] text-[#FFFFFF]';

    return `
      rounded-full 
      border-2 
      flex items-center justify-center 
      select-none 
      shadow-[0_2px_3px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.15)]
      font-bold
      ${colorClasses}
      ${isAttacking ? 'z-50 scale-125 shadow-xl' : 'z-10'}
      ${isBeingCaptured ? 'brightness-125 saturate-150' : ''}
    `;
  };

  return (
    <div className="w-full h-full flex items-center justify-center p-1">
        <div 
            className="relative shadow-2xl bg-[#8d6e63] border-4 border-[#5d4037]"
            style={{ 
                height: '100%', 
                width: 'auto',
                aspectRatio: `${BOARD_WIDTH}/${BOARD_HEIGHT}`,
                maxHeight: '100%'
            }}
        >
          <GridLines />

          {/* Board Grid Overlay for Interaction */}
          <div 
            className="absolute inset-0 grid z-20"
            style={{ 
              gridTemplateColumns: `repeat(${BOARD_WIDTH}, 1fr)`,
              gridTemplateRows: `repeat(${BOARD_HEIGHT}, 1fr)`
            }}
          >
            {Array.from({ length: BOARD_HEIGHT * BOARD_WIDTH }).map((_, idx) => {
              const x = idx % BOARD_WIDTH;
              const y = Math.floor(idx / BOARD_WIDTH);
              const currentPos = { x, y };

              const isValid = validMoves.some(m => isSamePos(m, currentPos));
              const targetEnemy = isValid ? getPieceAt(currentPos, pieces) : undefined;
              const isCapture = isValid && targetEnemy && targetEnemy.side === 'BLACK';
              
              return (
                <div 
                  key={idx} 
                  onClick={() => status === 'PLAYING' && isValid && !captureTargetPos && onMove(currentPos)}
                  className={`
                    relative w-full h-full flex items-center justify-center
                    ${isValid ? 'cursor-pointer' : ''}
                  `}
                >
                  {/* --- Valid Move Highlighter --- */}
                  {isValid && status === 'PLAYING' && !captureTargetPos && (
                    <div className={`
                      absolute w-[85%] h-[85%] rounded-full transition-all duration-300
                      ${isCapture 
                          ? 'border-[3px] border-red-600/60 shadow-[0_0_10px_rgba(220,38,38,0.3)]' 
                          : 'bg-[#4caf50]/30 shadow-[0_0_8px_rgba(76,175,80,0.3)] animate-pulse'
                      }
                    `} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Render Pieces */}
          {pieces.filter(p => !p.isDead).map((piece) => {
            const isPlayer = piece.id === 'player';
            const isAttacker = piece.id === attackerId;
            const isBeingCaptured = !!captureTargetPos && isSamePos(piece.position, captureTargetPos);
            
            // Slide Animation Logic: Attacker moves to Player Pos
            const displayPos = isAttacker ? playerPos : piece.position;

            const left = (displayPos.x * (100 / BOARD_WIDTH));
            const top = (displayPos.y * (100 / BOARD_HEIGHT));
            
            return (
              <div
                key={piece.id}
                className={`absolute flex items-center justify-center transition-all duration-500 ease-in-out pointer-events-none
                  ${isAttacker ? 'z-50' : 'z-10'}
                `}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${100/BOARD_WIDTH}%`,
                  height: `${100/BOARD_HEIGHT}%`,
                }}
              >
                <div 
                  className={`${getPieceStyle(piece.type, piece.side, isAttacker, isBeingCaptured)} relative`}
                  style={{
                    width: '85%',  // Request: 85% of grid
                    height: 'auto',
                    aspectRatio: '1/1',
                    containerType: 'size' // Enables cqi units for font
                  }}
                >
                  <span 
                    style={{ 
                        fontSize: '60cqi', // Request: 60% of piece diameter
                        fontFamily: "'KaiTi', 'STKaiti', 'SimKai', 'Microsoft YaHei', serif",
                        marginTop: '-5%' // Visual optical adjustment for standard Chinese fonts to appear truly centered
                    }} 
                    className="leading-none"
                  >
                     {getPieceLabel(piece.type, piece.side)}
                  </span>

                  {/* Inner subtle ring for realistic feel */}
                  <div className="absolute inset-1 rounded-full border border-white/10 pointer-events-none"></div>
                  
                  {isPlayer && status === 'PLAYING' && !attackerId && !captureTargetPos && (
                    <div className="absolute -inset-1 border-2 border-amber-400 rounded-full animate-ping opacity-40"></div>
                  )}

                  {/* Flash Effect on Capture Target */}
                  {isBeingCaptured && (
                     <div className="absolute inset-0 bg-red-500 rounded-full animate-pulse opacity-50 mix-blend-overlay"></div>
                  )}
                </div>
              </div>
            );
          })}

          {/* --- EFFECTS LAYER --- */}
          {captureTargetPos && (
              <div 
                  className="absolute z-50 pointer-events-none flex items-center justify-center"
                  style={{
                      left: `${(captureTargetPos.x * (100 / BOARD_WIDTH))}%`,
                      top: `${(captureTargetPos.y * (100 / BOARD_HEIGHT))}%`,
                      width: `${100/BOARD_WIDTH}%`,
                      height: `${100/BOARD_HEIGHT}%`,
                  }}
              >
                  <div className="absolute w-full h-full bg-amber-200 rounded-full animate-[ping_0.5s_ease-out] opacity-60"></div>
                  <div className="absolute w-[150%] h-[150%] border-4 border-yellow-500 rounded-full animate-[ping_1.5s_cubic-bezier(0,0,0.2,1)_infinite] opacity-80"></div>
                  <div className="absolute text-2xl animate-bounce text-yellow-600 font-bold drop-shadow-md">✨</div>
              </div>
          )}

        </div>
    </div>
  );
};

export default ChessBoard;