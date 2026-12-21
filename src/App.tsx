import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { soundEngine } from './game/audio';
import {
  createInitialWorld,
  extractHudSnapshot,
  resetToTitleAttract,
  startNewGame,
  stepWorld,
} from './game/engine';
import { renderGameWorld } from './game/renderer';
import {
  DifficultyId,
  GameWorld,
  HudSnapshot,
  InputState,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './game/types';

const BEST_SCORE_STORAGE_KEY = 'kiln_breaker_best_score_v1';

function loadSavedBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(Math.round(score)));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function shouldAutoStart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

function hudChanged(a: HudSnapshot, b: HudSnapshot): boolean {
  return (
    a.mode !== b.mode ||
    a.score !== b.score ||
    a.bestScore !== b.bestScore ||
    a.lives !== b.lives ||
    a.stageIndex !== b.stageIndex ||
    a.combo !== b.combo ||
    a.bricksRemaining !== b.bricksRemaining ||
    a.shieldActive !== b.shieldActive ||
    a.difficulty !== b.difficulty ||
    a.hasDockedBall !== b.hasDockedBall ||
    a.timers.expand !== b.timers.expand ||
    a.timers.pierce !== b.timers.pierce ||
    a.timers.slow !== b.timers.slow
  );
}

export default function App() {
  const worldRef = useRef<GameWorld | null>(null);
  if (!worldRef.current) {
    const initialBest = typeof window !== 'undefined' ? loadSavedBestScore() : 0;
    const w = createInitialWorld(initialBest, 'standard');
    if (shouldAutoStart()) {
      startNewGame(w, 'standard');
    }
    worldRef.current = w;
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRectRef = useRef<DOMRect | null>(null);
  const lastSavedBestRef = useRef<number>(worldRef.current.bestScore);
  const lastHudRef = useRef<HudSnapshot>(extractHudSnapshot(worldRef.current));

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    pointerActive: false,
    pointerX: WORLD_WIDTH * 0.5,
    launchJustPressed: false,
  });

  const [hud, setHud] = useState<HudSnapshot>(() => lastHudRef.current);
  const [muted, setMuted] = useState<boolean>(false);

  const syncHudImmediate = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    const next = extractHudSnapshot(world);
    document.body.dataset.state = next.bodyState;
    lastHudRef.current = next;
    setHud(next);
  }, []);

  const clearInputs = useCallback(() => {
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.pointerActive = false;
    inputRef.current.launchJustPressed = false;
  }, []);

  const handleStart = useCallback(
    (difficulty: DifficultyId) => {
      const world = worldRef.current;
      if (!world) return;
      soundEngine.unlock();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      clearInputs();
      startNewGame(world, difficulty);
      syncHudImmediate();
    },
    [clearInputs, syncHudImmediate]
  );

  const handleSelectDifficulty = useCallback(
    (difficulty: DifficultyId) => {
      const world = worldRef.current;
      if (!world || world.mode !== 'title') return;
      world.difficulty = difficulty;
      syncHudImmediate();
    },
    [syncHudImmediate]
  );

  const handleTogglePause = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    if (world.mode === 'playing') {
      world.mode = 'paused';
      clearInputs();
      syncHudImmediate();
    } else if (world.mode === 'paused') {
      world.mode = 'playing';
      clearInputs();
      syncHudImmediate();
    }
  }, [clearInputs, syncHudImmediate]);

  const handleResume = useCallback(() => {
    const world = worldRef.current;
    if (!world || world.mode !== 'paused') return;
    soundEngine.unlock();
    clearInputs();
    world.mode = 'playing';
    syncHudImmediate();
  }, [clearInputs, syncHudImmediate]);

  const handleRestart = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    soundEngine.unlock();
    clearInputs();
    startNewGame(world, world.difficulty);
    syncHudImmediate();
  }, [clearInputs, syncHudImmediate]);

  const handleReturnTitle = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;
    clearInputs();
    resetToTitleAttract(world);
    syncHudImmediate();
  }, [clearInputs, syncHudImmediate]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.unlock();
    }
  }, []);

  // Store latest handlers in refs so the single-mount simulation & listeners never tear down
  const handlersRef = useRef({
    handleStart,
    handleTogglePause,
    handleRestart,
    handleToggleMute,
    clearInputs,
  });
  handlersRef.current = {
    handleStart,
    handleTogglePause,
    handleRestart,
    handleToggleMute,
    clearInputs,
  };

  // Single mount: canvas DPI sizing, ResizeObserver, input listeners, and 60fps loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = arenaContainerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    document.body.dataset.state = lastHudRef.current.bodyState;

    let needsStaticPaint = true;

    const updateCanvasMetrics = () => {
      const rect = container.getBoundingClientRect();
      const aspect = WORLD_WIDTH / WORLD_HEIGHT;
      const availW = Math.max(240, rect.width);
      const availH = Math.max(220, rect.height);

      let drawW = availW;
      let drawH = drawW / aspect;
      if (drawH > availH) {
        drawH = availH;
        drawW = drawH * aspect;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${Math.floor(drawW)}px`;
      canvas.style.height = `${Math.floor(drawH)}px`;
      canvas.width = Math.round(WORLD_WIDTH * dpr);
      canvas.height = Math.round(WORLD_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvasRectRef.current = canvas.getBoundingClientRect();
      needsStaticPaint = true;
      if (worldRef.current) {
        renderGameWorld(ctx, worldRef.current, performance.now() / 1000);
        needsStaticPaint = false;
      }
    };

    updateCanvasMetrics();
    const resizeObserver = new ResizeObserver(() => {
      updateCanvasMetrics();
    });
    resizeObserver.observe(container);
    window.addEventListener('resize', updateCanvasMetrics);

    const screenToWorldX = (clientX: number): number => {
      const rect = canvas.getBoundingClientRect();
      canvasRectRef.current = rect;
      if (rect.width <= 0) return WORLD_WIDTH * 0.5;
      const norm = (clientX - rect.left) / rect.width;
      return Math.max(0, Math.min(WORLD_WIDTH, norm * WORLD_WIDTH));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const world = worldRef.current;
      if (!world) return;

      const code = e.code;

      if (world.mode === 'title') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          handlersRef.current.handleStart(world.difficulty);
        }
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        handlersRef.current.handleToggleMute();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (world.mode === 'playing' || world.mode === 'paused') {
          e.preventDefault();
          handlersRef.current.handleTogglePause();
        }
        return;
      }

      if (code === 'KeyR' && (world.mode === 'playing' || world.mode === 'paused' || world.mode === 'gameover' || world.mode === 'victory')) {
        e.preventDefault();
        handlersRef.current.handleRestart();
        return;
      }

      if (world.mode === 'playing') {
        if (code === 'ArrowLeft' || code === 'KeyA') {
          e.preventDefault();
          inputRef.current.left = true;
          inputRef.current.pointerActive = false;
        } else if (code === 'ArrowRight' || code === 'KeyD') {
          e.preventDefault();
          inputRef.current.right = true;
          inputRef.current.pointerActive = false;
        } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
          e.preventDefault();
          soundEngine.unlock();
          if (!e.repeat) {
            inputRef.current.launchJustPressed = true;
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const world = worldRef.current;
      if (!world || world.mode !== 'playing') return;
      inputRef.current.pointerActive = true;
      inputRef.current.pointerX = screenToWorldX(e.clientX);
    };

    const onPointerDown = (e: PointerEvent) => {
      const world = worldRef.current;
      if (!world || world.mode !== 'playing') return;
      // Ignore clicks on HUD buttons
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button')) return;
      soundEngine.unlock();
      inputRef.current.pointerActive = true;
      inputRef.current.pointerX = screenToWorldX(e.clientX);
      inputRef.current.launchJustPressed = true;
    };

    const onWindowBlur = () => {
      handlersRef.current.clearInputs();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        handlersRef.current.clearInputs();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    let rafId = 0;
    let lastTime = performance.now();
    let prevRenderedMode = worldRef.current?.mode ?? 'title';

    const hasActiveEffects = (world: GameWorld): boolean => {
      if (world.shakeTrauma > 0.001 || world.paddle.hitRecoil > 0.01) return true;
      for (let i = 0; i < world.particles.length; i++) {
        if (world.particles[i].active) return true;
      }
      for (let i = 0; i < world.shockwaves.length; i++) {
        if (world.shockwaves[i].active) return true;
      }
      for (let i = 0; i < world.popups.length; i++) {
        if (world.popups[i].active) return true;
      }
      return false;
    };

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const world = worldRef.current;
      if (world) {
        const audioEvents = stepWorld(world, rawDt, inputRef.current);
        inputRef.current.launchJustPressed = false;

        if (audioEvents.length > 0) {
          soundEngine.playEvents(audioEvents);
        }

        if (world.bestScore > lastSavedBestRef.current) {
          lastSavedBestRef.current = world.bestScore;
          saveBestScore(world.bestScore);
        }

        const isSettledStatic =
          (world.mode === 'paused' || world.mode === 'gameover' || world.mode === 'victory') &&
          !hasActiveEffects(world);

        if (world.mode !== prevRenderedMode) {
          needsStaticPaint = true;
          prevRenderedMode = world.mode;
        }

        if (!isSettledStatic || needsStaticPaint) {
          renderGameWorld(ctx, world, now / 1000);
          needsStaticPaint = false;
        }

        const nextHud = extractHudSnapshot(world);
        if (hudChanged(lastHudRef.current, nextHud)) {
          document.body.dataset.state = nextHud.bodyState;
          lastHudRef.current = nextHud;
          setHud(nextHud);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateCanvasMetrics);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <main className="w-screen h-[100dvh] bg-[#0B111E] flex flex-col items-center justify-between overflow-hidden select-none">
      <GameHud
        hud={hud}
        muted={muted}
        onToggleMute={handleToggleMute}
        onTogglePause={handleTogglePause}
        onRestart={handleRestart}
      />

      {/* Isolated Canvas Container */}
      <div
        ref={arenaContainerRef}
        className="flex-1 w-full min-h-0 flex items-center justify-center px-2 pb-2 sm:px-4 sm:pb-3"
      >
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          aria-label="琉璃破磚遊戲畫布"
          className="block rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
        />
      </div>

      {/* Mobile thumb-drag safe strip when playing so fingers don't hide the paddle */}
      {hud.mode === 'playing' && (
        <div className="sm:hidden w-full pb-3 pt-1 text-center text-[11px] text-[#7D8A9F] shrink-0">
          左右滑動控制擋板 · 點擊畫面發球
        </div>
      )}

      <GameModals
        hud={hud}
        onStart={handleStart}
        onSelectDifficulty={handleSelectDifficulty}
        onResume={handleResume}
        onRestart={handleRestart}
        onReturnTitle={handleReturnTitle}
      />
    </main>
  );
}
