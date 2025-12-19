import React, { useState } from 'react';
import { RefreshCcw, HelpCircle, Trophy, Skull, Home, ChevronRight } from 'lucide-react';
import { LevelObjective, GameMode, Difficulty } from '../types';

interface GameControlsProps {
  moveCount: number;
  status: 'PLAYING' | 'WON' | 'LOST';
  message: string;
  onReset: () => void;
  onGetHint: () => Promise<string>;
  gameMode: GameMode;
  levelId?: number;
  objective?: LevelObjective;
  difficulty?: Difficulty;
  onBackToMenu: () => void;
}

const GameControls: React.FC<GameControlsProps> = ({
  moveCount,
  status,
  message,
  onReset,
  onGetHint,
  gameMode,
  levelId,
  objective,
  difficulty,
  onBackToMenu
}) => {
  const [hint, setHint] = useState<string | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);

  const handleHint = async () => {
    if (loadingHint) return;
    setLoadingHint(true);
    setHint(null);
    const result = await onGetHint();
    setHint(result);
    setLoadingHint(false);
  };

  const isChallenge = gameMode === 'CHALLENGE';

  // Helper for progress text
  const getProgressText = () => {
    if (!objective) return '';
    const target = objective.type === 'KILL_ALL' ? objective.totalAvailable : objective.targetCount;
    const current = objective.currentCount || 0;
    return `${current}/${target}`;
  };

  const diffLabel = difficulty === 'EASY' ? '简单' : difficulty === 'NORMAL' ? '普通' : difficulty === 'HARD' ? '困难' : '炼狱';

  return (
    <div className="w-full flex flex-col font-sans select-none">
      
      {/* 1. TOP BAR: Navigation & Title (Simplified) */}
      <div className="bg-[#5d4037] text-[#f3e5ab] flex items-center justify-between px-3 py-1.5 h-[36px]">
         <div className="flex items-center gap-3 w-full">
            <button 
                onClick={onBackToMenu}
                className="hover:bg-black/20 rounded p-1 shrink-0"
                title="返回"
            >
                <Home size={16} />
            </button>
            
            {isChallenge ? (
                <div className="flex items-center gap-2">
                    <span className="font-bold text-xs bg-[#3e2723] px-2 py-0.5 rounded text-amber-500">
                        第{levelId}关
                    </span>
                </div>
            ) : (
                <div className="flex items-center gap-2 text-xs font-bold">
                    <span>自由模式</span>
                    <ChevronRight size={12} className="opacity-50"/>
                    <span className={`${difficulty === 'INFERNO' ? 'text-red-400' : 'text-amber-200'}`}>
                        {diffLabel}
                    </span>
                </div>
            )}
         </div>
      </div>

      {/* 2. BOTTOM BAR: Status, Stats Module, & Actions */}
      <div className="w-full px-2 py-1 bg-white/95 backdrop-blur flex items-center justify-between gap-2 h-[42px]">
        
        {/* Status (Left) */}
        <div className={`flex-1 min-w-0 font-bold text-xs sm:text-sm flex items-center gap-1 leading-tight overflow-hidden ${
            status === 'WON' ? 'text-green-800' : 
            status === 'LOST' ? 'text-red-800' : 'text-[#5d4037]'
        }`}>
            {status === 'WON' && <Trophy size={14} className="shrink-0" />}
            {status === 'LOST' && <Skull size={14} className="shrink-0" />}
            <span className="truncate">{message}</span>
        </div>

        {/* Moves & Stats Center Module */}
        <div className="flex items-center gap-3 shrink-0">
            
            {isChallenge ? (
                // Challenge Mode: Integrated Dark Module
                <div className="flex items-center gap-2 px-2 py-0.5 bg-[#2C3E50] rounded shadow-sm border border-slate-600">
                  {/* Left: Steps */}
                  <span className="text-white font-bold text-xs whitespace-nowrap">
                    步数: {moveCount}
                  </span>
                  {/* Right: Objective + Progress */}
                  <div className="flex items-center px-1.5 py-0.5 rounded border border-[#FFD700] bg-black/30">
                    <span className="text-[10px] font-bold text-[#FFD700] drop-shadow-[0_0_1px_#FF0000] tracking-wide whitespace-nowrap">
                       当前目标：{objective?.description} | 进度: {getProgressText()}
                    </span>
                  </div>
                </div>
            ) : (
                // Free Mode: Classic Vertical Moves
                <div className="flex flex-col items-center leading-none px-2 border-l border-amber-200/50">
                    <span className="text-xs font-extrabold text-[#5d4037]">{moveCount}</span>
                    <span className="text-[8px] text-amber-800/60 font-bold uppercase hidden sm:inline-block">Moves</span>
                </div>
            )}

            {/* Buttons (Right) */}
            <div className="flex gap-1 ml-1">
                {status === 'PLAYING' && (
                    <button 
                    onClick={handleHint}
                    disabled={loadingHint}
                    className="p-1.5 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 border border-blue-200"
                    >
                    <HelpCircle size={16} />
                    </button>
                )}
                <button 
                    onClick={onReset}
                    className="flex items-center gap-1 px-2 py-1.5 bg-[#5d4037] text-white rounded hover:bg-[#4e342e] font-bold text-xs"
                >
                    <RefreshCcw size={14} />
                    <span className="hidden sm:inline">{status === 'PLAYING' ? '重置' : '新局'}</span>
                </button>
            </div>
        </div>

      </div>

      {hint && (
        <div className="absolute top-[80px] left-2 right-2 p-2 bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium rounded shadow-lg text-center animate-fade-in z-50">
          {hint}
        </div>
      )}
    </div>
  );
};

export default GameControls;