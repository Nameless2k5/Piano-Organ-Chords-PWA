import { getPitchClass } from './chords';
import type { ChordDefinition, GradeMode, GradeResult } from './types';

export function gradeChordAttempt(
  playedMidi: number[],
  target: ChordDefinition,
  mode?: GradeMode,
): GradeResult {
  const effectiveMode: GradeMode =
    mode ?? (target.inversion > 0 || Boolean(target.bassNote) ? 'strict-inversion' : 'pitch-class');

  const uniquePlayed = [...new Set(playedMidi)].sort((a, b) => a - b);

  if (effectiveMode === 'exact-midi') {
    const targetSet = new Set(target.midiNotes);
    const playedSet = new Set(uniquePlayed);
    const matchedNotes = uniquePlayed.filter((m) => targetSet.has(m));
    const wrongNotes = uniquePlayed.filter((m) => !targetSet.has(m));
    const missingPitchClasses = target.midiNotes
      .filter((m) => !playedSet.has(m))
      .map((m) => getPitchClass(m));

    return {
      isComplete: wrongNotes.length === 0 && missingPitchClasses.length === 0 && matchedNotes.length === target.midiNotes.length,
      matchedNotes,
      wrongNotes,
      missingPitchClasses: [...new Set(missingPitchClasses)],
      bassMismatch: false,
    };
  }

  const targetPitchClasses = [...new Set(target.midiNotes.map((m) => getPitchClass(m)))];
  const targetPcSet = new Set(targetPitchClasses);
  const playedPcSet = new Set(uniquePlayed.map((m) => getPitchClass(m)));

  const matchedNotes = uniquePlayed.filter((m) => targetPcSet.has(getPitchClass(m)));
  const wrongNotes = uniquePlayed.filter((m) => !targetPcSet.has(getPitchClass(m)));
  const missingPitchClasses = targetPitchClasses.filter((pc) => !playedPcSet.has(pc));

  let bassMismatch = false;
  if (effectiveMode === 'strict-inversion' && uniquePlayed.length > 0 && target.midiNotes.length > 0) {
    const expectedBassPc = target.bassNote
      ? getPitchClass(target.bassNote)
      : getPitchClass(target.midiNotes[0]);
    const actualBassPc = getPitchClass(uniquePlayed[0]);
    bassMismatch = expectedBassPc !== actualBassPc;
  }

  const isComplete =
    wrongNotes.length === 0 &&
    missingPitchClasses.length === 0 &&
    !bassMismatch &&
    uniquePlayed.length >= targetPitchClasses.length;

  return {
    isComplete,
    matchedNotes,
    wrongNotes,
    missingPitchClasses,
    bassMismatch,
  };
}

export function gradeSingleNoteAttempt(
  playedMidi: number,
  targetMidi: number,
  matchOctave = false,
): boolean {
  if (matchOctave) {
    return playedMidi === targetMidi;
  }
  return getPitchClass(playedMidi) === getPitchClass(targetMidi);
}
