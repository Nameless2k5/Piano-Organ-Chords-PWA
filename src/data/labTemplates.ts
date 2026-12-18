import { buildChord } from '../theory/chords';
import type { Progression } from '../theory/types';

export const LAB_TEMPLATE_PROGRESSIONS: Progression[] = [
  {
    id: 'tpl-pop-inversions',
    name: 'Pop Ballad I - V6 - vi - IV (C -> G/B -> Am -> F)',
    bpm: 78,
    timeSignature: '4/4',
    instrument: 'piano',
    steps: [
      {
        id: 's1',
        chord: buildChord({ root: 'C', quality: 'maj', level: 2 }),
        beats: 4,
        roman: 'I',
      },
      {
        id: 's2',
        chord: buildChord({
          root: 'G',
          quality: 'maj',
          bassNote: 'B',
          level: 2,
          fingerings: { rightHand: [1, 2, 5], leftHand: [5, 3, 1] },
        }),
        beats: 4,
        roman: 'V6',
      },
      {
        id: 's3',
        chord: buildChord({ root: 'A', quality: 'min', level: 2 }),
        beats: 4,
        roman: 'vi',
      },
      {
        id: 's4',
        chord: buildChord({
          root: 'F',
          quality: 'maj',
          level: 2,
          fingerings: { rightHand: [1, 2, 5], leftHand: [5, 3, 1] },
        }),
        beats: 4,
        roman: 'IV',
      },
    ],
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'tpl-jazz-ii-v-i',
    name: 'Jazz ii7 - V13 - Imaj9 - VI7',
    bpm: 88,
    timeSignature: '4/4',
    instrument: 'piano',
    steps: [
      { id: 'j1', chord: buildChord({ root: 'D', quality: 'm7', level: 3 }), beats: 4, roman: 'ii7' },
      { id: 'j2', chord: buildChord({ root: 'G', quality: '13', level: 4 }), beats: 4, roman: 'V13' },
      { id: 'j3', chord: buildChord({ root: 'C', quality: 'maj9', level: 4 }), beats: 4, roman: 'Imaj9' },
      { id: 'j4', chord: buildChord({ root: 'A', quality: '7', level: 5 }), beats: 4, roman: 'VI7' },
    ],
    createdAt: 2,
    updatedAt: 2,
  },
  {
    id: 'tpl-organ-church-34',
    name: 'Organ Nhà thờ 3/4 (Cadd9 -> G/B -> Am7 -> F/G)',
    bpm: 72,
    timeSignature: '3/4',
    instrument: 'organ',
    organPreset: 'church-full',
    steps: [
      { id: 'o1', chord: buildChord({ root: 'C', quality: 'add9', level: 4 }), beats: 3, roman: 'Iadd9' },
      { id: 'o2', chord: buildChord({ root: 'G', quality: 'maj', bassNote: 'B', level: 4 }), beats: 3, roman: 'V6' },
      { id: 'o3', chord: buildChord({ root: 'A', quality: 'm7', level: 4 }), beats: 3, roman: 'vi7' },
      { id: 'o4', chord: buildChord({ root: 'F', quality: 'maj', bassNote: 'G', level: 4 }), beats: 3, roman: 'IV/V' },
    ],
    createdAt: 3,
    updatedAt: 3,
  },
  {
    id: 'tpl-ballad-68',
    name: 'Ballad Slow Rock 6/8 (C -> Am -> F -> G7)',
    bpm: 64,
    timeSignature: '6/8',
    instrument: 'piano',
    steps: [
      { id: 'b1', chord: buildChord({ root: 'C', quality: 'maj', level: 1 }), beats: 6, roman: 'I' },
      { id: 'b2', chord: buildChord({ root: 'A', quality: 'min', level: 1 }), beats: 6, roman: 'vi' },
      { id: 'b3', chord: buildChord({ root: 'F', quality: 'maj', level: 1 }), beats: 6, roman: 'IV' },
      { id: 'b4', chord: buildChord({ root: 'G', quality: '7', level: 3 }), beats: 6, roman: 'V7' },
    ],
    createdAt: 4,
    updatedAt: 4,
  },
];
