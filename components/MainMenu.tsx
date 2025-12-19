import React, { useState } from 'react';
import { Difficulty } from '../types';
import { Scroll, Swords, Star, Lock } from 'lucide-react';
import { getLevels } from '../services/chessLogic';

interface MainMenuProps {
  onStartGame: (difficulty: Difficulty) => void;
  onStartLevel: (levelId: number) => void;
}

const MainMenu: React.FC<MainMenuProps> = ({ onStartGame, onStartLevel }) => {
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [showLevelSelect, setShowLevelSelect] = useState(false);

  const levels = getLevels();

  const difficultyOptions: { id: Difficulty; label: string; desc: string; color: string }[] = [
    { id: 'EASY', label: '简单', desc: '敌军稀少 • 兵卒演练', color: 'bg-green-700' },
    { id: 'NORMAL', label: '普通', desc: '标准布防 • 突破防线', color: 'bg-blue-700' },
    { id: 'HARD', label: '困难', desc: '重兵把守 • 十面埋伏', color: 'bg-orange-700' },
    { id: 'INFERNO', label: '炼狱', desc: '绝境求生 • 极限挑战', color: 'bg-red-800' },
  ];

  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-8 text-amber-900 relative bg-[#f3e5ab] font-sans overflow-y-auto">
      
      {/* Background decoration */}
      <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center overflow-hidden">
        <div className="text-[400px] font-bold text-[#5d4037] select-none rotate-12 transform translate-y-20">卒</div>
        <div className="absolute top-20 left-20 text-[200px] font-bold text-[#5d4037] select-none -rotate-12 opacity-50">車</div>
        <div className="absolute bottom-20 right-20 text-[200px] font-bold text-[#5d4037] select-none rotate-6 opacity-50">炮</div>
      </div>

      <div className="z-10 flex flex-col items-center w-full max-w-lg">
        {/* Game Title & Rules */}
        <div className="mb-10 p-6 border-y-4 border-[#5d4037] w-full text-center bg-[#f3e5ab]/80 backdrop-blur-sm shadow-sm">
            <h1 className="text-6xl sm:text-7xl font-bold tracking-[0.1em] text-[#5d4037] drop-shadow-lg whitespace-nowrap">
            小马过河
            </h1>
            <div className="text-xl sm:text-2xl font-bold text-[#5d4037] mt-3 tracking-widest">
            小马越过楚河即为胜利
            </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-col gap-8 w-full max-w-sm mt-2">
            <button
            onClick={() => setShowDifficultySelect(true)}
            className="group relative flex items-center justify-center gap-4 py-6 bg-[#8d6e63] text-[#f3e5ab] rounded-2xl shadow-[0_10px_20px_rgba(93,64,55,0.4)] border-4 border-[#5d4037] hover:bg-[#6d4c41] hover:scale-110 hover:-translate-y-2 transition-all duration-300 overflow-hidden"
            >
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            <Scroll size={32} className="group-hover:rotate-12 transition-transform" />
            <span className="text-3xl font-bold tracking-widest">自由模式</span>
            </button>

            <button
            onClick={() => setShowLevelSelect(true)}
            className="group relative flex items-center justify-center gap-4 py-6 bg-[#4e342e] text-[#f3e5ab] rounded-2xl shadow-[0_10px_20px_rgba(62,39,35,0.4)] border-4 border-[#3e2723] hover:bg-[#3e2723] hover:scale-105 transition-all duration-300"
            >
            <Swords size={32} />
            <span className="text-3xl font-bold tracking-widest">挑战模式</span>
            </button>
        </div>
      </div>

      {/* Difficulty Modal */}
      {showDifficultySelect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md animate-fade-in px-4">
          <div className="bg-[#f3e5ab] p-8 rounded-3xl shadow-2xl border-[6px] border-[#5d4037] max-w-md w-full relative">
            <h2 className="text-4xl font-bold text-center text-[#5d4037] mb-8 tracking-widest border-b-2 border-[#5d4037]/20 pb-4">
                选择难度
            </h2>
            
            <div className="grid gap-4">
              {difficultyOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onStartGame(opt.id)}
                  className={`${opt.color} text-[#f3e5ab] p-5 rounded-xl shadow-lg hover:shadow-2xl hover:brightness-110 hover:scale-[1.03] transition-all flex flex-col items-center border-2 border-black/20 group`}
                >
                  <span className="text-2xl font-bold tracking-widest group-hover:tracking-[0.2em] transition-all">{opt.label}</span>
                  <span className="text-sm opacity-90 mt-1 font-bold">{opt.desc}</span>
                </button>
              ))}
            </div>

            <button 
              onClick={() => setShowDifficultySelect(false)}
              className="mt-8 w-full py-3 text-[#5d4037] hover:bg-[#5d4037] hover:text-[#f3e5ab] rounded-xl font-bold text-lg transition-colors border-2 border-[#5d4037]"
            >
              返回主菜单
            </button>
          </div>
        </div>
      )}

      {/* Level Selection Modal */}
      {showLevelSelect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md animate-fade-in px-4">
          <div className="bg-[#f3e5ab] p-8 rounded-3xl shadow-2xl border-[6px] border-[#5d4037] max-w-md w-full relative">
            <h2 className="text-4xl font-bold text-center text-[#5d4037] mb-8 tracking-widest border-b-2 border-[#5d4037]/20 pb-4">
                关卡选择
            </h2>
            
            <div className="grid grid-cols-2 gap-4">
              {levels.map((lvl) => (
                <button
                  key={lvl.id}
                  onClick={() => onStartLevel(lvl.id)}
                  className="bg-[#5d4037] text-[#f3e5ab] p-5 rounded-xl shadow-lg hover:shadow-2xl hover:bg-[#4e342e] transition-all flex flex-col items-center border-2 border-[#3e2723] group relative overflow-hidden"
                >
                  <div className="absolute top-2 right-2 opacity-20"><Star size={24} /></div>
                  <span className="text-2xl font-bold tracking-widest mb-2">第{lvl.id}关</span>
                  <span className="text-xs text-center opacity-80 font-bold line-clamp-2">{lvl.objective.description.split('，')[0]}</span>
                </button>
              ))}
            </div>

            <button 
              onClick={() => setShowLevelSelect(false)}
              className="mt-8 w-full py-3 text-[#5d4037] hover:bg-[#5d4037] hover:text-[#f3e5ab] rounded-xl font-bold text-lg transition-colors border-2 border-[#5d4037]"
            >
              返回主菜单
            </button>
          </div>
        </div>
      )}

      <div className="absolute bottom-8 text-sm text-[#5d4037]/60 font-bold tracking-widest text-center w-full">
        运筹帷幄之中 • 决胜千里之外
      </div>
    </div>
  );
};

export default MainMenu;