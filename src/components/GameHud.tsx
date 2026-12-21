import React from 'react';
import { HudSnapshot } from '../game/types';
import { PauseIcon, RestartIcon, SoundIcon, VitalityGem } from './TitleEmblem';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onTogglePause,
  onRestart,
}) => {
  const isVisible = hud.mode !== 'title';
  if (!isVisible) return null;

  const activeEffects: Array<{ key: string; glyph: string; label: string; value: string; color: string }> = [];
  if (hud.timers.expand > 0) {
    activeEffects.push({
      key: 'expand',
      glyph: '↔',
      label: '寬板',
      value: `${hud.timers.expand}s`,
      color: '#62C9A2',
    });
  }
  if (hud.timers.pierce > 0) {
    activeEffects.push({
      key: 'pierce',
      glyph: '⚡',
      label: '貫穿',
      value: `${hud.timers.pierce}s`,
      color: '#F58569',
    });
  }
  if (hud.timers.slow > 0) {
    activeEffects.push({
      key: 'slow',
      glyph: '◷',
      label: '緩速',
      value: `${hud.timers.slow}s`,
      color: '#7DB2F2',
    });
  }
  if (hud.shieldActive) {
    activeEffects.push({
      key: 'shield',
      glyph: '⛨',
      label: '護盾',
      value: '備妥',
      color: '#E5C687',
    });
  }

  return (
    <div
      className="w-full max-w-[1040px] mx-auto px-3 sm:px-5 pt-2 pb-1.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 shrink-0"
      data-testid="game-hud"
    >
      {/* Top row on mobile (Left + Right), Left cluster on desktop */}
      <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-5 min-w-0">
        {/* Left Cluster: Score, Best & Live Combo */}
        <div className="flex items-baseline gap-3 sm:gap-5 min-w-0">
          <div className="flex flex-col">
            <span className="text-[10px] tracking-[0.16em] text-[#9BA7BC] font-medium leading-none">
              分數
            </span>
            <span
              className="font-mono-num text-xl sm:text-2xl font-bold text-[#F5F0E6] hud-stroke leading-tight"
              data-testid="hud-score"
            >
              {Math.round(hud.score).toLocaleString()}
            </span>
          </div>

          <div className="hidden sm:flex flex-col">
            <span className="text-[10px] tracking-[0.16em] text-[#7D8A9F] font-medium leading-none">
              最高紀錄
            </span>
            <span className="font-mono-num text-sm font-bold text-[#C9A465] leading-tight mt-0.5">
              {Math.round(hud.bestScore).toLocaleString()}
            </span>
          </div>

          {hud.combo >= 2 && (
            <div className="flex flex-col shrink-0">
              <span className="text-[10px] tracking-[0.16em] text-[#DDA032] font-medium leading-none">
                連擊
              </span>
              <span className="font-mono-num text-base sm:text-lg font-bold text-[#F4C96B] leading-tight">
                ×{hud.combo}
              </span>
            </div>
          )}
        </div>

        {/* Mobile-only Right Cluster: Vitality + Utility Buttons */}
        <div className="flex sm:hidden items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-0.5"
            aria-label={`剩餘生命 ${hud.lives} 顆`}
            data-testid="hud-lives-mobile"
          >
            {Array.from({ length: Math.max(3, hud.lives) }).map((_, idx) => (
              <VitalityGem key={idx} filled={idx < hud.lives} />
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? '開啟音效 (M)' : '靜音 (M)'}
              className="w-8 h-8 rounded-md bg-[#162033] hover:bg-[#1E2C45] border border-[#C9A465]/30 flex items-center justify-center transition-colors cursor-pointer"
            >
              <SoundIcon muted={muted} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label={hud.mode === 'paused' ? '繼續遊戲 (P)' : '暫停遊戲 (P)'}
              className="w-8 h-8 rounded-md bg-[#162033] hover:bg-[#1E2C45] border border-[#C9A465]/30 flex items-center justify-center transition-colors cursor-pointer"
            >
              <PauseIcon paused={hud.mode === 'paused'} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="重新開始 (R)"
              className="w-8 h-8 rounded-md bg-[#162033] hover:bg-[#1E2C45] border border-[#C9A465]/30 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RestartIcon />
            </button>
          </div>
        </div>
      </div>

      {/* Center Cluster (Row 2 on mobile, Center on desktop): Stage Title + Active Effects */}
      <div className="flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-2 sm:gap-0 min-w-0 border-t border-[#1C2840] sm:border-t-0 pt-1 sm:pt-0">
        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#F5F0E6] whitespace-nowrap">
          <span className="font-mono-num text-[#C9A465]">
            第 {hud.stageIndex + 1}/{hud.totalStages} 關
          </span>
          <span aria-hidden="true" className="text-[#56647D]">
            ·
          </span>
          <span>{hud.stageName}</span>
        </div>

        {activeEffects.length > 0 ? (
          <div className="flex items-center gap-2 text-[11px] font-medium whitespace-nowrap">
            {activeEffects.map((ef) => (
              <span key={ef.key} className="inline-flex items-center gap-1" style={{ color: ef.color }}>
                <span aria-hidden="true">{ef.glyph}</span>
                <span>{ef.label}</span>
                <span className="font-mono-num opacity-90">{ef.value}</span>
              </span>
            ))}
          </div>
        ) : (
          <div className="text-[11px] text-[#7D8A9F] font-mono-num sm:mt-0.5 whitespace-nowrap">
            剩餘磚塊 {hud.bricksRemaining}/{hud.bricksTotal}
          </div>
        )}
      </div>

      {/* Desktop Right Cluster: Vitality Sockets + Utility Controls */}
      <div className="hidden sm:flex items-center gap-3 shrink-0">
        <div
          className="flex items-center gap-1"
          aria-label={`剩餘生命 ${hud.lives} 顆`}
          data-testid="hud-lives"
        >
          {Array.from({ length: Math.max(3, hud.lives) }).map((_, idx) => (
            <VitalityGem key={idx} filled={idx < hud.lives} />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? '開啟音效 (M)' : '靜音 (M)'}
            title={muted ? '開啟音效 [M]' : '靜音 [M]'}
            className="w-9 h-9 rounded-md bg-[#162033] hover:bg-[#1E2C45] border border-[#C9A465]/30 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C9A465]"
          >
            <SoundIcon muted={muted} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label={hud.mode === 'paused' ? '繼續遊戲 (P)' : '暫停遊戲 (P)'}
            title={hud.mode === 'paused' ? '繼續遊戲 [P]' : '暫停遊戲 [P]'}
            className="w-9 h-9 rounded-md bg-[#162033] hover:bg-[#1E2C45] border border-[#C9A465]/30 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C9A465]"
          >
            <PauseIcon paused={hud.mode === 'paused'} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="重新開始 (R)"
            title="重新開始 [R]"
            className="w-9 h-9 rounded-md bg-[#162033] hover:bg-[#1E2C45] border border-[#C9A465]/30 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C9A465]"
          >
            <RestartIcon />
          </button>
        </div>
      </div>
    </div>
  );
};
