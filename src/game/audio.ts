import { GameAudioEvent } from './types';

// Pentatonic C-major / D-major warm marimba frequencies for ascending combo hits
const PENTATONIC_HZ = [
  261.63, 293.66, 329.63, 392.0, 440.0,
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66,
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  public playEvents(events: GameAudioEvent[]): void {
    if (this.muted || events.length === 0) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'suspended') return;

    // Limit simultaneous sound events per frame to stay crisp
    const limit = Math.min(events.length, 4);
    for (let i = 0; i < limit; i++) {
      this.playSingle(ctx, events[i], i * 0.015);
    }
  }

  private playSingle(ctx: AudioContext, ev: GameAudioEvent, offset: number): void {
    const now = ctx.currentTime + offset;
    const jitter = 0.96 + Math.random() * 0.08;

    switch (ev.type) {
      case 'paddle': {
        this.tone(ctx, now, 220 * jitter, 170 * jitter, 0.08, 'triangle', 0.14);
        break;
      }
      case 'launch': {
        this.tone(ctx, now, 260, 440, 0.11, 'triangle', 0.14);
        break;
      }
      case 'wall': {
        this.tone(ctx, now, 185 * jitter, 145 * jitter, 0.05, 'sine', 0.07);
        break;
      }
      case 'brick': {
        const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, (ev.combo ?? 1) - 1));
        const freq = PENTATONIC_HZ[idx] * (0.985 + Math.random() * 0.03);
        this.tone(ctx, now, freq, freq * 1.02, 0.13, 'triangle', 0.13);
        this.tone(ctx, now, freq * 2, freq * 1.98, 0.06, 'sine', 0.045);
        break;
      }
      case 'armor': {
        this.tone(ctx, now, 620 * jitter, 410 * jitter, 0.08, 'square', 0.06);
        this.tone(ctx, now, 980 * jitter, 820 * jitter, 0.05, 'triangle', 0.05);
        break;
      }
      case 'blaze': {
        this.tone(ctx, now, 130, 42, 0.28, 'sawtooth', 0.18);
        this.noiseBurst(ctx, now, 0.22, 0.12);
        break;
      }
      case 'powerup': {
        this.tone(ctx, now, 523.25, 523.25, 0.09, 'triangle', 0.12);
        this.tone(ctx, now + 0.07, 659.25, 659.25, 0.1, 'triangle', 0.12);
        this.tone(ctx, now + 0.14, 783.99, 783.99, 0.14, 'triangle', 0.13);
        break;
      }
      case 'shield': {
        this.tone(ctx, now, 340, 680, 0.16, 'sine', 0.15);
        break;
      }
      case 'life_lost': {
        this.tone(ctx, now, 310, 175, 0.22, 'sawtooth', 0.12);
        this.tone(ctx, now + 0.16, 175, 110, 0.26, 'triangle', 0.12);
        break;
      }
      case 'stage_clear': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          this.tone(ctx, now + idx * 0.08, n, n, 0.22, 'triangle', 0.13);
        });
        break;
      }
      case 'victory': {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((n, idx) => {
          this.tone(ctx, now + idx * 0.09, n, n, 0.3, 'triangle', 0.15);
        });
        break;
      }
      case 'gameover': {
        const notes = [392.0, 349.23, 311.13, 261.63];
        notes.forEach((n, idx) => {
          this.tone(ctx, now + idx * 0.12, n, n * 0.98, 0.25, 'triangle', 0.12);
        });
        break;
      }
    }
  }

  private tone(
    ctx: AudioContext,
    startTime: number,
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (Math.abs(endFreq - startFreq) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private noiseBurst(ctx: AudioContext, startTime: number, duration: number, volume: number): void {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, startTime);
    filter.frequency.exponentialRampToValueAtTime(180, startTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
  }
}

export const soundEngine = new SoundEngine();
