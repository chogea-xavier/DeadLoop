import type { TrackId } from './types';

interface TrackPreset {
  id: TrackId;
  label: string;
  bpm: number;
  rootMidi: number;
  scale: number[];
  pattern: number[];
  bassPattern: number[];
  filterCutoff: number;
}

export const TRACK_PRESETS: TrackPreset[] = [
  {
    id: 'fsociety',
    label: '01. Dead Loop Drone',
    bpm: 108,
    rootMidi: 36, // C2
    scale: [0, 2, 3, 7, 8, 10, 12],
    pattern: [0, 3, 2, 4, 0, 5, 3, 2],
    bassPattern: [0, 0, 0, 0, -4, -4, -2, -2],
    filterCutoff: 640,
  },
  {
    id: 'ctos',
    label: '02. Grid Pulse',
    bpm: 118,
    rootMidi: 38, // D2
    scale: [0, 3, 5, 7, 10, 12, 15],
    pattern: [0, 2, 4, 3, 5, 2, 1, 4],
    bassPattern: [0, 0, 3, 3, -2, -2, -5, -5],
    filterCutoff: 880,
  },
  {
    id: 'vicenoir',
    label: '03. Vice Keygen',
    bpm: 112,
    rootMidi: 33, // A1
    scale: [0, 2, 3, 7, 10, 12, 14],
    pattern: [0, 4, 3, 6, 2, 4, 1, 3],
    bassPattern: [0, 0, -4, -4, -2, -2, -5, -5],
    filterCutoff: 760,
  },
  {
    id: 'lockdown',
    label: '04. Trace Lockdown',
    bpm: 132,
    rootMidi: 35, // B1
    scale: [0, 1, 3, 6, 7, 10, 12],
    pattern: [0, 1, 3, 2, 4, 1, 5, 3],
    bassPattern: [0, 0, 1, 0, -2, -2, -5, -1],
    filterCutoff: 1100,
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;

  public musicEnabled = false;
  public sfxEnabled = true;
  public volume = 0.42;
  public currentTrack: TrackId = 'fsociety';
  public traceIntensity = 0; // 0..1

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.65;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public setTraceIntensity(tracePercent: number) {
    this.traceIntensity = Math.max(0, Math.min(1, tracePercent / 100));
  }

  public setTrack(id: TrackId) {
    this.currentTrack = id;
    if (this.musicEnabled) {
      this.stopMusicLoop();
      this.startMusicLoop();
    }
  }

  public toggleMusic(): boolean {
    if (this.musicEnabled) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  public toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.playChime('ui');
    return this.sfxEnabled;
  }

  public startMusic() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    this.musicEnabled = true;

    if (!this.droneOsc) {
      const preset = this.getPreset();
      this.droneOsc = ctx.createOscillator();
      this.droneOsc.type = 'sawtooth';
      this.droneOsc.frequency.value = midiToFreq(preset.rootMidi - 12);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 135;

      this.droneGain = ctx.createGain();
      this.droneGain.gain.value = 0.14;

      this.droneOsc.connect(lp);
      lp.connect(this.droneGain);
      this.droneGain.connect(this.musicGain);
      this.droneOsc.start();
    }

    this.startMusicLoop();
  }

  public stopMusic() {
    this.musicEnabled = false;
    this.stopMusicLoop();
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
        this.droneOsc.disconnect();
      } catch {
        // ignore already stopped
      }
      this.droneOsc = null;
      this.droneGain = null;
    }
  }

  private getPreset(): TrackPreset {
    return TRACK_PRESETS.find((t) => t.id === this.currentTrack) ?? TRACK_PRESETS[0];
  }

  private startMusicLoop() {
    this.stopMusicLoop();
    const preset = this.getPreset();
    const stepMs = (60 / preset.bpm / 2) * 1000; // eighth notes

    if (this.droneOsc && this.ctx) {
      this.droneOsc.frequency.setTargetAtTime(
        midiToFreq(preset.rootMidi - 12),
        this.ctx.currentTime,
        0.15
      );
    }

    this.timer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      this.scheduleStep();
    }, stepMs);
  }

  private stopMusicLoop() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private scheduleStep() {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const preset = this.getPreset();
    const now = ctx.currentTime;
    const idx = this.step % preset.pattern.length;
    const barIdx = Math.floor(this.step / 8) % preset.bassPattern.length;

    // Mac Quayle inspired pulsing analog arp
    const scaleDeg = preset.pattern[idx];
    const midi = preset.rootMidi + 12 + preset.scale[scaleDeg % preset.scale.length] + (this.step % 16 >= 8 ? 12 : 0);

    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const dynamicCutoff = preset.filterCutoff + this.traceIntensity * 950;
    filter.frequency.setValueAtTime(dynamicCutoff, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.19);
    filter.Q.value = 3.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.26);

    // Sub bass pulse every quarter note
    if (this.step % 2 === 0) {
      const bassOffset = preset.bassPattern[barIdx];
      const bassOsc = ctx.createOscillator();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(midiToFreq(preset.rootMidi + bassOffset), now);

      const bassEnv = ctx.createGain();
      bassEnv.gain.setValueAtTime(0.001, now);
      bassEnv.gain.linearRampToValueAtTime(0.22, now + 0.015);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      bassOsc.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.38);
    }

    // Tension metallic tick when trace > 30%
    if (this.traceIntensity > 0.3 && this.step % 4 === 2) {
      const tickOsc = ctx.createOscillator();
      tickOsc.type = 'square';
      tickOsc.frequency.setValueAtTime(1400 + this.traceIntensity * 600, now);
      const tickEnv = ctx.createGain();
      tickEnv.gain.setValueAtTime(0.025 * this.traceIntensity, now);
      tickEnv.gain.exponentialRampToValueAtTime(0.0005, now + 0.04);
      tickOsc.connect(tickEnv);
      tickEnv.connect(this.musicGain);
      tickOsc.start(now);
      tickOsc.stop(now + 0.045);
    }

    this.step += 1;
  }

  public playKeyClick() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280 + Math.random() * 90, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.018);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  public playChime(kind: 'ui' | 'success' | 'warn' | 'error' | 'connect') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const notes: Record<typeof kind, number[]> = {
      ui: [520],
      connect: [330, 495, 660],
      success: [440, 554, 659, 880],
      warn: [392, 330],
      error: [220, 175],
    };

    notes[kind].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = kind === 'error' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.06);
      g.gain.linearRampToValueAtTime(kind === 'error' ? 0.08 : 0.1, now + i * 0.06 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2);

      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.22);
    });
  }
}

export const synth = new SynthEngine();
