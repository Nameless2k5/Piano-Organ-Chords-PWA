import type { Progression, TimeSignature } from './types';

function writeVarLen(value: number): number[] {
  let buffer = value & 0x7f;
  const bytes: number[] = [];
  while ((value >>= 7) > 0) {
    buffer <<= 8;
    buffer |= (value & 0x7f) | 0x80;
  }
  while (true) {
    bytes.push(buffer & 0xff);
    if (buffer & 0x80) buffer >>= 8;
    else break;
  }
  return bytes;
}

function uint32BE(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

function uint16BE(n: number): number[] {
  return [(n >>> 8) & 0xff, n & 0xff];
}

function parseTimeSignature(ts: TimeSignature): { numerator: number; denominatorPow: number } {
  switch (ts) {
    case '3/4':
      return { numerator: 3, denominatorPow: 2 }; // 2^2 = 4
    case '6/8':
      return { numerator: 6, denominatorPow: 3 }; // 2^3 = 8
    default:
      return { numerator: 4, denominatorPow: 2 };
  }
}

export function exportProgressionToMidi(progression: Progression): Uint8Array {
  const ppq = 480;
  const trackEvents: number[] = [];

  // Tempo meta event: FF 51 03 tt tt tt (microseconds per quarter note)
  const usPerBeat = Math.round(60_000_000 / Math.max(30, progression.bpm));
  trackEvents.push(
    0x00,
    0xff,
    0x51,
    0x03,
    (usPerBeat >>> 16) & 0xff,
    (usPerBeat >>> 8) & 0xff,
    usPerBeat & 0xff,
  );

  // Time signature meta event: FF 58 04 nn dd cc bb
  const { numerator, denominatorPow } = parseTimeSignature(progression.timeSignature);
  trackEvents.push(0x00, 0xff, 0x58, 0x04, numerator, denominatorPow, 24, 8);

  // Program change on channel 0: 0 = Acoustic Grand Piano, 19 = Church Organ
  const program = progression.instrument === 'organ' ? 19 : 0;
  trackEvents.push(0x00, 0xc0, program);

  const ticksPerBeat = progression.timeSignature === '6/8' ? ppq / 2 : ppq;

  for (const step of progression.steps) {
    const durationTicks = Math.max(120, Math.round(step.beats * ticksPerBeat));
    const notes = step.chord.midiNotes;
    if (notes.length === 0) continue;

    // Note On events at delta 0
    notes.forEach((midi, idx) => {
      const clamped = Math.max(0, Math.min(127, midi));
      trackEvents.push(idx === 0 ? 0x00 : 0x00, 0x90, clamped, 92);
    });

    // Note Off events after durationTicks
    notes.forEach((midi, idx) => {
      const clamped = Math.max(0, Math.min(127, midi));
      const delta = idx === 0 ? writeVarLen(durationTicks) : [0x00];
      trackEvents.push(...delta, 0x80, clamped, 0);
    });
  }

  // End of track: FF 2F 00
  trackEvents.push(0x00, 0xff, 0x2f, 0x00);

  // Header chunk: MThd (6 bytes) -> format 0, 1 track, ppq
  const header = [
    0x4d, 0x54, 0x68, 0x64,
    ...uint32BE(6),
    ...uint16BE(0),
    ...uint16BE(1),
    ...uint16BE(ppq),
  ];

  // Track chunk: MTrk
  const track = [
    0x4d, 0x54, 0x72, 0x6b,
    ...uint32BE(trackEvents.length),
    ...trackEvents,
  ];

  return new Uint8Array([...header, ...track]);
}
