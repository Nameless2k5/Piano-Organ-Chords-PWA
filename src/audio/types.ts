import type { InstrumentMode, OrganPresetId, TimeSignature } from '../theory/types';

export interface OrganPresetSpec {
  id: OrganPresetId;
  name: string;
  drawbars: string;
  description: string;
  /** Relative amplitudes for 9 Hammond drawbar harmonics: 16', 5 1/3', 8', 4', 2 2/3', 2', 1 3/5', 1 1/3', 1' */
  drawbarLevels: [number, number, number, number, number, number, number, number, number];
}

export const ORGAN_PRESETS: Record<OrganPresetId, OrganPresetSpec> = {
  'jazz-888': {
    id: 'jazz-888',
    name: 'Organ Jazz ấm',
    drawbars: '888000000',
    description: 'Âm dày, ấm cổ điển phù hợp hợp âm 7 & Jazz.',
    drawbarLevels: [8, 8, 8, 0, 0, 0, 0, 0, 0],
  },
  'ballad-warm': {
    id: 'ballad-warm',
    name: 'Organ Ballad êm',
    drawbars: '848200000',
    description: 'Mượt mà cho đệm hát ballad & chuyển hợp âm chậm.',
    drawbarLevels: [8, 4, 8, 2, 0, 0, 0, 0, 0],
  },
  'pop-combo': {
    id: 'pop-combo',
    name: 'Organ Pop sáng',
    drawbars: '868420000',
    description: 'Sáng rõ, hòa quyện tốt trong vòng hợp âm Pop.',
    drawbarLevels: [8, 6, 8, 4, 2, 0, 0, 0, 0],
  },
  'church-full': {
    id: 'church-full',
    name: 'Organ Nhà thờ',
    drawbars: '888866444',
    description: 'Đầy dải tần, vang hùng tráng với bàn đạp mở âm.',
    drawbarLevels: [8, 8, 8, 8, 6, 6, 4, 4, 4],
  },
  'gospel-bright': {
    id: 'gospel-bright',
    name: 'Organ Sôi động',
    drawbars: '888644688',
    description: 'Rực rỡ quãng cao, nổi bật khi đệm hợp âm dày.',
    drawbarLevels: [8, 8, 8, 6, 4, 4, 6, 8, 8],
  },
};

export interface AudioConfig {
  instrument: InstrumentMode;
  sustain: boolean;
  reverbMix: number; // 0..1 for Piano
  organPreset: OrganPresetId;
  swell: number; // 0..1 for Organ swell pedal
  rotary: boolean; // Organ Leslie vibrato/tremolo
}

export interface SequencerBeatEvent {
  barIndex: number;
  beatInBar: number;
  stepIndex: number;
  timeSignature: TimeSignature;
}
