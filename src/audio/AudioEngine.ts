import { ORGAN_PRESETS, type AudioConfig } from './types';
import type { InstrumentMode, OrganPresetId } from '../theory/types';

interface ActiveVoice {
  midi: number;
  mode: InstrumentMode;
  stop: (immediate?: boolean) => void;
  sustained: boolean;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Drawbar harmonic numbers relative to the 16' sub-octave fundamental (0.5x of 8').
 * If we play at freq * 0.5, the 9 drawbar partials sit at integer harmonics:
 * 1 (16'), 3 (5 1/3'), 2 (8'), 4 (4'), 6 (2 2/3'), 8 (2'), 10 (1 3/5'), 12 (1 1/3'), 16 (1')
 */
const DRAWBAR_HARMONIC_INDEX = [1, 3, 2, 4, 6, 8, 10, 12, 16] as const;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private organFilter: BiquadFilterNode | null = null;
  private organSwellGain: GainNode | null = null;
  private rotaryLfo: OscillatorNode | null = null;
  private rotaryGainMod: GainNode | null = null;

  private hammerBuffer: AudioBuffer | null = null;
  private organWaves = new Map<OrganPresetId, PeriodicWave>();

  private activeVoices = new Map<number, ActiveVoice>();
  private sustainedNotes = new Set<number>();

  private config: AudioConfig = {
    instrument: 'piano',
    sustain: false,
    reverbMix: 0.3,
    organPreset: 'ballad-warm',
    swell: 0.78,
    rotary: true,
  };

  private warmedUp = false;

  public getConfig(): AudioConfig {
    return { ...this.config };
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  public async warmup(): Promise<void> {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.setupGraph(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore resume failure if called before user gesture
      }
    }

    if (!this.warmedUp && this.ctx) {
      this.pregenerateBuffers(this.ctx);
      this.warmedUp = true;
    }
  }

  private setupGraph(ctx: AudioContext): void {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.15;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.85;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 0.82;

    this.wetGain = ctx.createGain();
    this.wetGain.gain.value = this.config.reverbMix;

    this.convolver = ctx.createConvolver();

    // Organ dedicated swell + filter chain
    this.organFilter = ctx.createBiquadFilter();
    this.organFilter.type = 'lowpass';
    this.organFilter.Q.value = 0.8;

    this.organSwellGain = ctx.createGain();

    // Rotary / Leslie subtle amplitude modulation
    this.rotaryLfo = ctx.createOscillator();
    this.rotaryLfo.frequency.value = 5.4;
    this.rotaryGainMod = ctx.createGain();
    this.rotaryGainMod.gain.value = this.config.rotary ? 0.08 : 0;
    this.rotaryLfo.connect(this.rotaryGainMod);
    this.rotaryGainMod.connect(this.organSwellGain.gain);
    this.rotaryLfo.start();

    this.organFilter.connect(this.organSwellGain);
    this.organSwellGain.connect(this.dryGain);
    this.organSwellGain.connect(this.convolver);

    this.convolver.connect(this.wetGain);
    this.dryGain.connect(compressor);
    this.wetGain.connect(compressor);
    compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this.applySwellParams();
  }

  private pregenerateBuffers(ctx: AudioContext): void {
    // 1. Pre-generate stereo reverb impulse response (1.4s smooth hall)
    const duration = 1.4;
    const length = Math.floor(ctx.sampleRate * duration);
    const ir = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    if (this.convolver) {
      this.convolver.buffer = ir;
    }

    // 2. Pre-generate short hammer transient noise buffer for Piano attack
    const hammerLen = Math.floor(ctx.sampleRate * 0.025);
    const hammer = ctx.createBuffer(1, hammerLen, ctx.sampleRate);
    const hData = hammer.getChannelData(0);
    for (let i = 0; i < hammerLen; i++) {
      const env = Math.pow(1 - i / hammerLen, 3);
      hData[i] = (Math.random() * 2 - 1) * env;
    }
    this.hammerBuffer = hammer;

    // 3. Pre-compute PeriodicWaves for all 5 Organ drawbar presets
    (Object.keys(ORGAN_PRESETS) as OrganPresetId[]).forEach((presetId) => {
      const spec = ORGAN_PRESETS[presetId];
      const real = new Float32Array(17);
      const imag = new Float32Array(17);
      let energy = 0;
      spec.drawbarLevels.forEach((lvl, idx) => {
        const harmonic = DRAWBAR_HARMONIC_INDEX[idx];
        const amp = lvl / 8;
        imag[harmonic] = amp;
        energy += amp;
      });
      if (energy > 0) {
        for (let k = 1; k < imag.length; k++) {
          imag[k] /= Math.max(1.5, energy * 0.42);
        }
      }
      this.organWaves.set(presetId, ctx.createPeriodicWave(real, imag, { disableNormalization: false }));
    });
  }

  public setConfig(patch: Partial<AudioConfig>): void {
    const prevSustain = this.config.sustain;
    this.config = { ...this.config, ...patch };

    if (this.wetGain && this.ctx) {
      this.wetGain.gain.setTargetAtTime(
        this.config.instrument === 'piano' ? this.config.reverbMix : 0.22,
        this.ctx.currentTime,
        0.03,
      );
    }

    if (this.rotaryGainMod && this.ctx) {
      this.rotaryGainMod.gain.setTargetAtTime(
        this.config.rotary ? 0.08 : 0,
        this.ctx.currentTime,
        0.04,
      );
    }

    this.applySwellParams();

    // Release sustained piano notes when sustain pedal is lifted
    if (prevSustain && !this.config.sustain) {
      this.releaseSustainedNotes();
    }
  }

  private applySwellParams(): void {
    if (!this.ctx || !this.organFilter || !this.organSwellGain) return;
    const swell = Math.max(0.05, Math.min(1, this.config.swell));
    const cutoff = 550 + Math.pow(swell, 1.5) * 6200;
    this.organFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.03);
    this.organSwellGain.gain.setTargetAtTime(0.2 + swell * 0.72, this.ctx.currentTime, 0.03);
  }

  public setSustain(active: boolean): void {
    this.setConfig({ sustain: active });
  }

  public setSwell(value: number): void {
    this.setConfig({ swell: value });
  }

  private releaseSustainedNotes(): void {
    for (const midi of [...this.sustainedNotes]) {
      this.sustainedNotes.delete(midi);
      const voice = this.activeVoices.get(midi);
      if (voice && voice.sustained) {
        voice.stop(false);
        this.activeVoices.delete(midi);
      }
    }
  }

  public noteOn(midi: number, velocity = 0.85, startTime?: number): void {
    void this.warmup();
    if (!this.ctx || !this.dryGain || !this.convolver || !this.organFilter) return;

    // Stop any previous voice on same pitch immediately to avoid phasing/stacking
    const existing = this.activeVoices.get(midi);
    if (existing) {
      existing.stop(true);
      this.activeVoices.delete(midi);
    }
    this.sustainedNotes.delete(midi);

    const now = startTime ?? this.ctx.currentTime;
    const voice =
      this.config.instrument === 'organ'
        ? this.triggerOrganVoice(midi, velocity, now)
        : this.triggerPianoVoice(midi, velocity, now);

    this.activeVoices.set(midi, voice);
  }

  public noteOff(midi: number): void {
    const voice = this.activeVoices.get(midi);
    if (!voice) return;

    if (voice.mode === 'piano' && this.config.sustain) {
      voice.sustained = true;
      this.sustainedNotes.add(midi);
      return;
    }

    voice.stop(false);
    this.activeVoices.delete(midi);
  }

  public allNotesOff(): void {
    this.sustainedNotes.clear();
    for (const [, voice] of this.activeVoices) {
      voice.stop(true);
    }
    this.activeVoices.clear();
  }

  private triggerPianoVoice(midi: number, velocity: number, startTime: number): ActiveVoice {
    const ctx = this.ctx!;
    const freq = midiToFreq(midi);
    const vel = Math.max(0.15, Math.min(1, velocity));

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.6;

    // Acoustic piano brightness scales with velocity & pitch
    const brightFreq = Math.min(9500, freq * (4.5 + vel * 6));
    filter.frequency.setValueAtTime(brightFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.2), startTime + 1.1);

    // Rich harmonic blend for Piano tone
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, startTime);
    osc2.detune.setValueAtTime(2.5, startTime);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2, startTime);

    const g1 = ctx.createGain();
    g1.gain.value = 0.68;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;
    const g3 = ctx.createGain();
    g3.gain.value = 0.16;

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);

    // Percussive hammer transient
    let hammerSource: AudioBufferSourceNode | null = null;
    if (this.hammerBuffer) {
      hammerSource = ctx.createBufferSource();
      hammerSource.buffer = this.hammerBuffer;
      const hammerGain = ctx.createGain();
      hammerGain.gain.value = 0.12 * vel;
      hammerSource.connect(hammerGain);
      hammerGain.connect(filter);
      hammerSource.start(startTime);
    }

    filter.connect(voiceGain);
    voiceGain.connect(this.dryGain!);
    voiceGain.connect(this.convolver!);

    // Envelope: crisp 4ms attack -> initial decay -> natural piano tail (~3.2s)
    const peak = 0.28 * vel;
    const sustainLevel = 0.08 * vel;
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(peak, startTime + 0.005);
    voiceGain.gain.exponentialRampToValueAtTime(sustainLevel, startTime + 0.35);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 3.6);

    osc1.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);

    let stopped = false;
    const stop = (immediate = false) => {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      const rel = immediate ? 0.03 : 0.22;
      voiceGain.gain.cancelScheduledValues(t);
      voiceGain.gain.setValueAtTime(Math.max(0.0001, voiceGain.gain.value), t);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, t + rel);
      const stopAt = t + rel + 0.03;
      try {
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        osc3.stop(stopAt);
      } catch {
        // Already stopped
      }
    };

    return { midi, mode: 'piano', stop, sustained: false };
  }

  private triggerOrganVoice(midi: number, velocity: number, startTime: number): ActiveVoice {
    const ctx = this.ctx!;
    // Organ PeriodicWave uses 16' sub-octave as harmonic 1, so base osc plays at 0.5x frequency
    const freq = midiToFreq(midi) * 0.5;
    const vel = Math.max(0.4, Math.min(1, velocity));

    const osc = ctx.createOscillator();
    const wave = this.organWaves.get(this.config.organPreset);
    if (wave) {
      osc.setPeriodicWave(wave);
    } else {
      osc.type = 'sawtooth';
    }
    osc.frequency.setValueAtTime(freq, startTime);

    // Subtle key-click percussion at attack
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'sine';
    clickOsc.frequency.setValueAtTime(freq * 6, startTime);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.06 * vel, startTime);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.015);
    clickOsc.connect(clickGain);
    clickGain.connect(this.organFilter!);

    const voiceGain = ctx.createGain();
    // Infinite sustain while key is held!
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(0.24 * vel, startTime + 0.008);

    osc.connect(voiceGain);
    voiceGain.connect(this.organFilter!);

    osc.start(startTime);
    clickOsc.start(startTime);
    clickOsc.stop(startTime + 0.02);

    let stopped = false;
    const stop = (immediate = false) => {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      const rel = immediate ? 0.025 : 0.06;
      voiceGain.gain.cancelScheduledValues(t);
      voiceGain.gain.setValueAtTime(Math.max(0.0001, voiceGain.gain.value), t);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, t + rel);
      try {
        osc.stop(t + rel + 0.02);
      } catch {
        // Already stopped
      }
    };

    return { midi, mode: 'organ', stop, sustained: false };
  }

  public async playChord(
    midiNotes: number[],
    options: { arpeggio?: boolean; durationSec?: number; speed?: number } = {},
  ): Promise<void> {
    await this.warmup();
    if (!this.ctx) return;

    const { arpeggio = false, durationSec = 1.1, speed = 1 } = options;
    const sorted = [...midiNotes].sort((a, b) => a - b);
    const stepDelayMs = arpeggio ? Math.round(135 / speed) : 14;
    const holdMs = Math.round((durationSec * 1000) / speed);

    sorted.forEach((midi, idx) => {
      window.setTimeout(() => {
        this.noteOn(midi, 0.82);
        window.setTimeout(() => {
          this.noteOff(midi);
        }, holdMs);
      }, idx * stepDelayMs);
    });
  }

  public async playNoteTimed(midi: number, durationMs = 450, velocity = 0.85): Promise<void> {
    await this.warmup();
    this.noteOn(midi, velocity);
    window.setTimeout(() => {
      this.noteOff(midi);
    }, durationMs);
  }

  public async playFeedbackTone(kind: 'success' | 'error'): Promise<void> {
    await this.warmup();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (kind === 'success') {
      [72, 76, 79].forEach((midi, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(midiToFreq(midi), now + idx * 0.045);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
        gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.045 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.24);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.25);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  public playMetronomeClick(accent: boolean, time?: number): void {
    if (!this.ctx || !this.masterGain) return;
    const t = time ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 1320 : 880, t);
    gain.gain.setValueAtTime(accent ? 0.2 : 0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }
}

export const audioEngine = new AudioEngine();
