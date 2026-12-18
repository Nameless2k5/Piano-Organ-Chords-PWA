import { Chord as TonalChord, Note } from 'tonal';
import type {
  ChordDefinition,
  ChordFingerings,
  ChordQuality,
  ChordToneRole,
  LevelNumber,
} from './types';

export interface QualitySpec {
  quality: ChordQuality;
  symbolSuffix: string;
  displayNameVi: string;
  intervals: number[]; // Semitones from root (ordered ascending)
  badges: string[]; // Degree badge per interval
  roles: ChordToneRole[]; // Role per interval
  formulaText: string;
  stepFormulaVi: string;
  level: LevelNumber;
}

export const CHORD_QUALITY_SPECS: Record<ChordQuality, QualitySpec> = {
  maj: {
    quality: 'maj',
    symbolSuffix: '',
    displayNameVi: 'Trưởng (Major)',
    intervals: [0, 4, 7],
    badges: ['R', '3', '5'],
    roles: ['root', 'third-major', 'fifth'],
    formulaText: '1 - 3 - 5',
    stepFormulaVi: '4 + 3 nửa cung',
    level: 1,
  },
  min: {
    quality: 'min',
    symbolSuffix: 'm',
    displayNameVi: 'Thứ (Minor)',
    intervals: [0, 3, 7],
    badges: ['R', 'b3', '5'],
    roles: ['root', 'third-minor', 'fifth'],
    formulaText: '1 - b3 - 5',
    stepFormulaVi: '3 + 4 nửa cung',
    level: 1,
  },
  dim: {
    quality: 'dim',
    symbolSuffix: 'dim',
    displayNameVi: 'Giảm (Diminished)',
    intervals: [0, 3, 6],
    badges: ['R', 'b3', 'b5'],
    roles: ['root', 'third-minor', 'fifth'],
    formulaText: '1 - b3 - b5',
    stepFormulaVi: '3 + 3 nửa cung',
    level: 1,
  },
  aug: {
    quality: 'aug',
    symbolSuffix: 'aug',
    displayNameVi: 'Tăng (Augmented)',
    intervals: [0, 4, 8],
    badges: ['R', '3', '#5'],
    roles: ['root', 'third-major', 'fifth'],
    formulaText: '1 - 3 - #5',
    stepFormulaVi: '4 + 4 nửa cung',
    level: 1,
  },
  maj7: {
    quality: 'maj7',
    symbolSuffix: 'maj7',
    displayNameVi: 'Trưởng 7 (Major 7)',
    intervals: [0, 4, 7, 11],
    badges: ['R', '3', '5', '7'],
    roles: ['root', 'third-major', 'fifth', 'seventh'],
    formulaText: '1 - 3 - 5 - 7',
    stepFormulaVi: '4 + 3 + 4 nửa cung',
    level: 3,
  },
  m7: {
    quality: 'm7',
    symbolSuffix: 'm7',
    displayNameVi: 'Thứ 7 (Minor 7)',
    intervals: [0, 3, 7, 10],
    badges: ['R', 'b3', '5', 'b7'],
    roles: ['root', 'third-minor', 'fifth', 'seventh'],
    formulaText: '1 - b3 - 5 - b7',
    stepFormulaVi: '3 + 4 + 3 nửa cung',
    level: 3,
  },
  '7': {
    quality: '7',
    symbolSuffix: '7',
    displayNameVi: 'Át 7 (Dominant 7)',
    intervals: [0, 4, 7, 10],
    badges: ['R', '3', '5', 'b7'],
    roles: ['root', 'third-major', 'fifth', 'seventh'],
    formulaText: '1 - 3 - 5 - b7',
    stepFormulaVi: '4 + 3 + 3 nửa cung',
    level: 3,
  },
  m7b5: {
    quality: 'm7b5',
    symbolSuffix: 'm7b5',
    displayNameVi: 'Nửa giảm (Half-diminished)',
    intervals: [0, 3, 6, 10],
    badges: ['R', 'b3', 'b5', 'b7'],
    roles: ['root', 'third-minor', 'fifth', 'seventh'],
    formulaText: '1 - b3 - b5 - b7',
    stepFormulaVi: '3 + 3 + 4 nửa cung',
    level: 3,
  },
  dim7: {
    quality: 'dim7',
    symbolSuffix: 'dim7',
    displayNameVi: 'Giảm 7 (Diminished 7)',
    intervals: [0, 3, 6, 9],
    badges: ['R', 'b3', 'b5', 'bb7'],
    roles: ['root', 'third-minor', 'fifth', 'seventh'],
    formulaText: '1 - b3 - b5 - bb7',
    stepFormulaVi: '3 + 3 + 3 nửa cung',
    level: 3,
  },
  sus2: {
    quality: 'sus2',
    symbolSuffix: 'sus2',
    displayNameVi: 'Treo bậc 2 (Sus2)',
    intervals: [0, 2, 7],
    badges: ['R', '2', '5'],
    roles: ['root', 'extension', 'fifth'],
    formulaText: '1 - 2 - 5',
    stepFormulaVi: '2 + 5 nửa cung',
    level: 4,
  },
  sus4: {
    quality: 'sus4',
    symbolSuffix: 'sus4',
    displayNameVi: 'Treo bậc 4 (Sus4)',
    intervals: [0, 5, 7],
    badges: ['R', '4', '5'],
    roles: ['root', 'extension', 'fifth'],
    formulaText: '1 - 4 - 5',
    stepFormulaVi: '5 + 2 nửa cung',
    level: 4,
  },
  add9: {
    quality: 'add9',
    symbolSuffix: 'add9',
    displayNameVi: 'Thêm bậc 9 (Add9)',
    intervals: [0, 4, 7, 14],
    badges: ['R', '3', '5', '9'],
    roles: ['root', 'third-major', 'fifth', 'extension'],
    formulaText: '1 - 3 - 5 - 9',
    stepFormulaVi: 'Tam âm trưởng + quãng 9',
    level: 4,
  },
  '9': {
    quality: '9',
    symbolSuffix: '9',
    displayNameVi: 'Dominant 9',
    intervals: [0, 4, 7, 10, 14],
    badges: ['R', '3', '5', 'b7', '9'],
    roles: ['root', 'third-major', 'fifth', 'seventh', 'extension'],
    formulaText: '1 - 3 - 5 - b7 - 9',
    stepFormulaVi: 'Dom7 + bậc 9 trưởng',
    level: 4,
  },
  m9: {
    quality: 'm9',
    symbolSuffix: 'm9',
    displayNameVi: 'Thứ 9 (Minor 9)',
    intervals: [0, 3, 7, 10, 14],
    badges: ['R', 'b3', '5', 'b7', '9'],
    roles: ['root', 'third-minor', 'fifth', 'seventh', 'extension'],
    formulaText: '1 - b3 - 5 - b7 - 9',
    stepFormulaVi: 'm7 + bậc 9 trưởng',
    level: 4,
  },
  maj9: {
    quality: 'maj9',
    symbolSuffix: 'maj9',
    displayNameVi: 'Trưởng 9 (Major 9)',
    intervals: [0, 4, 7, 11, 14],
    badges: ['R', '3', '5', '7', '9'],
    roles: ['root', 'third-major', 'fifth', 'seventh', 'extension'],
    formulaText: '1 - 3 - 5 - 7 - 9',
    stepFormulaVi: 'Maj7 + bậc 9 trưởng',
    level: 4,
  },
  '11': {
    quality: '11',
    symbolSuffix: '11',
    displayNameVi: 'Dominant 11 (voicing gọn)',
    intervals: [0, 7, 10, 14, 17],
    badges: ['R', '5', 'b7', '9', '11'],
    roles: ['root', 'fifth', 'seventh', 'extension', 'extension'],
    formulaText: '1 - (3) - 5 - b7 - 9 - 11',
    stepFormulaVi: 'Dom9 + bậc 11 (bỏ 3 tránh đụng)',
    level: 4,
  },
  '13': {
    quality: '13',
    symbolSuffix: '13',
    displayNameVi: 'Dominant 13 (voicing gọn)',
    intervals: [0, 4, 10, 14, 21],
    badges: ['R', '3', 'b7', '9', '13'],
    roles: ['root', 'third-major', 'seventh', 'extension', 'extension'],
    formulaText: '1 - 3 - b7 - 9 - 13',
    stepFormulaVi: 'Shell 3-b7 + màu 9 & 13',
    level: 4,
  },
  '7#5': {
    quality: '7#5',
    symbolSuffix: '7#5',
    displayNameVi: 'Altered 7#5',
    intervals: [0, 4, 8, 10],
    badges: ['R', '3', '#5', 'b7'],
    roles: ['root', 'third-major', 'fifth', 'seventh'],
    formulaText: '1 - 3 - #5 - b7',
    stepFormulaVi: 'Dom7 nâng bậc 5 (+1)',
    level: 5,
  },
  '7b5': {
    quality: '7b5',
    symbolSuffix: '7b5',
    displayNameVi: 'Altered 7b5',
    intervals: [0, 4, 6, 10],
    badges: ['R', '3', 'b5', 'b7'],
    roles: ['root', 'third-major', 'fifth', 'seventh'],
    formulaText: '1 - 3 - b5 - b7',
    stepFormulaVi: 'Dom7 giáng bậc 5 (-1)',
    level: 5,
  },
  '7#9': {
    quality: '7#9',
    symbolSuffix: '7#9',
    displayNameVi: 'Altered 7#9 (Hendrix)',
    intervals: [0, 4, 7, 10, 15],
    badges: ['R', '3', '5', 'b7', '#9'],
    roles: ['root', 'third-major', 'fifth', 'seventh', 'extension'],
    formulaText: '1 - 3 - 5 - b7 - #9',
    stepFormulaVi: 'Dom7 + bậc 9 tăng (#9)',
    level: 5,
  },
  '7b9': {
    quality: '7b9',
    symbolSuffix: '7b9',
    displayNameVi: 'Altered 7b9',
    intervals: [0, 4, 7, 10, 13],
    badges: ['R', '3', '5', 'b7', 'b9'],
    roles: ['root', 'third-major', 'fifth', 'seventh', 'extension'],
    formulaText: '1 - 3 - 5 - b7 - b9',
    stepFormulaVi: 'Dom7 + bậc 9 giáng (b9)',
    level: 5,
  },
};

export const CHROMATIC_ROOTS_SHARP = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const;

export const ALL_ROOT_NAMES = [
  'C',
  'C#',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const;

const FLAT_TO_SHARP: Record<string, string> = {
  Db: 'C#',
  'D#': 'Eb',
  Gb: 'F#',
  'G#': 'Ab',
  'A#': 'Bb',
};

export function normalizePitchClassName(noteName: string): string {
  const chroma = Note.chroma(noteName);
  if (chroma === undefined) return noteName;
  // Prefer conventional flat/sharp spellings for learners
  const preferred = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  return preferred[chroma] ?? noteName;
}

export function getPitchClass(noteNameOrMidi: string | number): number {
  if (typeof noteNameOrMidi === 'number') {
    return ((noteNameOrMidi % 12) + 12) % 12;
  }
  const chroma = Note.chroma(noteNameOrMidi);
  return chroma ?? 0;
}

export function midiToNoteName(midi: number, preferFlats = false): string {
  const octave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  const sharps = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const flats = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const name = preferFlats ? flats[pc] : sharps[pc];
  return `${name}${octave}`;
}

export function midiToPitchLabel(midi: number, preferFlats = false): string {
  const pc = ((midi % 12) + 12) % 12;
  const sharps = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const flats = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  return (preferFlats ? flats[pc] : sharps[pc]) ?? 'C';
}

export function computeFingerings(noteCount: number, inversion: number): ChordFingerings {
  if (noteCount === 3) {
    if (inversion === 1) {
      return { rightHand: [1, 2, 5], leftHand: [5, 3, 1] };
    }
    if (inversion === 2) {
      return { rightHand: [1, 3, 5], leftHand: [5, 2, 1] };
    }
    return { rightHand: [1, 3, 5], leftHand: [5, 3, 1] };
  }
  if (noteCount === 4) {
    if (inversion === 1) {
      return { rightHand: [1, 2, 4, 5], leftHand: [5, 3, 2, 1] };
    }
    if (inversion === 2) {
      return { rightHand: [1, 2, 3, 5], leftHand: [5, 3, 2, 1] };
    }
    if (inversion === 3) {
      return { rightHand: [1, 2, 4, 5], leftHand: [5, 4, 2, 1] };
    }
    return { rightHand: [1, 2, 3, 5], leftHand: [5, 3, 2, 1] };
  }
  if (noteCount >= 5) {
    return { rightHand: [1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1] };
  }
  if (noteCount === 2) {
    return { rightHand: [1, 3], leftHand: [5, 2] };
  }
  return { rightHand: [1], leftHand: [1] };
}

export interface BuildChordOptions {
  root: string;
  quality: ChordQuality;
  inversion?: number;
  bassNote?: string;
  baseOctave?: number;
  level?: LevelNumber;
  tags?: string[];
  fingerings?: ChordFingerings;
}

export function buildChord(options: BuildChordOptions): ChordDefinition {
  const {
    root,
    quality,
    inversion = 0,
    bassNote,
    baseOctave = 4,
    level,
    tags = [],
    fingerings,
  } = options;

  const spec = CHORD_QUALITY_SPECS[quality];
  const rootMidi = Note.midi(`${root}${baseOctave}`) ?? 60;
  const maxInversion = Math.max(0, Math.min(inversion, spec.intervals.length - 1));

  // Build root position midi notes
  const baseNotes = spec.intervals.map((interval) => rootMidi + interval);

  // Apply inversion by rotating lowest notes up by an octave
  const rotated = [...baseNotes];
  for (let i = 0; i < maxInversion; i++) {
    const first = rotated.shift();
    if (first !== undefined) {
      let raised = first + 12;
      while (rotated.length > 0 && raised <= rotated[rotated.length - 1]) {
        raised += 12;
      }
      rotated.push(raised);
    }
  }

  let finalNotes = rotated.sort((a, b) => a - b);

  // Handle slash chord bass note
  let effectiveInversion = maxInversion;
  if (bassNote) {
    const bassPc = getPitchClass(bassNote);
    const matchingIndex = spec.intervals.findIndex((iv) => (rootMidi + iv) % 12 === bassPc);
    if (matchingIndex > 0 && inversion === 0 && spec.intervals.length <= 4) {
      // If bass note is a chord tone (e.g. G/B where B is 3rd of G), build clean close-position inversion
      const invNotes = [...baseNotes];
      for (let i = 0; i < matchingIndex; i++) {
        const first = invNotes.shift();
        if (first !== undefined) {
          invNotes.push(first + 12);
        }
      }
      finalNotes = invNotes.sort((a, b) => a - b);
      // Keep notes comfortably centered around middle C (C4=60)
      if (finalNotes[0] > 66) {
        finalNotes = finalNotes.map((n) => n - 12);
      }
      effectiveInversion = matchingIndex;
    } else {
      // Non-chord-tone bass (e.g., F/G): place bass note cleanly below the upper triad
      const upperLowest = finalNotes[0] ?? 60;
      let bassMidi = 48 + bassPc; // C3 range
      while (bassMidi >= upperLowest) {
        bassMidi -= 12;
      }
      while (upperLowest - bassMidi > 14) {
        bassMidi += 12;
      }
      finalNotes = [bassMidi, ...finalNotes.filter((n) => n !== bassMidi)].sort((a, b) => a - b);
    }
  }

  const sanitizedRoot = root.replace('#', 'sharp');
  const idParts = [sanitizedRoot, quality];
  if (bassNote) {
    idParts.push(`slash${bassNote.replace('#', 'sharp')}`);
  } else if (effectiveInversion > 0) {
    idParts.push(`inv${effectiveInversion}`);
  }

  return {
    chordId: idParts.join('_'),
    root,
    quality,
    inversion: effectiveInversion,
    ...(bassNote ? { bassNote } : {}),
    midiNotes: finalNotes,
    fingerings: fingerings ?? computeFingerings(finalNotes.length, effectiveInversion),
    level: level ?? spec.level,
    tags,
  };
}

export function getChordSymbol(chord: ChordDefinition): string {
  const spec = CHORD_QUALITY_SPECS[chord.quality];
  const base = `${chord.root}${spec.symbolSuffix}`;
  if (chord.bassNote) {
    return `${base}/${chord.bassNote}`;
  }
  if (chord.inversion > 0 && chord.midiNotes.length > 0) {
    const bassName = midiToPitchLabel(chord.midiNotes[0], chord.root.includes('b'));
    return `${base}/${bassName}`;
  }
  return base;
}

export function getChordBaseSymbol(chord: Pick<ChordDefinition, 'root' | 'quality'>): string {
  return `${chord.root}${CHORD_QUALITY_SPECS[chord.quality].symbolSuffix}`;
}

export function getNoteRole(
  midiNote: number,
  chord: ChordDefinition,
): { role: ChordToneRole; badge: string } | null {
  const spec = CHORD_QUALITY_SPECS[chord.quality];
  const rootPc = getPitchClass(chord.root);
  const notePc = getPitchClass(midiNote);
  const intervalPc = (notePc - rootPc + 12) % 12;

  const idx = spec.intervals.findIndex((iv) => iv % 12 === intervalPc);
  if (idx !== -1) {
    return {
      role: spec.roles[idx],
      badge: spec.badges[idx],
    };
  }

  if (chord.bassNote && getPitchClass(chord.bassNote) === notePc) {
    return { role: 'bass', badge: 'B' };
  }

  return null;
}

export function getRoleColors(role: ChordToneRole): {
  fill: string;
  stroke: string;
  text: string;
  labelVi: string;
} {
  switch (role) {
    case 'root':
      return {
        fill: '#1D4ED8',
        stroke: '#1E40AF',
        text: '#FFFFFF',
        labelVi: 'Âm chủ (Root)',
      };
    case 'third-major':
      return {
        fill: '#0D9488',
        stroke: '#0F766E',
        text: '#FFFFFF',
        labelVi: 'Quãng 3 Trưởng',
      };
    case 'third-minor':
      return {
        fill: '#D97706',
        stroke: '#B45309',
        text: '#FFFFFF',
        labelVi: 'Quãng 3 Thứ',
      };
    case 'fifth':
      return {
        fill: '#64748B',
        stroke: '#475569',
        text: '#FFFFFF',
        labelVi: 'Quãng 5',
      };
    case 'seventh':
      return {
        fill: '#7C3AED',
        stroke: '#6D28D9',
        text: '#FFFFFF',
        labelVi: 'Quãng 7',
      };
    case 'extension':
      return {
        fill: '#EA580C',
        stroke: '#C2410C',
        text: '#FFFFFF',
        labelVi: 'Màu mở rộng (9/11/13/sus)',
      };
    case 'bass':
      return {
        fill: '#0F766E',
        stroke: '#115E59',
        text: '#FFFFFF',
        labelVi: 'Âm Bass (Slash)',
      };
  }
}

export function transposeRoot(root: string, semitones: number): string {
  const chroma = getPitchClass(root);
  const next = ((chroma + semitones) % 12 + 12) % 12;
  return CHROMATIC_ROOTS_SHARP[next];
}

export function transposeMidiNotes(notes: number[], semitones: number): number[] {
  return notes.map((n) => n + semitones);
}

export function transposeChord(chord: ChordDefinition, semitones: number): ChordDefinition {
  if (semitones === 0) return chord;
  const nextRoot = transposeRoot(chord.root, semitones);
  const nextBass = chord.bassNote ? transposeRoot(chord.bassNote, semitones) : undefined;
  return buildChord({
    root: nextRoot,
    quality: chord.quality,
    inversion: chord.bassNote ? 0 : chord.inversion,
    bassNote: nextBass,
    baseOctave: 4,
    level: chord.level,
    tags: chord.tags,
  });
}

export function calculateVoiceLeadingDistance(fromNotes: number[], toNotes: number[]): number {
  const len = Math.min(fromNotes.length, toNotes.length);
  if (len === 0) return 0;
  let total = 0;
  for (let i = 0; i < len; i++) {
    total += Math.abs(fromNotes[i] - toNotes[i]);
  }
  return total;
}

export function findBestVoiceLeadingInversion(
  prevNotes: number[],
  root: string,
  quality: ChordQuality,
): ChordDefinition {
  const spec = CHORD_QUALITY_SPECS[quality];
  const maxInv = Math.min(3, spec.intervals.length - 1);
  let bestChord = buildChord({ root, quality, inversion: 0, baseOctave: 4 });
  let bestScore = Number.POSITIVE_INFINITY;

  for (let inv = 0; inv <= maxInv; inv++) {
    for (const octave of [3, 4]) {
      const candidate = buildChord({ root, quality, inversion: inv, baseOctave: octave });
      const dist = calculateVoiceLeadingDistance(prevNotes, candidate.midiNotes);
      if (dist < bestScore) {
        bestScore = dist;
        bestChord = candidate;
      }
    }
  }
  return bestChord;
}

export function detectChordFromMidi(midiNotes: number[]): string[] {
  if (midiNotes.length < 2) return [];
  const sorted = [...new Set(midiNotes)].sort((a, b) => a - b);
  const noteNames = sorted.map((m) => midiToPitchLabel(m));
  const detected = TonalChord.detect(noteNames);
  if (detected.length > 0) return detected;
  // Fallback without flats conversion
  const sharpNames = sorted.map((m) => Note.fromMidiSharps(m).replace(/\d+$/, ''));
  return TonalChord.detect(sharpNames);
}

export function formatChordNotesText(chord: ChordDefinition): string {
  const preferFlats = ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'].includes(chord.root);
  return chord.midiNotes.map((m) => midiToPitchLabel(m, preferFlats)).join('-');
}

export function formatFingeringText(fingers: number[]): string {
  return `[${fingers.join('-')}]`;
}

export function canonicalDisplayRoot(root: string): string {
  return FLAT_TO_SHARP[root] ?? root;
}
