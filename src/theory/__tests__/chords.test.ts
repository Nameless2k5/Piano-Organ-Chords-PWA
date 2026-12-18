import { describe, expect, it } from 'vitest';
import {
  buildChord,
  calculateVoiceLeadingDistance,
  detectChordFromMidi,
  findBestVoiceLeadingInversion,
  getChordSymbol,
  getNoteRole,
  transposeChord,
} from '../chords';

describe('Music Theory Engine - Chords & Inversions', () => {
  it('produces exact C_maj7_inv1 schema matching the technical spec', () => {
    const chord = buildChord({
      root: 'C',
      quality: 'maj7',
      inversion: 1,
      baseOctave: 4,
      level: 3,
      tags: ['pop', 'ballad', 'smooth'],
    });

    expect(chord.chordId).toBe('C_maj7_inv1');
    expect(chord.root).toBe('C');
    expect(chord.quality).toBe('maj7');
    expect(chord.inversion).toBe(1);
    expect(chord.midiNotes).toEqual([64, 67, 71, 72]);
    expect(chord.fingerings.rightHand).toEqual([1, 2, 4, 5]);
    expect(chord.fingerings.leftHand).toEqual([5, 3, 2, 1]);
    expect(chord.level).toBe(3);
  });

  it('constructs triads and inversions cleanly (C, C/E, C/G, G/B)', () => {
    const cRoot = buildChord({ root: 'C', quality: 'maj', inversion: 0, baseOctave: 4 });
    expect(cRoot.midiNotes).toEqual([60, 64, 67]);
    expect(getChordSymbol(cRoot)).toBe('C');

    const cInv1 = buildChord({ root: 'C', quality: 'maj', inversion: 1, baseOctave: 4 });
    expect(cInv1.midiNotes).toEqual([64, 67, 72]);
    expect(getChordSymbol(cInv1)).toBe('C/E');

    const cInv2 = buildChord({ root: 'C', quality: 'maj', inversion: 2, baseOctave: 4 });
    expect(cInv2.midiNotes).toEqual([67, 72, 76]);
    expect(getChordSymbol(cInv2)).toBe('C/G');

    const gOverB = buildChord({ root: 'G', quality: 'maj', bassNote: 'B', baseOctave: 4 });
    expect(getChordSymbol(gOverB)).toBe('G/B');
    // B3=59, D4=62, G4=67
    expect(gOverB.midiNotes).toEqual([59, 62, 67]);
  });

  it('constructs Level 3-5 chords (m7b5, dim7, sus2, add9, 13, altered 7#5/7b5/7#9/7b9)', () => {
    const bm7b5 = buildChord({ root: 'B', quality: 'm7b5', baseOctave: 4 });
    expect(bm7b5.midiNotes).toEqual([71, 74, 77, 81]);

    const cDim7 = buildChord({ root: 'C', quality: 'dim7', baseOctave: 4 });
    expect(cDim7.midiNotes).toEqual([60, 63, 66, 69]);

    const g7b9 = buildChord({ root: 'G', quality: '7b9', baseOctave: 4 });
    expect(g7b9.midiNotes).toEqual([67, 71, 74, 77, 80]);
    expect(getChordSymbol(g7b9)).toBe('G7b9');

    const g7s5 = buildChord({ root: 'G', quality: '7#5', baseOctave: 4 });
    expect(g7s5.midiNotes).toEqual([67, 71, 75, 77]);
  });

  it('assigns accurate color-coding tone roles (Root, 3rd, 5th, 7th, Extension)', () => {
    const cmaj9 = buildChord({ root: 'C', quality: 'maj9', baseOctave: 4 });
    expect(getNoteRole(60, cmaj9)?.role).toBe('root');
    expect(getNoteRole(64, cmaj9)?.role).toBe('third-major');
    expect(getNoteRole(67, cmaj9)?.role).toBe('fifth');
    expect(getNoteRole(71, cmaj9)?.role).toBe('seventh');
    expect(getNoteRole(74, cmaj9)?.role).toBe('extension');

    const cm = buildChord({ root: 'C', quality: 'min', baseOctave: 4 });
    expect(getNoteRole(63, cm)?.role).toBe('third-minor');
  });

  it('transposes chords and minimizes voice-leading distance', () => {
    const cMaj = buildChord({ root: 'C', quality: 'maj', baseOctave: 4 });
    const dMaj = transposeChord(cMaj, 2);
    expect(dMaj.root).toBe('D');
    expect(dMaj.midiNotes).toEqual([62, 66, 69]);

    const bestF = findBestVoiceLeadingInversion(cMaj.midiNotes, 'F', 'maj');
    const rootF = buildChord({ root: 'F', quality: 'maj', inversion: 0, baseOctave: 4 });
    expect(calculateVoiceLeadingDistance(cMaj.midiNotes, bestF.midiNotes)).toBeLessThanOrEqual(
      calculateVoiceLeadingDistance(cMaj.midiNotes, rootF.midiNotes),
    );
  });

  it('detects chords from MIDI note arrays via tonal', () => {
    const detected = detectChordFromMidi([60, 64, 67]);
    expect(detected.some((name) => name.startsWith('C'))).toBe(true);
  });
});
