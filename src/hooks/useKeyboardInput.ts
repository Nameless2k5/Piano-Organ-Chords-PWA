import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from '../audio/AudioEngine';
import { midiManager, type MidiDeviceInfo } from '../midi/MidiManager';
import type { AudioConfig } from '../audio/types';

export interface ActiveNoteSource {
  pointer: Set<number>;
  keyboard: Set<number>;
  midi: Set<number>;
  latched: Set<number>;
}

const COMPUTER_KEY_TO_OFFSET: Record<string, number> = {
  // Lower octave (starts at baseOctave * 12 + 12 = C3/C4)
  z: 0,
  s: 1,
  x: 2,
  d: 3,
  c: 4,
  v: 5,
  g: 6,
  b: 7,
  h: 8,
  n: 9,
  j: 10,
  m: 11,
  ',': 12,
  // Upper octave (+12)
  q: 12,
  '2': 13,
  w: 14,
  '3': 15,
  e: 16,
  r: 17,
  '5': 18,
  t: 19,
  '6': 20,
  y: 21,
  '7': 22,
  u: 23,
  i: 24,
  '9': 25,
  o: 26,
  '0': 27,
  p: 28,
};

export const KEY_HINT_BY_OFFSET: Record<number, string> = {
  0: 'Z',
  1: 'S',
  2: 'X',
  3: 'D',
  4: 'C',
  5: 'V',
  6: 'G',
  7: 'B',
  8: 'H',
  9: 'N',
  10: 'J',
  11: 'M',
  12: 'Q',
  13: '2',
  14: 'W',
  15: '3',
  16: 'E',
  17: 'R',
  18: '5',
  19: 'T',
  20: '6',
  21: 'Y',
  22: '7',
  23: 'U',
  24: 'I',
};

export interface UseKeyboardInputOptions {
  baseMidi: number; // e.g. 48 (C3)
  latchMode: boolean;
  audioConfig: AudioConfig;
  onSustainChange?: (active: boolean) => void;
  onSwellChange?: (value: number) => void;
  onNoteTriggered?: (midi: number) => void;
}

export function useKeyboardInput({
  baseMidi,
  latchMode,
  audioConfig,
  onSustainChange,
  onSwellChange,
  onNoteTriggered,
}: UseKeyboardInputOptions) {
  const [activeNotes, setActiveNotes] = useState<number[]>([]);
  const [midiDevices, setMidiDevices] = useState<MidiDeviceInfo[]>([]);
  const [midiConnected, setMidiConnected] = useState(false);
  const [midiError, setMidiError] = useState<string | null>(null);
  const [selectedMidiId, setSelectedMidiId] = useState('all');

  const pressedKeysRef = useRef(new Set<string>());
  const sourcesRef = useRef<ActiveNoteSource>({
    pointer: new Set<number>(),
    keyboard: new Set<number>(),
    midi: new Set<number>(),
    latched: new Set<number>(),
  });

  const syncActiveNotes = useCallback(() => {
    const merged = new Set<number>([
      ...sourcesRef.current.pointer,
      ...sourcesRef.current.keyboard,
      ...sourcesRef.current.midi,
      ...sourcesRef.current.latched,
    ]);
    setActiveNotes([...merged].sort((a, b) => a - b));
  }, []);

  const triggerNoteOn = useCallback(
    (midi: number, source: keyof ActiveNoteSource, velocity = 0.85) => {
      if (source === 'pointer' && latchMode) {
        if (sourcesRef.current.latched.has(midi)) {
          sourcesRef.current.latched.delete(midi);
          audioEngine.noteOff(midi);
        } else {
          sourcesRef.current.latched.add(midi);
          audioEngine.noteOn(midi, velocity);
          onNoteTriggered?.(midi);
        }
        syncActiveNotes();
        return;
      }

      const wasPresent = sourcesRef.current[source].has(midi);
      sourcesRef.current[source].add(midi);
      if (!wasPresent) {
        audioEngine.noteOn(midi, velocity);
        onNoteTriggered?.(midi);
      }
      syncActiveNotes();
    },
    [latchMode, onNoteTriggered, syncActiveNotes],
  );

  const triggerNoteOff = useCallback(
    (midi: number, source: keyof ActiveNoteSource) => {
      if (source === 'pointer' && latchMode) {
        return;
      }
      if (sourcesRef.current[source].delete(midi)) {
        const stillHeldElsewhere =
          sourcesRef.current.pointer.has(midi) ||
          sourcesRef.current.keyboard.has(midi) ||
          sourcesRef.current.midi.has(midi) ||
          sourcesRef.current.latched.has(midi);
        if (!stillHeldElsewhere) {
          audioEngine.noteOff(midi);
        }
        syncActiveNotes();
      }
    },
    [latchMode, syncActiveNotes],
  );

  const clearLatchedAndActive = useCallback(() => {
    sourcesRef.current.latched.clear();
    sourcesRef.current.pointer.clear();
    sourcesRef.current.keyboard.clear();
    audioEngine.allNotesOff();
    syncActiveNotes();
  }, [syncActiveNotes]);

  // Clear latch notes when turning off latch mode
  useEffect(() => {
    if (!latchMode && sourcesRef.current.latched.size > 0) {
      for (const m of sourcesRef.current.latched) {
        audioEngine.noteOff(m);
      }
      sourcesRef.current.latched.clear();
      syncActiveNotes();
    }
  }, [latchMode, syncActiveNotes]);

  // Keep AudioEngine in sync with audioConfig
  useEffect(() => {
    audioEngine.setConfig(audioConfig);
  }, [audioConfig]);

  // Computer keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        onSustainChange?.(true);
        return;
      }

      const key = e.key.toLowerCase();
      const offset = COMPUTER_KEY_TO_OFFSET[key];
      if (offset === undefined) return;
      e.preventDefault();
      pressedKeysRef.current.add(key);
      triggerNoteOn(baseMidi + offset, 'keyboard', 0.85);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        onSustainChange?.(false);
        return;
      }
      const key = e.key.toLowerCase();
      if (!pressedKeysRef.current.has(key)) return;
      pressedKeysRef.current.delete(key);
      const offset = COMPUTER_KEY_TO_OFFSET[key];
      if (offset !== undefined) {
        triggerNoteOff(baseMidi + offset, 'keyboard');
      }
    };

    const handleBlur = () => {
      pressedKeysRef.current.clear();
      sourcesRef.current.keyboard.clear();
      sourcesRef.current.pointer.clear();
      audioEngine.allNotesOff();
      syncActiveNotes();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [baseMidi, onSustainChange, syncActiveNotes, triggerNoteOff, triggerNoteOn]);

  // Web MIDI listener wiring
  useEffect(() => {
    midiManager.setCallbacks({
      onNoteOn: (midi, vel) => triggerNoteOn(midi, 'midi', vel),
      onNoteOff: (midi) => triggerNoteOff(midi, 'midi'),
      onSustainChange: (active) => onSustainChange?.(active),
      onSwellChange: (val) => onSwellChange?.(val),
      onDevicesChange: (devices) => {
        setMidiDevices(devices);
        setMidiConnected(devices.length > 0);
      },
    });
  }, [onSustainChange, onSwellChange, triggerNoteOff, triggerNoteOn]);

  const connectMidi = useCallback(async () => {
    setMidiError(null);
    const res = await midiManager.connect();
    if (!res.ok) {
      setMidiError(res.error ?? 'Không thể kết nối MIDI');
      setMidiConnected(false);
      return res;
    }
    setMidiDevices(res.devices);
    setMidiConnected(res.devices.length > 0);
    return res;
  }, []);

  const selectMidiDevice = useCallback((id: string) => {
    setSelectedMidiId(id);
    midiManager.setSelectedInputId(id);
  }, []);

  return {
    activeNotes,
    triggerNoteOn,
    triggerNoteOff,
    clearLatchedAndActive,
    midiSupported: midiManager.isSupported(),
    midiDevices,
    midiConnected,
    midiError,
    selectedMidiId,
    connectMidi,
    selectMidiDevice,
  };
}
