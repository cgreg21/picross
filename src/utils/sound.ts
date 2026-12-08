type MusicScene = 'forge' | 'boss';

interface MusicTrack {
  bpm: number;
  root: number;
  melody: Array<number | null>;
  bass: number[];
}

interface MusicSession {
  scene: MusicScene;
  track: MusicTrack;
  bus: GainNode;
  beat: number;
  timer: number | null;
}

const FORGE_TRACKS: MusicTrack[] = [
  {
    bpm: 64,
    root: 48,
    melody: [0, null, 7, null, 10, 7, null, 3, 5, null, 7, 10, null, 7, 5, null],
    bass: [0, -5, 0, -7],
  },
  {
    bpm: 70,
    root: 50,
    melody: [0, 3, null, 7, 5, null, 3, null, 10, 7, null, 5, 3, null, 0, null],
    bass: [0, -7, -5, -7],
  },
  {
    bpm: 60,
    root: 43,
    melody: [0, null, 5, 7, null, 10, 7, null, 12, 10, null, 7, 5, null, 3, null],
    bass: [0, -5, -7, -5],
  },
];

const BOSS_TRACKS: MusicTrack[] = [
  {
    bpm: 88,
    root: 40,
    melody: [0, null, 0, 3, 5, null, 7, 5, 0, null, 10, 7, 5, null, 3, null],
    bass: [0, 0, -5, 0],
  },
  {
    bpm: 96,
    root: 42,
    melody: [0, 1, null, 7, 8, null, 7, 3, 0, null, 8, 7, 3, null, 1, null],
    bass: [0, 0, -4, -5],
  },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private resumePending: Promise<void> | null = null;
  private musicSession: MusicSession | null = null;
  private currentScene: MusicScene = 'forge';
  private lastForgeTrack = -1;
  private lastBossTrack = -1;
  private isEnabled = true;
  private isUnlocked = false;

  get enabled(): boolean {
    return this.isEnabled;
  }

  set enabled(enabled: boolean) {
    if (this.isEnabled === enabled) return;
    this.isEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else if (this.isUnlocked) {
      this.startMusic(this.currentScene);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.88;
      this.sfxBus.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.42;
      this.musicBus.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private resumeContext(ctx: AudioContext): void {
    if (ctx.state === 'running') {
      this.isUnlocked = true;
      if (!this.musicSession) this.startMusic(this.currentScene);
      return;
    }
    if (ctx.state !== 'suspended' || this.resumePending) return;

    this.resumePending = ctx
      .resume()
      .then(() => {
        this.isUnlocked = ctx.state === 'running';
        if (this.isUnlocked && !this.musicSession) {
          this.startMusic(this.currentScene);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to resume game audio.', error);
      })
      .finally(() => {
        this.resumePending = null;
      });
  }

  unlock(): void {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (ctx) this.resumeContext(ctx);
  }

  private getSoundContext(): AudioContext | null {
    if (!this.isEnabled) return null;
    const ctx = this.ensureContext();
    if (ctx) this.resumeContext(ctx);
    return ctx;
  }

  setMusicScene(scene: MusicScene): void {
    if (scene === this.currentScene) return;
    this.currentScene = scene;
    this.stopMusic();
    if (this.isEnabled && this.isUnlocked) this.startMusic(scene);
  }

  private chooseTrack(scene: MusicScene): MusicTrack {
    const tracks = scene === 'boss' ? BOSS_TRACKS : FORGE_TRACKS;
    const previousIndex =
      scene === 'boss' ? this.lastBossTrack : this.lastForgeTrack;
    let index = Math.floor(Math.random() * tracks.length);
    if (tracks.length > 1 && index === previousIndex) {
      index = (index + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length;
    }
    if (scene === 'boss') this.lastBossTrack = index;
    else this.lastForgeTrack = index;
    return tracks[index];
  }

  private startMusic(scene: MusicScene): void {
    if (!this.isEnabled || !this.isUnlocked || this.musicSession) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus) return;

    const track = this.chooseTrack(scene);
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.1);
    bus.connect(this.musicBus);
    this.musicSession = {
      scene,
      track,
      bus,
      beat: 0,
      timer: null,
    };
    if (scene === 'boss') {
      this.playMetalStrike(82, ctx.currentTime, 0.85, 0.075, this.sfxBus);
    }
    this.scheduleMusicBeat(this.musicSession);
  }

  private stopMusic(): void {
    const session = this.musicSession;
    const ctx = this.ctx;
    if (!session || !ctx) return;

    if (session.timer !== null) window.clearTimeout(session.timer);
    session.timer = null;
    const now = ctx.currentTime;
    session.bus.gain.cancelScheduledValues(now);
    session.bus.gain.setValueAtTime(session.bus.gain.value, now);
    session.bus.gain.linearRampToValueAtTime(0, now + 0.42);
    window.setTimeout(() => session.bus.disconnect(), 480);
    this.musicSession = null;
  }

  private scheduleMusicBeat(session: MusicSession): void {
    const ctx = this.ctx;
    if (!ctx || this.musicSession !== session) return;

    if (ctx.state !== 'running') {
      session.timer = window.setTimeout(() => this.scheduleMusicBeat(session), 250);
      return;
    }

    const beatDuration = 60 / session.track.bpm;
    const at = ctx.currentTime + 0.025;
    const { root, melody, bass } = session.track;
    const beat = session.beat;

    if (beat % 4 === 0) {
      this.scheduleTone(
        midiToFrequency(root - 12),
        at,
        beatDuration * 3.7,
        0.027,
        'sine',
        420,
        session.bus
      );
      this.scheduleTone(
        midiToFrequency(root - 5),
        at,
        beatDuration * 3.7,
        0.012,
        'triangle',
        680,
        session.bus
      );
    }

    if (beat % 2 === 0) {
      const bassNote = bass[Math.floor(beat / 2) % bass.length];
      this.scheduleTone(
        midiToFrequency(root + bassNote - 12),
        at,
        beatDuration * 1.65,
        0.045,
        'triangle',
        500,
        session.bus
      );
    }

    const melodyNote = melody[beat];
    if (melodyNote !== null) {
      this.scheduleTone(
        midiToFrequency(root + melodyNote + 12),
        at,
        beatDuration * 0.88,
        session.scene === 'boss' ? 0.052 : 0.039,
        session.scene === 'boss' ? 'sawtooth' : 'triangle',
        session.scene === 'boss' ? 1050 : 1550,
        session.bus
      );
    }

    if (session.scene === 'boss' && beat % 4 === 0) {
      this.scheduleBoom(at, session.bus);
    } else if (session.scene === 'boss' && beat % 4 === 2) {
      this.playMetalStrike(164, at, 0.32, 0.035, session.bus);
    } else if (session.scene === 'forge' && beat === 7) {
      this.playMetalStrike(784, at, 0.48, 0.014, session.bus);
    }

    session.beat = (beat + 1) % melody.length;
    if (session.beat === 0 && session.scene === 'forge') {
      session.track = this.chooseTrack('forge');
    }
    session.timer = window.setTimeout(
      () => this.scheduleMusicBeat(session),
      beatDuration * 1000
    );
  }

  private scheduleTone(
    frequency: number,
    at: number,
    duration: number,
    volume: number,
    type: OscillatorType,
    cutoff: number,
    destination: AudioNode | null
  ): void {
    const ctx = this.ctx;
    if (!ctx || !destination) return;

    const oscillator = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, at);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + Math.min(0.025, duration * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
  }

  private scheduleBoom(at: number, destination: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(92, at);
    oscillator.frequency.exponentialRampToValueAtTime(43, at + 0.23);
    gain.gain.setValueAtTime(0.075, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.34);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(at);
    oscillator.stop(at + 0.36);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      samples[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playNoise(
    at: number,
    duration: number,
    volume: number,
    cutoff: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return;

    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.getNoiseBuffer(ctx);
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, at);
    filter.Q.setValueAtTime(0.8, at);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    source.start(at);
    source.stop(at + duration + 0.01);
  }

  private playMetalStrike(
    frequency: number,
    at: number,
    duration: number,
    volume: number,
    destination: AudioNode | null
  ): void {
    const partials = [
      { ratio: 1, level: 1, length: 1 },
      { ratio: 2.76, level: 0.32, length: 0.68 },
      { ratio: 4.08, level: 0.16, length: 0.46 },
    ];
    for (const partial of partials) {
      this.scheduleTone(
        frequency * partial.ratio,
        at,
        duration * partial.length,
        volume * partial.level,
        'triangle',
        5200,
        destination
      );
    }
  }

  playFill(): void {
    const ctx = this.getSoundContext();
    if (!ctx || !this.sfxBus) return;
    const at = ctx.currentTime;
    this.playNoise(at, 0.075, 0.026, 2350);
    this.playMetalStrike(510, at + 0.005, 0.27, 0.055, this.sfxBus);
  }

  playCross(): void {
    const ctx = this.getSoundContext();
    if (!ctx || !this.sfxBus) return;
    const at = ctx.currentTime;
    this.playNoise(at, 0.065, 0.02, 1100);
    this.playMetalStrike(255, at, 0.2, 0.04, this.sfxBus);
  }

  playErase(): void {
    const ctx = this.getSoundContext();
    if (!ctx || !this.sfxBus) return;
    const at = ctx.currentTime;
    this.playNoise(at, 0.11, 0.018, 680);
    this.playMetalStrike(185, at + 0.02, 0.15, 0.024, this.sfxBus);
  }

  playError(): void {
    const ctx = this.getSoundContext();
    if (!ctx || !this.sfxBus) return;
    const at = ctx.currentTime;
    this.playNoise(at, 0.12, 0.025, 430);
    this.playMetalStrike(116, at, 0.34, 0.075, this.sfxBus);
    this.playMetalStrike(139, at + 0.045, 0.24, 0.027, this.sfxBus);
  }

  playLineComplete(): void {
    const ctx = this.getSoundContext();
    if (!ctx || !this.sfxBus) return;
    [392, 523.25, 659.25].forEach((frequency, index) => {
      this.playMetalStrike(
        frequency,
        ctx.currentTime + index * 0.075,
        0.34,
        0.044,
        this.sfxBus
      );
    });
  }

  playVictory(): void {
    const ctx = this.getSoundContext();
    if (!ctx || !this.sfxBus) return;
    [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach(
      (frequency, index) => {
        const at = ctx.currentTime + index * 0.075;
        this.playMetalStrike(frequency, at, 0.5, 0.045, this.sfxBus);
        this.scheduleTone(
          frequency / 2,
          at,
          0.42,
          0.028,
          'sawtooth',
          1200,
          this.sfxBus
        );
      }
    );
  }

  vibrate(pattern: number | number[]): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Vibration is optional and may be denied by the browser.
      }
    }
  }
}

function midiToFrequency(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

export const soundEngine = new SoundEngine();
