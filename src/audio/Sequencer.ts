import { audioEngine } from './AudioEngine';
import type { InstrumentMode, ProgressionStep, TimeSignature } from '../theory/types';
import type { SequencerBeatEvent } from './types';

export interface SequencerOptions {
  steps: ProgressionStep[];
  bpm: number;
  timeSignature: TimeSignature;
  speedMultiplier?: number;
  metronomeEnabled?: boolean;
  backingEnabled?: boolean;
  backingStyle?: 'piano-block' | 'piano-arpeggio' | 'organ-swell';
  instrument?: InstrumentMode;
  onBeat?: (event: SequencerBeatEvent) => void;
}

export function getBeatsPerBar(ts: TimeSignature): number {
  switch (ts) {
    case '3/4':
      return 3;
    case '6/8':
      return 6;
    default:
      return 4;
  }
}

export class Sequencer {
  private timerId: number | null = null;
  private isRunning = false;
  private nextNoteTime = 0;
  private currentStepIndex = 0;
  private currentBeatInBar = 0;
  private totalBeatsElapsedInStep = 0;
  private options: SequencerOptions | null = null;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadTime = 0.12;

  public get running(): boolean {
    return this.isRunning;
  }

  public updateOptions(patch: Partial<SequencerOptions>): void {
    if (!this.options) return;
    this.options = { ...this.options, ...patch };
  }

  public async start(options: SequencerOptions): Promise<void> {
    this.stop();
    await audioEngine.warmup();
    const ctx = audioEngine.getContext();
    if (!ctx || options.steps.length === 0) return;

    this.options = { ...options };
    this.isRunning = true;
    this.currentStepIndex = 0;
    this.currentBeatInBar = 0;
    this.totalBeatsElapsedInStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;

    this.timerId = window.setInterval(() => this.schedulerTick(), this.lookaheadMs);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    audioEngine.allNotesOff();
  }

  private schedulerTick(): void {
    if (!this.isRunning || !this.options) return;
    const ctx = audioEngine.getContext();
    if (!ctx) return;

    while (this.nextNoteTime < ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleBeat(this.nextNoteTime);
      this.advanceBeat();
    }
  }

  private scheduleBeat(time: number): void {
    if (!this.options || this.options.steps.length === 0) return;
    const opts = this.options;
    const beatsPerBar = getBeatsPerBar(opts.timeSignature);
    const step = opts.steps[this.currentStepIndex];

    // Metronome click
    if (opts.metronomeEnabled !== false) {
      const isAccent =
        this.currentBeatInBar === 0 || (opts.timeSignature === '6/8' && this.currentBeatInBar === 3);
      audioEngine.playMetronomeClick(isAccent, time);
    }

    // Backing accompaniment
    if (opts.backingEnabled && step) {
      const speed = opts.speedMultiplier ?? 1;
      const effectiveBpm = opts.bpm * speed;
      const beatSec = (opts.timeSignature === '6/8' ? 30 : 60) / effectiveBpm;
      const notes = [...step.chord.midiNotes].sort((a, b) => a - b);

      if (this.totalBeatsElapsedInStep === 0) {
        if (opts.backingStyle === 'piano-arpeggio') {
          notes.forEach((midi, idx) => {
            const delayMs = Math.max(0, (time - (audioEngine.getContext()?.currentTime ?? 0)) * 1000 + idx * 140);
            window.setTimeout(() => {
              if (!this.isRunning) return;
              audioEngine.noteOn(midi, 0.72);
              window.setTimeout(() => audioEngine.noteOff(midi), beatSec * 1000 * 1.4);
            }, delayMs);
          });
        } else {
          const holdMs = Math.max(180, step.beats * beatSec * 1000 * 0.88);
          const delayMs = Math.max(0, (time - (audioEngine.getContext()?.currentTime ?? 0)) * 1000);
          window.setTimeout(() => {
            if (!this.isRunning) return;
            notes.forEach((midi) => {
              audioEngine.noteOn(midi, 0.68);
              window.setTimeout(() => audioEngine.noteOff(midi), holdMs);
            });
          }, delayMs);
        }
      } else if (opts.backingStyle === 'piano-arpeggio' && notes.length > 0) {
        // Gentle arpeggio pulse on subsequent beats
        const picked = notes[this.totalBeatsElapsedInStep % notes.length];
        const delayMs = Math.max(0, (time - (audioEngine.getContext()?.currentTime ?? 0)) * 1000);
        window.setTimeout(() => {
          if (!this.isRunning) return;
          audioEngine.noteOn(picked, 0.56);
          window.setTimeout(() => audioEngine.noteOff(picked), beatSec * 750);
        }, delayMs);
      }
    }

    // Sync UI callback close to beat time
    if (opts.onBeat) {
      const ctx = audioEngine.getContext();
      const delayMs = ctx ? Math.max(0, (time - ctx.currentTime) * 1000) : 0;
      const event: SequencerBeatEvent = {
        barIndex: this.currentStepIndex,
        beatInBar: this.currentBeatInBar % beatsPerBar,
        stepIndex: this.currentStepIndex,
        timeSignature: opts.timeSignature,
      };
      window.setTimeout(() => {
        if (this.isRunning) {
          opts.onBeat?.(event);
        }
      }, delayMs);
    }
  }

  private advanceBeat(): void {
    if (!this.options || this.options.steps.length === 0) return;
    const speed = this.options.speedMultiplier ?? 1;
    const effectiveBpm = Math.max(30, this.options.bpm * speed);
    const beatDuration =
      this.options.timeSignature === '6/8' ? 30 / effectiveBpm : 60 / effectiveBpm;

    this.nextNoteTime += beatDuration;

    const beatsPerBar = getBeatsPerBar(this.options.timeSignature);
    this.currentBeatInBar = (this.currentBeatInBar + 1) % beatsPerBar;

    const currentStep = this.options.steps[this.currentStepIndex];
    const stepBeats = Math.max(1, currentStep?.beats ?? beatsPerBar);
    this.totalBeatsElapsedInStep += 1;

    if (this.totalBeatsElapsedInStep >= stepBeats) {
      this.totalBeatsElapsedInStep = 0;
      this.currentStepIndex = (this.currentStepIndex + 1) % this.options.steps.length;
    }
  }
}

export const sequencer = new Sequencer();
