import React from 'react';
import { DifficultyId, HudSnapshot } from '../game/types';
import { TitleEmblem } from './TitleEmblem';

interface GameModalsProps {
  hud: HudSnapshot;
  onStart: (difficulty: DifficultyId) => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  onStart,
  onSelectDifficulty,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  // Title overlay anchored cleanly over calm lower negative space so live brick formation shines above
  if (hud.mode === 'title') {
    return (
      <div
        className="fixed inset-0 pointer-events-none flex flex-col justify-between items-center px-4 py-6 sm:py-8"
        data-testid="title-overlay"
      >
        {/* Top quiet high-score readout if player has a record */}
        <div className="h-6 flex items-center justify-center">
          {hud.bestScore > 0 && (
            <div className="text-xs sm:text-sm text-[#C9A465] font-medium tracking-wider hud-stroke">
              最高紀錄{' '}
              <span className="font-mono-num text-[#F5F0E6] font-bold">
                {Math.round(hud.bestScore).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Center-lower emblem + single clear CTA + difficulty toggle */}
        <div className="pointer-events-auto flex flex-col items-center mt-16 sm:mt-24 animate-modal-enter">
          <TitleEmblem />

          {/* Interactive difficulty selector */}
          <div
            className="mt-7 inline-flex items-center p-1 rounded-lg bg-[#0D1424]/95 border border-[#C9A465]/30"
            role="group"
            aria-label="難度選擇"
          >
            <button
              type="button"
              onClick={() => onSelectDifficulty('standard')}
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                hud.difficulty === 'standard'
                  ? 'bg-[#C9A465] text-[#0B111E]'
                  : 'text-[#B8C2D4] hover:text-[#F5F0E6]'
              }`}
            >
              標準模式
            </button>
            <button
              type="button"
              onClick={() => onSelectDifficulty('challenge')}
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                hud.difficulty === 'challenge'
                  ? 'bg-[#D95D48] text-[#F5F0E6]'
                  : 'text-[#B8C2D4] hover:text-[#F5F0E6]'
              }`}
            >
              高速挑戰
            </button>
          </div>

          {/* Primary Start CTA */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart(hud.difficulty);
            }}
            className="mt-5 px-10 py-3.5 rounded-lg bg-[#C9A465] hover:bg-[#DAB97D] active:scale-[0.98] text-[#0B111E] font-display font-bold text-lg tracking-[0.12em] shadow-[0_10px_28px_rgba(0,0,0,0.45)] border border-[#F2DCAB] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4C96B]"
          >
            開始遊戲
          </button>
        </div>

        {/* Bottom flat borderless control hint */}
        <p className="text-xs sm:text-sm text-[#9BA7BC] tracking-wide text-center hud-stroke">
          滑鼠或方向鍵移動 · 空白鍵發球 · P 暫停 · M 靜音
        </p>
      </div>
    );
  }

  // Stage Clear brief celebratory banner (non-blocking pointer-events-none)
  if (hud.mode === 'stage_clear') {
    return (
      <div
        className="fixed inset-0 pointer-events-none flex items-center justify-center px-4"
        data-testid="stage-clear-banner"
      >
        <div className="px-8 py-5 rounded-xl bg-[#10192B]/95 border border-[#C9A465]/60 shadow-[0_18px_40px_rgba(0,0,0,0.6)] text-center animate-modal-enter">
          <div className="text-xs tracking-[0.24em] text-[#C9A465] font-semibold">
            第 {hud.stageIndex + 1} 關突破
          </div>
          <div className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F5F0E6]">
            {hud.stageName} · 淨空
          </div>
          <div className="mt-1.5 text-sm text-[#A5B1C6]">
            {hud.stageIndex + 1 < hud.totalStages ? '即將進入下一陣型…' : '全五關制霸完成！'}
          </div>
        </div>
      </div>
    );
  }

  // Pause Modal
  if (hud.mode === 'paused') {
    return (
      <div
        className="fixed inset-0 bg-[#070B14]/70 flex items-center justify-center px-4 z-20"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-modal-title"
        data-testid="pause-modal"
      >
        <div className="w-full max-w-sm rounded-xl bg-[#111A2C] border border-[#C9A465]/40 shadow-[0_24px_60px_rgba(0,0,0,0.65)] p-6 text-center animate-modal-enter">
          <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-[#F5F0E6] tracking-wide">
            遊戲暫停
          </h2>
          <p className="mt-1 text-sm text-[#9BA7BC]">
            第 {hud.stageIndex + 1} 關 · {hud.stageName}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 text-left">
            <div className="p-3 rounded-lg bg-[#0B1220] border border-[#24314A]">
              <div className="text-[11px] text-[#8B98AF]">目前分數</div>
              <div className="font-mono-num text-lg font-bold text-[#F5F0E6] mt-0.5">
                {Math.round(hud.score).toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B1220] border border-[#24314A]">
              <div className="text-[11px] text-[#8B98AF]">最高連擊</div>
              <div className="font-mono-num text-lg font-bold text-[#F4C96B] mt-0.5">
                ×{hud.maxCombo}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResume();
              }}
              className="w-full py-2.5 px-4 rounded-lg bg-[#C9A465] hover:bg-[#DAB97D] text-[#0B111E] font-bold text-base transition-colors cursor-pointer whitespace-nowrap"
            >
              繼續遊戲
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="py-2.5 px-4 rounded-lg bg-[#1A263C] hover:bg-[#233350] text-[#F5F0E6] border border-[#31415F] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                重新開始
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onReturnTitle();
                }}
                className="py-2.5 px-4 rounded-lg bg-[#1A263C] hover:bg-[#233350] text-[#CBD5E1] border border-[#31415F] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                返回標題
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Victory or Game Over Modal
  if (hud.mode === 'victory' || hud.mode === 'gameover') {
    const isVictory = hud.mode === 'victory';
    const summary = hud.summary;
    const score = summary?.score ?? hud.score;
    const best = summary?.bestScore ?? hud.bestScore;
    const stageNum = summary?.stageNumber ?? hud.stageIndex + 1;
    const totalStages = summary?.totalStages ?? hud.totalStages;
    const maxCombo = summary?.maxCombo ?? hud.maxCombo;
    const bricksBroken = summary?.bricksBroken ?? 0;
    const elapsed = summary?.elapsedSeconds ?? 0;

    return (
      <div
        className="fixed inset-0 bg-[#070B14]/76 flex items-center justify-center px-4 z-20"
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-modal-title"
        data-testid={isVictory ? 'victory-modal' : 'gameover-modal'}
      >
        <div className="w-full max-w-md rounded-xl bg-[#111A2C] border border-[#C9A465]/45 shadow-[0_24px_60px_rgba(0,0,0,0.7)] p-6 sm:p-7 text-center animate-modal-enter">
          <div
            className={`text-xs tracking-[0.22em] font-semibold ${
              isVictory ? 'text-[#62C9A2]' : 'text-[#E25B45]'
            }`}
          >
            {isVictory ? '五境全破 · 琉璃大師' : `止步第 ${stageNum} / ${totalStages} 關`}
          </div>

          <h2 id="end-modal-title" className="mt-1.5 font-display text-3xl font-bold text-[#F5F0E6]">
            {isVictory ? '全關卡制霸！' : '遊戲結束'}
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-2.5 text-left">
            <div className="p-3 rounded-lg bg-[#0B1220] border border-[#24314A]">
              <div className="text-[11px] text-[#8B98AF]">最終分數</div>
              <div className="font-mono-num text-lg font-bold text-[#F5F0E6] mt-0.5">
                {Math.round(score).toLocaleString()}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#0B1220] border border-[#24314A]">
              <div className="text-[11px] text-[#8B98AF]">最高紀錄</div>
              <div className="font-mono-num text-lg font-bold text-[#C9A465] mt-0.5">
                {Math.round(best).toLocaleString()}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#0B1220] border border-[#24314A]">
              <div className="text-[11px] text-[#8B98AF]">
                {isVictory ? '通關耗時' : '最高連擊'}
              </div>
              <div className="font-mono-num text-lg font-bold text-[#F4C96B] mt-0.5">
                {isVictory ? formatTime(elapsed) : `×${maxCombo}`}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-center gap-3 text-xs text-[#9BA7BC]">
            <span>擊碎磚塊 {bricksBroken} 塊</span>
            <span aria-hidden="true">·</span>
            <span>最高連擊 ×{maxCombo}</span>
            <span aria-hidden="true">·</span>
            <span>用時 {formatTime(elapsed)}</span>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="flex-1 py-3 px-5 rounded-lg bg-[#C9A465] hover:bg-[#DAB97D] text-[#0B111E] font-bold text-base transition-colors cursor-pointer whitespace-nowrap"
            >
              再玩一次
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onReturnTitle();
              }}
              className="sm:w-32 py-3 px-4 rounded-lg bg-[#1A263C] hover:bg-[#233350] text-[#CBD5E1] border border-[#31415F] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              返回標題
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
