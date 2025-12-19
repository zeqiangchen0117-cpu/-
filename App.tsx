import React, { useState, useCallback } from 'react';
import { GameState, Piece, Position, Difficulty, GameMode } from './types';
import { getValidHorseMoves, getAttacker, generateLevel, BOARD_HEIGHT, getPieceAt, GOAL_ROWS, START_ROW, loadLevel, getLevels } from './services/chessLogic';
import { getAIHint } from './services/geminiService';
import ChessBoard from './components/ChessBoard';
import GameControls from './components/GameControls';
import MainMenu from './components/MainMenu';
import { Trophy, RotateCcw, Home, RefreshCw, ArrowRight } from 'lucide-react';

type View = 'MENU' | 'GAME';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('MENU');
  
  // Game Setup State
  const [gameMode, setGameMode] = useState<GameMode>('FREE');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('NORMAL');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);
  
  const [gameState, setGameState] = useState<GameState | null>(null);
  
  // Animation States
  const [attackerId, setAttackerId] = useState<string | null>(null);
  const [captureTargetPos, setCaptureTargetPos] = useState<Position | null>(null);
  // Removed showExplosion state
  const [showModal, setShowModal] = useState(false);

  // --- 1. START NEW GAME (Generates NEW Layout) ---
  const startNewGame = useCallback((
      overrides?: { mode?: GameMode, levelId?: number, difficulty?: Difficulty }
  ) => {
    setAttackerId(null);
    setCaptureTargetPos(null);
    setShowModal(false);

    const mode = overrides?.mode || gameMode;
    const diff = overrides?.difficulty || selectedDifficulty;
    const level = overrides?.levelId || selectedLevelId;

    let initialPieces: Piece[] = [];
    let startPos: Position = { x: 3, y: START_ROW };
    let objective = undefined;
    let welcomeMessage = '';

    if (mode === 'FREE') {
        startPos = { x: 3, y: START_ROW };
        // ALWAYS Generate fresh enemies for "New Game"
        const enemies = generateLevel(diff, startPos);
        const playerHorse: Piece = { id: 'player', type: 'HORSE', side: 'RED', position: startPos };
        initialPieces = [playerHorse, ...enemies];
        welcomeMessage = '勇闯楚河！';
    } else {
        const levelData = loadLevel(level);
        initialPieces = levelData.pieces;
        startPos = levelData.startPos;
        objective = levelData.objective;
        welcomeMessage = '请达成目标...';
    }

    setGameState({
      pieces: initialPieces,
      initialPieces: JSON.parse(JSON.stringify(initialPieces)), // Cache for Retry/Reset
      playerPos: startPos,
      moveCount: 0,
      status: 'PLAYING',
      message: welcomeMessage,
      history: [startPos],
      difficulty: mode === 'FREE' ? diff : undefined,
      gameMode: mode,
      levelId: mode === 'CHALLENGE' ? level : undefined,
      objective: objective
    });

  }, [gameMode, selectedDifficulty, selectedLevelId]);

  // --- 2. RETRY / RESET CURRENT GAME (Restores Cached Layout) ---
  // Optimized for Challenge Mode: Restores fixed layout and clears progress without reload.
  const retryGame = useCallback(() => {
    if (!gameState) return;

    setAttackerId(null);
    setCaptureTargetPos(null);
    setShowModal(false);

    // Deep copy from the CACHED initial state
    // For Challenge Mode: This restores the fixed level layout exactly as it was at start.
    // For Free Mode: This restores the specific random board generated for this session.
    const restoredPieces = JSON.parse(JSON.stringify(gameState.initialPieces));
    
    // FIX: Retrieve the correct start position from the cached player piece.
    // Challenge Mode levels may have different start positions than Free Mode (START_ROW).
    // Using hardcoded START_ROW here caused the "abnormal movement" bug (visual sync issue).
    const initialPlayer = restoredPieces.find((p: Piece) => p.id === 'player');
    const startPos = initialPlayer ? initialPlayer.position : { x: 3, y: START_ROW };

    // Reset Objective Progress for Challenge Mode
    let newObjective = undefined;
    if (gameState.objective) {
        newObjective = { ...gameState.objective, currentCount: 0 };
    }

    setGameState(prev => {
        if (!prev) return null;
        return {
            ...prev,
            pieces: restoredPieces,
            playerPos: startPos,
            moveCount: 0,
            status: 'PLAYING',
            message: '重整旗鼓，再战！',
            history: [startPos],
            objective: newObjective,
            // Keep initialPieces unchanged to allow subsequent retries
        };
    });
  }, [gameState]);

  const handleStartFreeMode = (difficulty: Difficulty) => {
    setGameMode('FREE');
    setSelectedDifficulty(difficulty);
    setCurrentView('GAME');
    startNewGame({ mode: 'FREE', difficulty });
  };

  const handleStartChallengeMode = (levelId: number) => {
    setGameMode('CHALLENGE');
    setSelectedLevelId(levelId);
    setCurrentView('GAME');
    startNewGame({ mode: 'CHALLENGE', levelId });
  };

  const handleBackToMenu = () => {
    setShowModal(false);
    setCurrentView('MENU');
    setGameState(null);
  };

  const playSound = (type: 'CAPTURE' | 'LOSE' | 'WIN') => {
    // Placeholder
  };

  const handleMove = async (target: Position) => {
    if (!gameState || gameState.status !== 'PLAYING') return;

    const { pieces, objective } = gameState;
    const targetEnemy = getPieceAt(target, pieces);
    
    let nextPieces = pieces.filter(p => p.id !== 'player');
    let capturedPieceType: string | null = null;
    let nextObjective = objective ? { ...objective } : undefined;

    if (targetEnemy && targetEnemy.side === 'BLACK') {
        nextPieces = nextPieces.filter(p => p.id !== targetEnemy.id);
        capturedPieceType = targetEnemy.type;
        if (nextObjective && nextObjective.targetType === capturedPieceType) {
            nextObjective.currentCount = (nextObjective.currentCount || 0) + 1;
        }
        playSound('CAPTURE');
        setCaptureTargetPos(target); 
        setTimeout(() => setCaptureTargetPos(null), 800); 
    }

    const newPlayer: Piece = { id: 'player', type: 'HORSE', side: 'RED', position: target };
    nextPieces.push(newPlayer);

    setGameState(prev => prev ? {
        ...prev,
        pieces: nextPieces,
        playerPos: target,
        moveCount: prev.moveCount + 1,
        history: [...prev.history, target],
        objective: nextObjective
    } : null);

    const attacker = getAttacker(target, nextPieces);

    if (attacker) {
        setAttackerId(attacker.id); 
        // Removed setShowExplosion call, only playing sound and showing modal delay
        setTimeout(() => { playSound('LOSE'); }, 600); 
        setTimeout(() => {
            setGameState(prev => prev ? { ...prev, status: 'LOST', message: '你马没了' } : null);
            setShowModal(true);
        }, 1500);
    } else if (GOAL_ROWS.includes(target.y)) { 
        if (gameState.gameMode === 'CHALLENGE' && nextObjective) {
            const isCompleted = nextObjective.type === 'KILL_ALL' 
                ? (nextObjective.currentCount === nextObjective.totalAvailable)
                : ((nextObjective.currentCount || 0) >= (nextObjective.targetCount || 0));

            if (!isCompleted) {
                // If objective not met, fail logic
                const failMsg = '未完成关卡目标，请先达成目标';
                setGameState(prev => prev ? { ...prev, status: 'LOST', message: failMsg } : null);
                setShowModal(true);
                return;
            }
        }
        playSound('WIN');
        setGameState(prev => prev ? { ...prev, status: 'WON', message: '挑战成功！' } : null);
        setTimeout(() => setShowModal(true), 500);
    } else {
        setGameState(prev => prev ? { ...prev, status: 'PLAYING', message: '继续前进...' } : null);
    }
  };

  const getHint = async (): Promise<string> => {
    if (!gameState) return "";
    return await getAIHint(gameState);
  };

  const validMoves = gameState?.status === 'PLAYING' && !attackerId
    ? getValidHorseMoves(gameState.playerPos, gameState.pieces)
    : [];
  
  const hasNextLevel = getLevels().some(l => l.id === selectedLevelId + 1);

  return (
    <div className="h-[100dvh] w-full bg-[#3e2723] font-sans antialiased text-amber-900 overflow-hidden flex flex-col items-center relative">
      
      {currentView === 'MENU' ? (
          <div className="h-full w-full overflow-y-auto">
             <MainMenu onStartGame={handleStartFreeMode} onStartLevel={handleStartChallengeMode} />
          </div>
      ) : (
          /* GAME VIEW - ADAPTIVE LAYOUT */
          <div className="flex flex-col h-full w-full max-w-lg bg-[#f3e5ab] shadow-2xl overflow-hidden relative">
            
            {/* 1. Integrated Header & Controls (Fixed Height) */}
            {gameState && (
              <div className="w-full shrink-0 z-10 relative bg-[#f3e5ab] border-b border-[#3e2723]">
                <GameControls 
                  moveCount={gameState.moveCount}
                  status={gameState.status}
                  message={gameState.message}
                  onReset={retryGame} // Top bar reset now triggers RETRY (same board/layout reset)
                  onGetHint={getHint}
                  gameMode={gameState.gameMode}
                  levelId={gameState.levelId}
                  objective={gameState.objective}
                  difficulty={gameState.difficulty}
                  onBackToMenu={handleBackToMenu}
                />
              </div>
            )}

            {/* 2. Board: Flex Grow (Fills remaining height) */}
            <div className="flex-1 min-h-0 w-full flex justify-center items-center overflow-hidden bg-[#8d6e63]">
               {gameState ? (
                    <ChessBoard 
                      pieces={gameState.pieces}
                      playerPos={gameState.playerPos}
                      validMoves={validMoves}
                      onMove={handleMove}
                      status={gameState.status}
                      attackerId={attackerId}
                      captureTargetPos={captureTargetPos}
                    />
               ) : (
                   <div className="text-center text-amber-100">Loading...</div>
               )}
            </div>
            
          </div>
      )}

      {/* RESULT MODAL */}
      {showModal && gameState && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-[#f3e5ab] p-6 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] border-4 border-[#5d4037] max-w-xs w-full text-center transform animate-bounce-in relative overflow-hidden font-sans">
                {/* Decoration Corners */}
                <div className="absolute top-0 left-0 w-12 h-12 border-t-4 border-l-4 border-[#5d4037] rounded-tl-xl opacity-50"></div>
                <div className="absolute top-0 right-0 w-12 h-12 border-t-4 border-r-4 border-[#5d4037] rounded-tr-xl opacity-50"></div>
                <div className="absolute bottom-0 left-0 w-12 h-12 border-b-4 border-l-4 border-[#5d4037] rounded-bl-xl opacity-50"></div>
                <div className="absolute bottom-0 right-0 w-12 h-12 border-b-4 border-r-4 border-[#5d4037] rounded-br-xl opacity-50"></div>

                {gameState.status === 'WON' ? (
                    <>
                        <Trophy size={48} className="mx-auto text-yellow-600 mb-2 drop-shadow-md" />
                        <h2 className="text-2xl font-bold text-[#5d4037] mb-1 tracking-widest">
                           {gameState.gameMode === 'CHALLENGE' ? '挑战成功！' : '闯关成功'}
                        </h2>
                        <p className="text-amber-900 mb-6 font-medium text-sm">
                            {gameState.gameMode === 'CHALLENGE' ? `恭喜通过第${selectedLevelId}关！` : '智勇双全，直捣黄龙！'}
                        </p>
                        
                        {gameState.gameMode === 'CHALLENGE' ? (
                            <div className="flex flex-col items-center w-full">
                                {/* Row 1: Next Level (80% Width) */}
                                <button 
                                    onClick={() => hasNextLevel && handleStartChallengeMode(selectedLevelId + 1)}
                                    disabled={!hasNextLevel}
                                    className={`w-[80%] flex items-center justify-center gap-1 py-3 rounded-lg font-bold text-sm transition-all shadow-md border-2 mb-3
                                        ${hasNextLevel 
                                            ? 'bg-[#8d6e63] text-[#f3e5ab] border-[#6d4c41] hover:bg-[#6d4c41]' 
                                            : 'bg-gray-400 text-gray-200 border-gray-500 cursor-not-allowed opacity-70'}`}
                                >
                                    <ArrowRight size={16} />
                                    {hasNextLevel ? '下一关' : '已通关'}
                                </button>

                                {/* Row 2: Retry & Home (Side by side, 38% each, 4% gap) */}
                                <div className="flex justify-center w-full gap-[4%]">
                                    <button 
                                        onClick={retryGame}
                                        className="w-[38%] flex items-center justify-center gap-1 py-2 bg-[#5d4037] text-[#f3e5ab] rounded-lg font-bold text-xs sm:text-sm hover:bg-[#4e342e] transition-all shadow-lg border-2 border-[#3e2723]"
                                    >
                                        <RotateCcw size={14} />
                                        再来一次
                                    </button>
                                    <button 
                                        onClick={handleBackToMenu}
                                        className="w-[38%] flex items-center justify-center gap-1 py-2 bg-transparent text-[#5d4037] rounded-lg font-bold text-xs sm:text-sm hover:bg-[#5d4037]/10 transition-colors border-2 border-[#5d4037]/50"
                                    >
                                        <Home size={14} />
                                        回到主页
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* FREE MODE SUCCESS */
                            <div className="flex flex-col gap-2">
                                <button 
                                    onClick={() => startNewGame()} // Winner in Free Mode -> New Game
                                    className="flex items-center justify-center gap-2 w-full py-2 bg-[#5d4037] text-[#f3e5ab] rounded-lg font-bold text-sm hover:bg-[#4e342e] transition-all shadow-lg border-2 border-[#3e2723]"
                                >
                                    <RefreshCw size={16} />
                                    再来一局
                                </button>
                                <button 
                                    onClick={handleBackToMenu}
                                    className="flex items-center justify-center gap-2 w-full py-2 bg-transparent text-[#5d4037] rounded-lg font-bold text-sm hover:bg-[#5d4037]/10 transition-colors border-2 border-[#5d4037]/50"
                                >
                                    <Home size={16} />
                                    返回主菜单
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <div className="text-5xl mb-2 grayscale opacity-80">🐎</div>
                        <h2 className="text-2xl font-bold text-[#b71c1c] mb-2 tracking-widest">闯关失败</h2>
                        
                        {/* Modified: Color is now #8B4513 (Brown) for "你马没了" */}
                        <p className={`mb-6 font-bold px-2 leading-tight ${gameState.message === '你马没了' ? 'text-[#8B4513] text-base' : 'text-amber-900 text-sm'}`}>
                            {gameState.message}
                        </p>

                        {gameState.gameMode === 'FREE' ? (
                            /* FREE MODE FAILURE: 3 Vertical Buttons */
                            <div className="flex flex-col items-center w-full gap-3">
                                {/* 1. Retry Same Layout */}
                                <button 
                                    onClick={retryGame}
                                    className="w-[80%] py-3 bg-[#5d4037] text-[#f3e5ab] rounded-lg font-bold text-sm hover:bg-[#4e342e] transition-all shadow-md border-2 border-[#3e2723]"
                                >
                                    布局不变，愈战愈勇
                                </button>

                                {/* 2. New Layout */}
                                <button 
                                    onClick={() => startNewGame()}
                                    className="w-[80%] py-3 bg-[#8d6e63] text-[#f3e5ab] rounded-lg font-bold text-sm hover:bg-[#6d4c41] transition-all shadow-md border-2 border-[#6d4c41]"
                                >
                                    换个思路，刷新棋盘
                                </button>

                                {/* 3. Home */}
                                <button 
                                    onClick={handleBackToMenu}
                                    className="w-[80%] py-3 bg-transparent text-[#5d4037] rounded-lg font-bold text-sm hover:bg-[#5d4037]/10 transition-colors border-2 border-[#5d4037]/50"
                                >
                                    回到主页
                                </button>
                            </div>
                        ) : (
                            /* CHALLENGE MODE FAILURE: Keep Simple or Default */
                            <div className="flex flex-col gap-2">
                                <div className="flex gap-2">
                                    <button 
                                        onClick={retryGame}
                                        className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#5d4037] text-[#f3e5ab] rounded-lg font-bold text-sm hover:bg-[#4e342e] transition-all shadow-md"
                                    >
                                        <RotateCcw size={16} />
                                        重试
                                    </button>
                                </div>

                                <button 
                                    onClick={handleBackToMenu}
                                    className="flex items-center justify-center gap-2 w-full py-2 bg-transparent text-[#5d4037] rounded-lg font-bold text-sm hover:bg-[#5d4037]/10 transition-colors border-2 border-[#5d4037]/50"
                                >
                                    <Home size={16} />
                                    主页
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
          </div>
      )}
    </div>
  );
};

export default App;