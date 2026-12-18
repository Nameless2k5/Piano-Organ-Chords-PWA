import { describe, expect, it } from 'vitest';
import { buildChord } from '../chords';
import { gradeChordAttempt, gradeSingleNoteAttempt } from '../grading';

describe('Chord & Note Grading', () => {
  it('grades root-position chords across octaves while rejecting wrong notes', () => {
    const cMaj = buildChord({ root: 'C', quality: 'maj', baseOctave: 4 });

    // Correct across lower octave
    const ok = gradeChordAttempt([48, 52, 55], cMaj);
    expect(ok.isComplete).toBe(true);
    expect(ok.wrongNotes).toEqual([]);

    // Wrong note F (53) added
    const wrong = gradeChordAttempt([48, 52, 53, 55], cMaj);
    expect(wrong.isComplete).toBe(false);
    expect(wrong.wrongNotes).toEqual([53]);
  });

  it('enforces strict bass note for inversions and slash chords', () => {
    const gOverB = buildChord({ root: 'G', quality: 'maj', bassNote: 'B', baseOctave: 4 });

    // Played G-B-D with G at the bottom -> bass mismatch!
    const wrongBass = gradeChordAttempt([55, 59, 62], gOverB);
    expect(wrongBass.isComplete).toBe(false);
    expect(wrongBass.bassMismatch).toBe(true);

    // Played B3-D4-G4 -> valid G/B inversion
    const validBass = gradeChordAttempt([59, 62, 67], gOverB);
    expect(validBass.isComplete).toBe(true);
    expect(validBass.bassMismatch).toBe(false);
  });

  it('enforces C_maj7_inv1 bass E', () => {
    const cMaj7Inv1 = buildChord({ root: 'C', quality: 'maj7', inversion: 1, baseOctave: 4 });
    expect(gradeChordAttempt([60, 64, 67, 71], cMaj7Inv1).isComplete).toBe(false);
    expect(gradeChordAttempt([64, 67, 71, 72], cMaj7Inv1).isComplete).toBe(true);
  });

  it('grades single notes for Level 0 drills', () => {
    expect(gradeSingleNoteAttempt(60, 60, true)).toBe(true);
    expect(gradeSingleNoteAttempt(48, 60, true)).toBe(false);
    expect(gradeSingleNoteAttempt(48, 60, false)).toBe(true);
  });
});
