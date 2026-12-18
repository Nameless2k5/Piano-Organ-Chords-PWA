import { describe, expect, it } from 'vitest';
import { buildChord } from '../chords';
import { exportProgressionToMidi } from '../midiExport';
import type { Progression } from '../types';

describe('Standard MIDI File Export', () => {
  it('encodes valid SMF Format 0 bytes with MThd and MTrk chunks', () => {
    const prog: Progression = {
      id: 'test-prog',
      name: 'Test I-V6-vi-IV',
      bpm: 80,
      timeSignature: '4/4',
      instrument: 'piano',
      steps: [
        { id: '1', chord: buildChord({ root: 'C', quality: 'maj' }), beats: 4 },
        { id: '2', chord: buildChord({ root: 'G', quality: 'maj', bassNote: 'B' }), beats: 4 },
      ],
      createdAt: 1,
      updatedAt: 1,
    };

    const bytes = exportProgressionToMidi(prog);
    const ascii = String.fromCharCode(...bytes.slice(0, 4));
    expect(ascii).toBe('MThd');

    const trackMagic = String.fromCharCode(...bytes.slice(14, 18));
    expect(trackMagic).toBe('MTrk');

    // Ends with FF 2F 00 (End of Track)
    expect(bytes[bytes.length - 3]).toBe(0xff);
    expect(bytes[bytes.length - 2]).toBe(0x2f);
    expect(bytes[bytes.length - 1]).toBe(0x00);
    expect(bytes.length).toBeGreaterThan(40);
  });
});
