export type ChordQuality =
  | 'maj'
  | 'min'
  | 'dim'
  | 'aug'
  | 'maj7'
  | 'm7'
  | '7'
  | 'm7b5'
  | 'dim7'
  | 'sus2'
  | 'sus4'
  | 'add9'
  | '9'
  | 'm9'
  | 'maj9'
  | '11'
  | '13'
  | '7#5'
  | '7b5'
  | '7#9'
  | '7b9';

export type ChordToneRole =
  | 'root'
  | 'third-major'
  | 'third-minor'
  | 'fifth'
  | 'seventh'
  | 'extension'
  | 'bass';

export type LevelNumber = 0 | 1 | 2 | 3 | 4 | 5;

export interface ChordFingerings {
  rightHand: number[];
  leftHand: number[];
}

export interface ChordDefinition {
  chordId: string;
  root: string;
  quality: ChordQuality;
  inversion: number;
  bassNote?: string;
  midiNotes: number[];
  fingerings: ChordFingerings;
  level: LevelNumber;
  tags: string[];
}

export type TimeSignature = '4/4' | '3/4' | '6/8';

export type InstrumentMode = 'piano' | 'organ';

export type OrganPresetId =
  | 'jazz-888'
  | 'ballad-warm'
  | 'pop-combo'
  | 'church-full'
  | 'gospel-bright';

export interface ProgressionStep {
  id: string;
  chord: ChordDefinition;
  beats: number;
  roman?: string;
}

export interface Progression {
  id: string;
  name: string;
  bpm: number;
  timeSignature: TimeSignature;
  instrument: InstrumentMode;
  organPreset?: OrganPresetId;
  steps: ProgressionStep[];
  createdAt: number;
  updatedAt: number;
}

export type GradeMode = 'strict-inversion' | 'pitch-class' | 'exact-midi';

export interface GradeResult {
  isComplete: boolean;
  matchedNotes: number[];
  wrongNotes: number[];
  missingPitchClasses: number[];
  bassMismatch: boolean;
}
