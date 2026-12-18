import { buildChord } from '../theory/chords';
import type {
  ChordDefinition,
  InstrumentMode,
  LevelNumber,
  OrganPresetId,
  TimeSignature,
} from '../theory/types';

export interface ComparePair {
  title: string;
  chordA: ChordDefinition;
  chordB: ChordDefinition;
  explanationVi: string;
}

export interface LessonSpec {
  id: string;
  level: LevelNumber;
  orderLabel: string;
  title: string;
  subtitle: string;
  recommendedInstrument: InstrumentMode;
  recommendedOrganPreset?: OrganPresetId;
  hasSpeedNoteDrill?: boolean;
  theorySummaryVi: string;
  theoryBulletsVi: string[];
  targetChords: ChordDefinition[];
  comparePairs: ComparePair[];
  progression: {
    title: string;
    bpm: number;
    timeSignature: TimeSignature;
    steps: { chord: ChordDefinition; beats: number; roman: string }[];
  };
  goalSummaryVi: string;
}

export interface LevelOverview {
  level: LevelNumber;
  name: string;
  focusVi: string;
  assessmentVi: string;
  accentColor: string;
}

export const LEVEL_OVERVIEWS: LevelOverview[] = [
  {
    level: 0,
    name: 'Làm quen bàn phím',
    focusVi: 'Ký hiệu nốt (C–B), quãng 8, phím đen/trắng, tư thế tay, ký hiệu chữ cái (A–G) & số La Mã.',
    assessmentVi: 'Nhận diện nốt tốc độ (60s), xác định nốt trên phạm vi 2 quãng tám.',
    accentColor: '#0f766e',
  },
  {
    level: 1,
    name: 'Hợp âm 3 cơ bản',
    focusVi: 'Trưởng (Major), Thứ (Minor), Giảm (Dim), Tăng (Aug); công thức cung/nửa cung; 12 giọng phổ biến.',
    assessmentVi: 'Bấm đúng 12 hợp âm nền tảng, nghe phân biệt Trưởng và Thứ.',
    accentColor: '#1d4ed8',
  },
  {
    level: 2,
    name: 'Đảo hợp âm & nối dây',
    focusVi: 'Đảo 1, đảo 2, voice leading (di chuyển tay tối thiểu), vòng I–V–vi–IV và ii–V–I cơ bản.',
    assessmentVi: 'Nối chuỗi hợp âm 4 ô nhịp không nhảy cóc; đệm tay trái đơn giản.',
    accentColor: '#0d9488',
  },
  {
    level: 3,
    name: 'Hợp âm 7 & màu sắc',
    focusVi: 'Maj7, m7, Dom7 (7), m7b5, Dim7; chức năng hòa âm (Tonic, Subdominant, Dominant).',
    assessmentVi: 'Nghe và bấm hợp âm 7 theo yêu cầu; đệm ballad cơ bản.',
    accentColor: '#7c3aed',
  },
  {
    level: 4,
    name: 'Mở rộng, Slash & Organ',
    focusVi: '9, 11, 13, sus2/sus4, add9, slash chords; kỹ thuật đệm Organ (ballad, pop, nhà thờ).',
    assessmentVi: 'Chuyển đổi nhịp nhàng giữa đệm Piano arpeggio và Organ block/swell.',
    accentColor: '#ea580c',
  },
  {
    level: 5,
    name: 'Nâng cao & Reharmonize',
    focusVi: 'Altered chords (#5, b5, #9, b9), tritone substitution, secondary dominants, modal interchange, voicing 2 tay.',
    assessmentVi: 'Phối lại 1 đoạn điệp khúc và luyện phản xạ theo backing track.',
    accentColor: '#be123c',
  },
];

// Reusable chord shortcuts
const cMaj = buildChord({ root: 'C', quality: 'maj', level: 1, tags: ['basic', 'triad'] });
const dMin = buildChord({ root: 'D', quality: 'min', level: 1, tags: ['basic', 'triad'] });
const eMin = buildChord({ root: 'E', quality: 'min', level: 1, tags: ['basic', 'triad'] });
const fMaj = buildChord({ root: 'F', quality: 'maj', level: 1, tags: ['basic', 'triad'] });
const gMaj = buildChord({ root: 'G', quality: 'maj', level: 1, tags: ['basic', 'triad'] });
const aMin = buildChord({ root: 'A', quality: 'min', level: 1, tags: ['basic', 'triad'] });
const bDim = buildChord({ root: 'B', quality: 'dim', level: 1, tags: ['dim', 'triad'] });

const cMin = buildChord({ root: 'C', quality: 'min', level: 1, tags: ['minor'] });
const dMaj = buildChord({ root: 'D', quality: 'maj', level: 1, tags: ['major'] });
const eMaj = buildChord({ root: 'E', quality: 'maj', level: 1, tags: ['major'] });
const aMaj = buildChord({ root: 'A', quality: 'maj', level: 1, tags: ['major'] });
const bMin = buildChord({ root: 'B', quality: 'min', level: 1, tags: ['minor'] });
const bbMaj = buildChord({ root: 'Bb', quality: 'maj', level: 1, tags: ['major'] });
const ebMaj = buildChord({ root: 'Eb', quality: 'maj', level: 1, tags: ['major'] });
const fMin = buildChord({ root: 'F', quality: 'min', level: 1, tags: ['minor'] });
const gMin = buildChord({ root: 'G', quality: 'min', level: 1, tags: ['minor'] });
const cAug = buildChord({ root: 'C', quality: 'aug', level: 1, tags: ['aug'] });

// Level 2 inversions (exact wireframe matching C -> G/B -> Am -> F)
const cInv1 = buildChord({ root: 'C', quality: 'maj', inversion: 1, level: 2, tags: ['inv1'] });
const cInv2 = buildChord({ root: 'C', quality: 'maj', inversion: 2, level: 2, tags: ['inv2'] });
const gOverB = buildChord({
  root: 'G',
  quality: 'maj',
  bassNote: 'B',
  baseOctave: 4,
  level: 2,
  tags: ['slash', 'voice-leading'],
  fingerings: { rightHand: [1, 2, 5], leftHand: [5, 3, 1] },
});
const fClose = buildChord({
  root: 'F',
  quality: 'maj',
  baseOctave: 4,
  level: 2,
  tags: ['triad'],
  fingerings: { rightHand: [1, 2, 5], leftHand: [5, 3, 1] },
});
const gInv1 = buildChord({ root: 'G', quality: 'maj', inversion: 1, level: 2, tags: ['inv1'] });
const fInv2 = buildChord({ root: 'F', quality: 'maj', inversion: 2, level: 2, tags: ['inv2'] });

// Level 3 7th chords
const cMaj7 = buildChord({ root: 'C', quality: 'maj7', level: 3, tags: ['tonic', 'ballad'] });
const dMin7 = buildChord({ root: 'D', quality: 'm7', level: 3, tags: ['subdominant', 'jazz'] });
const eMin7 = buildChord({ root: 'E', quality: 'm7', level: 3, tags: ['tonic', 'ballad'] });
const fMaj7 = buildChord({ root: 'F', quality: 'maj7', level: 3, tags: ['subdominant', 'ballad'] });
const gDom7 = buildChord({ root: 'G', quality: '7', level: 3, tags: ['dominant'] });
const aMin7 = buildChord({ root: 'A', quality: 'm7', level: 3, tags: ['tonic', 'pop'] });
const bM7b5 = buildChord({ root: 'B', quality: 'm7b5', level: 3, tags: ['half-dim'] });
const csDim7 = buildChord({ root: 'C#', quality: 'dim7', level: 3, tags: ['dim7', 'passing'] });
const cDom7 = buildChord({ root: 'C', quality: '7', level: 3, tags: ['dominant'] });
const bDim7 = buildChord({ root: 'B', quality: 'dim7', level: 3, tags: ['dim7'] });

// Level 4 extensions & slash & Organ
const cSus2 = buildChord({ root: 'C', quality: 'sus2', level: 4, tags: ['sus'] });
const cSus4 = buildChord({ root: 'C', quality: 'sus4', level: 4, tags: ['sus'] });
const cAdd9 = buildChord({ root: 'C', quality: 'add9', level: 4, tags: ['pop', 'ballad'] });
const fOverG = buildChord({ root: 'F', quality: 'maj', bassNote: 'G', level: 4, tags: ['slash', 'gospel'] });
const amOverG = buildChord({ root: 'A', quality: 'min', bassNote: 'G', level: 4, tags: ['slash', 'ballad'] });
const cMaj9 = buildChord({ root: 'C', quality: 'maj9', level: 4, tags: ['extension', 'smooth'] });
const dMin9 = buildChord({ root: 'D', quality: 'm9', level: 4, tags: ['extension', 'jazz'] });
const gDom9 = buildChord({ root: 'G', quality: '9', level: 4, tags: ['extension'] });
const dMin11 = buildChord({ root: 'D', quality: '11', level: 4, tags: ['extension', 'gospel'] });
const gDom13 = buildChord({ root: 'G', quality: '13', level: 4, tags: ['extension', 'jazz'] });

// Level 5 altered, secondary dominant, tritone sub, modal interchange
const g7Sharp5 = buildChord({ root: 'G', quality: '7#5', level: 5, tags: ['altered'] });
const g7Flat5 = buildChord({ root: 'G', quality: '7b5', level: 5, tags: ['altered'] });
const g7Sharp9 = buildChord({ root: 'G', quality: '7#9', level: 5, tags: ['altered'] });
const g7Flat9 = buildChord({ root: 'G', quality: '7b9', level: 5, tags: ['altered'] });
const dDom7 = buildChord({ root: 'D', quality: '7', level: 5, tags: ['secondary-dom'] });
const aDom7 = buildChord({ root: 'A', quality: '7', level: 5, tags: ['secondary-dom'] });
const dbDom7 = buildChord({ root: 'Db', quality: '7', level: 5, tags: ['tritone-sub'] });
const fm7 = buildChord({ root: 'F', quality: 'm7', level: 5, tags: ['modal-interchange'] });
const bbDom7 = buildChord({ root: 'Bb', quality: '7', level: 5, tags: ['backdoor'] });
const eDom7 = buildChord({ root: 'E', quality: '7', level: 5, tags: ['secondary-dom'] });

export const CURRICULUM_LESSONS: LessonSpec[] = [
  // ================= LEVEL 0 =================
  {
    id: 'l0-notes-octaves',
    level: 0,
    orderLabel: 'Bài 1',
    title: 'Nốt C–B, nhóm phím đen 2–3 & quãng 8',
    subtitle: 'Định vị nhanh các phím trắng quanh cụm 2 và 3 phím đen trên 2 quãng tám',
    recommendedInstrument: 'piano',
    hasSpeedNoteDrill: true,
    theorySummaryVi:
      'Bàn phím lặp lại theo chu kỳ 12 phím (1 quãng 8): gồm 7 phím trắng (C-D-E-F-G-A-B) và 5 phím đen chia thành nhóm 2 phím đen (C#, D#) và nhóm 3 phím đen (F#, G#, A#). Nốt Đô (C) luôn nằm ngay bên trái cụm 2 phím đen.',
    theoryBulletsVi: [
      'Cụm 2 phím đen: phím trắng bên trái là C, ở giữa là D, bên phải là E.',
      'Cụm 3 phím đen: phím trắng bên trái là F, tiếp theo là G, A và ngoài cùng bên phải là B.',
      'Quãng 8 (Octave): khoảng cách giữa hai nốt cùng tên liền kề, ví dụ C4 (Middle C) đến C5.',
    ],
    targetChords: [
      buildChord({ root: 'C', quality: 'maj', level: 0 }),
      buildChord({ root: 'F', quality: 'maj', level: 0 }),
      buildChord({ root: 'G', quality: 'maj', level: 0 }),
    ],
    comparePairs: [
      {
        title: 'Quãng 8 (C4 vs C5)',
        chordA: buildChord({ root: 'C', quality: 'maj', baseOctave: 3, level: 0 }),
        chordB: buildChord({ root: 'C', quality: 'maj', baseOctave: 4, level: 0 }),
        explanationVi: 'Cùng cấu tạo C-E-G nhưng C4 cao hơn C3 đúng 1 quãng 8 (12 nửa cung).',
      },
    ],
    progression: {
      title: 'Khởi động định vị C - F - G - C',
      bpm: 72,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj, beats: 4, roman: 'I' },
        { chord: fMaj, beats: 4, roman: 'IV' },
        { chord: gMaj, beats: 4, roman: 'V' },
        { chord: cMaj, beats: 4, roman: 'I' },
      ],
    },
    goalSummaryVi: 'Hoàn thành bài kiểm tra nhận diện nốt tốc độ (60 giây) trên 2 quãng tám C3–B4.',
  },
  {
    id: 'l0-posture-roman',
    level: 0,
    orderLabel: 'Bài 2',
    title: 'Tư thế tay, số ngón (1–5) & ký hiệu La Mã',
    subtitle: 'Quy ước đánh số ngón tay Piano/Organ và đọc bậc hợp âm I–vii°',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Ngón cái luôn là số 1, trỏ = 2, giữa = 3, áp út = 4, út = 5 cho cả tay phải và tay trái. Trong giọng Đô trưởng (C Major), 7 bậc hợp âm tự nhiên được ký hiệu bằng chữ số La Mã: I (C), ii (Dm), iii (Em), IV (F), V (G), vi (Am), vii° (Bdim).',
    theoryBulletsVi: [
      'Chữ hoa (I, IV, V) chỉ hợp âm Trưởng; chữ thường (ii, iii, vi) chỉ hợp âm Thứ; ký hiệu ° là Giảm.',
      'Giữ cổ tay thả lỏng ngang tầm phím, đầu ngón hơi khum như đang ôm một quả bóng nhỏ.',
      'Luyện chuyển đều tay giữa bậc I (C), IV (F), V (G) và vi (Am).',
    ],
    targetChords: [cMaj, dMin, eMin, fMaj, gMaj, aMin, bDim],
    comparePairs: [
      {
        title: 'Bậc I (C Trưởng) vs bậc vi (Am Thứ)',
        chordA: cMaj,
        chordB: aMin,
        explanationVi: 'Hai hợp âm song song (Relative): chung 2 nốt C và E, chỉ đổi G thành A.',
      },
    ],
    progression: {
      title: 'Bậc thang giọng Đô trưởng I - ii - IV - V',
      bpm: 76,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj, beats: 4, roman: 'I' },
        { chord: dMin, beats: 4, roman: 'ii' },
        { chord: fMaj, beats: 4, roman: 'IV' },
        { chord: gMaj, beats: 4, roman: 'V' },
      ],
    },
    goalSummaryVi: 'Đọc đúng tên chữ cái A–G, số ngón tay và bấm theo 7 bậc cơ bản.',
  },

  // ================= LEVEL 1 =================
  {
    id: 'l1-major-minor',
    level: 1,
    orderLabel: 'Bài 1',
    title: 'Hợp âm Trưởng (Major) & Thứ (Minor)',
    subtitle: 'Công thức 4+3 vs 3+4 nửa cung trên các giọng phổ biến',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Hợp âm 3 nốt (Triad) xây từ Root + Quãng 3 + Quãng 5. Hợp âm Trưởng dùng công thức 4 + 3 nửa cung (sáng, vui), còn hợp âm Thứ hạ quãng 3 xuống 1 nửa cung thành 3 + 4 nửa cung (sâu lắng, buồn).',
    theoryBulletsVi: [
      'Major = Root + 4 nửa cung + 3 nửa cung (ví dụ C: C - E - G).',
      'Minor = Root + 3 nửa cung + 4 nửa cung (ví dụ Cm: C - Eb - G).',
      'Quan sát màu trên bàn phím: Quãng 3 Trưởng màu xanh ngọc, Quãng 3 Thứ màu vàng hổ phách.',
    ],
    targetChords: [cMaj, cMin, dMaj, dMin, eMaj, eMin, fMaj, gMaj, aMaj, aMin, bMin],
    comparePairs: [
      {
        title: 'C Trưởng vs C Thứ',
        chordA: cMaj,
        chordB: cMin,
        explanationVi: 'Chỉ khác duy nhất nốt ở giữa: E (quãng 3 trưởng) vs Eb (quãng 3 thứ).',
      },
      {
        title: 'D Trưởng vs D Thứ',
        chordA: dMaj,
        chordB: dMin,
        explanationVi: 'D có phím đen F# ở giữa; Dm hạ F# xuống phím trắng F tạo sắc thái trầm hơn.',
      },
    ],
    progression: {
      title: 'Vòng Ballad kinh điển I - vi - IV - V',
      bpm: 80,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj, beats: 4, roman: 'I' },
        { chord: aMin, beats: 4, roman: 'vi' },
        { chord: fMaj, beats: 4, roman: 'IV' },
        { chord: gMaj, beats: 4, roman: 'V' },
      ],
    },
    goalSummaryVi: 'Bấm chuẩn và nghe phân biệt được Trưởng vs Thứ.',
  },
  {
    id: 'l1-dim-aug-12keys',
    level: 1,
    orderLabel: 'Bài 2',
    title: 'Hợp âm Giảm (Dim), Tăng (Aug) & 12 giọng nền tảng',
    subtitle: 'Hoàn thiện bộ 4 sắc thái tam âm và các hợp âm có phím đen (Bb, Eb, Fm, Gm)',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Hợp âm Giảm (Dim = 3 + 3 nửa cung) tạo cảm giác căng thẳng muốn giải quyết; hợp âm Tăng (Aug = 4 + 4 nửa cung) tạo cảm giác lơ lửng, kịch tính. Kết hợp cùng Bb, Eb, Fm, Gm để hoàn chỉnh 12 hợp âm nền tảng.',
    theoryBulletsVi: [
      'Dim: hạ cả quãng 3 và quãng 5 (ví dụ Bdim: B - D - F).',
      'Aug: nâng quãng 5 lên nửa cung (ví dụ Caug: C - E - G#).',
      'Luyện tay quen các thế có phím đen như Bb (Bb-D-F), Eb (Eb-G-Bb), Fm (F-Ab-C).',
    ],
    targetChords: [bDim, cAug, bbMaj, ebMaj, fMin, gMin, cMaj, dMin, eMin, fMaj, gMaj, aMin],
    comparePairs: [
      {
        title: 'C Trưởng vs C Tăng (Caug)',
        chordA: cMaj,
        chordB: cAug,
        explanationVi: 'Caug nâng nốt G lên G#, tạo sức hút tiến về F hoặc Am.',
      },
      {
        title: 'B Thứ vs B Giảm (Bdim)',
        chordA: bMin,
        chordB: bDim,
        explanationVi: 'Bdim hạ F# xuống F, tạo quãng tam toàn (tritone B-F) rất căng.',
      },
    ],
    progression: {
      title: 'Chuyển giọng với Eb - Bb - Fm - G',
      bpm: 78,
      timeSignature: '4/4',
      steps: [
        { chord: ebMaj, beats: 4, roman: 'bIII' },
        { chord: bbMaj, beats: 4, roman: 'bVII' },
        { chord: fMin, beats: 4, roman: 'iv' },
        { chord: gMaj, beats: 4, roman: 'V' },
      ],
    },
    goalSummaryVi: 'Bấm đúng 12 hợp âm nền tảng và phân biệt Dim/Aug.',
  },

  // ================= LEVEL 2 =================
  {
    id: 'l2-inversions-voiceleading',
    level: 2,
    orderLabel: 'Bài 1',
    title: 'Đảo 1, Đảo 2 & Voice Leading tối thiểu',
    subtitle: 'Giữ bàn tay chuyển động ít nhất khi nối hợp âm',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Đảo hợp âm giúp giữ các nốt chung và rút ngắn quãng đường di chuyển của ngón tay (Voice Leading). Với hợp âm 3 nốt: Thế gốc (R-3-5), Đảo 1 (3-5-R), Đảo 2 (5-R-3).',
    theoryBulletsVi: [
      'C thế gốc (C-E-G), C đảo 1 C/E (E-G-C) dùng ngón [1-2-5], C đảo 2 C/G (G-C-E) dùng ngón [1-3-5].',
      'Khi nối C -> F, chỉ cần giữ nốt C ở ngón 1 và nhích E->F, G->A (F đảo 2: C-F-A).',
      'Chế độ chấm điểm Đảo hợp âm yêu cầu nốt thấp nhất phải đúng âm Bass chỉ định.',
    ],
    targetChords: [cMaj, cInv1, cInv2, fInv2, gInv1],
    comparePairs: [
      {
        title: 'C Thế gốc vs C Đảo 1 (C/E)',
        chordA: cMaj,
        chordB: cInv1,
        explanationVi: 'Cùng 3 nốt C-E-G nhưng đưa C lên quãng 8 khiến âm sắc nhẹ và bay hơn.',
      },
      {
        title: 'C Thế gốc vs C Đảo 2 (C/G)',
        chordA: cMaj,
        chordB: cInv2,
        explanationVi: 'Nốt G nằm dưới cùng tạo cảm giác treo nhẹ, thường dùng trước hợp âm át V.',
      },
    ],
    progression: {
      title: 'Luyện 3 thế bấm C -> C/E -> F/C -> G/B',
      bpm: 74,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj, beats: 4, roman: 'I' },
        { chord: cInv1, beats: 4, roman: 'I6' },
        { chord: fInv2, beats: 4, roman: 'IV6/4' },
        { chord: gOverB, beats: 4, roman: 'V6' },
      ],
    },
    goalSummaryVi: 'Nắm vững thế bấm Đảo 1, Đảo 2 và giữ tay di chuyển tối thiểu.',
  },
  {
    id: 'l2-canon-i-v-vi-iv',
    level: 2,
    orderLabel: 'Bài 4',
    title: 'Đảo hợp âm vòng I–V–vi–IV',
    subtitle: 'Nối dây mượt mà: C -> G/B -> Am -> F theo đúng thế tay chuẩn',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Đây là vòng hợp âm phổ biến nhất nhạc Pop/Ballad. Thay vì nhảy tay từ C lên G rồi nhảy xuống Am, ta dùng G/B (đảo 1 của G) để đường Bass đi xuống liền bậc C -> B -> A -> F cực kỳ êm ái.',
    theoryBulletsVi: [
      'C (C-E-G) [1-3-5] -> chỉ hạ C xuống B, E xuống D và giữ G cố định thành G/B (B-D-G) [1-2-5].',
      'G/B -> Am (A-C-E) [1-3-5] -> giữ E hoặc bước xuống nhẹ nhàng.',
      'Am (A-C-E) -> F (F-A-C) [1-2-5] -> giữ chung 2 nốt A và C, chỉ dời E lên F!',
    ],
    targetChords: [cMaj, gOverB, aMin, fClose],
    comparePairs: [
      {
        title: 'G Thế gốc vs G/B (Đảo 1 nối dây)',
        chordA: gMaj,
        chordB: gOverB,
        explanationVi: 'G/B đặt nốt B ở dưới giúp nối từ C xuống Am mà không bị nhảy cóc.',
      },
    ],
    progression: {
      title: 'Vòng I - V/7 - vi - IV (C -> G/B -> Am -> F)',
      bpm: 78,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj, beats: 4, roman: 'I' },
        { chord: gOverB, beats: 4, roman: 'V6' },
        { chord: aMin, beats: 4, roman: 'vi' },
        { chord: fClose, beats: 4, roman: 'IV' },
      ],
    },
    goalSummaryVi: 'Nối trơn tru 4 ô nhịp C -> G/B -> Am -> F không nhảy cóc.',
  },
  {
    id: 'l2-ii-v-i',
    level: 2,
    orderLabel: 'Bài 5',
    title: 'Vòng ii–V–I cơ bản & đệm tay trái',
    subtitle: 'Kết hợp nối dây tay phải với nốt gốc tay trái',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Vòng ii–V–I (Dm -> G -> C trong giọng Đô trưởng) là xương sống của hòa âm hiện đại. Dùng G/B hoặc G đảo để nối từ Dm về C mượt mà chỉ bằng dịch chuyển 1–2 phím.',
    theoryBulletsVi: [
      'Dm (D-F-A) -> G/B (B-D-G): giữ chung nốt D, nhích F lên G và A lên B (hoặc xuống B).',
      'G/B (B-D-G) -> C (C-E-G): giữ chung nốt G, nhích B->C và D->E.',
      'Bật chế độ ngón tay trái [LH] để luyện đệm rải 1-5-8 hoặc giữ âm chủ.',
    ],
    targetChords: [dMin, gOverB, cMaj],
    comparePairs: [
      {
        title: 'Dm -> G/B (Voice Leading)',
        chordA: dMin,
        chordB: gOverB,
        explanationVi: 'Nốt D chung giữa Dm và G/B đóng vai trò mỏ neo giúp tay giữ vững vị trí.',
      },
    ],
    progression: {
      title: 'Vòng ii - V6 - I - I',
      bpm: 82,
      timeSignature: '4/4',
      steps: [
        { chord: dMin, beats: 4, roman: 'ii' },
        { chord: gOverB, beats: 4, roman: 'V6' },
        { chord: cMaj, beats: 4, roman: 'I' },
        { chord: cMaj, beats: 4, roman: 'I' },
      ],
    },
    goalSummaryVi: 'Chuyển mượt Dm -> G/B -> C giữ đúng nhịp.',
  },

  // ================= LEVEL 3 =================
  {
    id: 'l3-maj7-m7-dom7',
    level: 3,
    orderLabel: 'Bài 1',
    title: 'Maj7, m7 & Dom7 — Chức năng hòa âm',
    subtitle: 'Phân biệt Tonic (Cmaj7), Subdominant (Dm7/Fmaj7) và Dominant (G7)',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Thêm nốt bậc 7 biến tam âm phẳng thành hợp âm có chiều sâu. Maj7 (quãng 7 trưởng) mơ màng, ấm áp; m7 (quãng 7 thứ) mềm mại; Dom7 (quãng 3 trưởng + quãng 7 thứ) chứa lực hút mạnh về Tonic.',
    theoryBulletsVi: [
      'Cmaj7 (C-E-G-B): chức năng Tonic (Chủ) — điểm nghỉ êm dịu.',
      'Dm7 (D-F-A-C) & Fmaj7 (F-A-C-E): chức năng Subdominant (Hạ át) — mở đường chuyển động.',
      'G7 (G-B-D-F): chức năng Dominant (Át) — chứa tritone B-F hút mạnh về Cmaj7.',
    ],
    targetChords: [cMaj7, dMin7, gDom7, fMaj7, aMin7, cDom7],
    comparePairs: [
      {
        title: 'Cmaj7 vs C7 (Dominant 7)',
        chordA: cMaj7,
        chordB: cDom7,
        explanationVi: 'Cmaj7 dùng nốt B (êm dịu), còn C7 dùng Bb (tạo sức căng dẫn sang F).',
      },
      {
        title: 'Dm7 vs Fmaj7',
        chordA: dMin7,
        chordB: fMaj7,
        explanationVi: 'Dm7 và Fmaj7 đều thuộc nhóm Subdominant và cùng chứa bộ nốt F-A-C.',
      },
    ],
    progression: {
      title: 'Jazz-Pop ii7 - V7 - Imaj7 - VIm7',
      bpm: 76,
      timeSignature: '4/4',
      steps: [
        { chord: dMin7, beats: 4, roman: 'ii7' },
        { chord: gDom7, beats: 4, roman: 'V7' },
        { chord: cMaj7, beats: 4, roman: 'Imaj7' },
        { chord: aMin7, beats: 4, roman: 'vi7' },
      ],
    },
    goalSummaryVi: 'Nghe phân biệt được Maj7, m7, Dom7 và nắm 3 chức năng T-S-D.',
  },
  {
    id: 'l3-halfdim-dim7-ballad',
    level: 3,
    orderLabel: 'Bài 2',
    title: 'Half-diminished (m7b5), Dim7 & Đệm Ballad',
    subtitle: 'Màu sắc kịch tính và hợp âm nối chromatic trong Ballad',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Hợp âm m7b5 (Half-diminished: 1-b3-b5-b7) thường xuất hiện ở bậc ii của giọng Thứ (ví dụ Bm7b5 -> E7 -> Am). Hợp âm Dim7 (1-b3-b5-bb7) đối xứng từng 3 nửa cung, rất hay dùng làm hợp âm bắc cầu đi lên (C -> C#dim7 -> Dm7).',
    theoryBulletsVi: [
      'Bm7b5 (B-D-F-A): Bậc vii của Đô trưởng hoặc bậc ii của La thứ.',
      'C#dim7 (C#-E-G-Bb): Hợp âm lướt nối từ Cmaj7 lên Dm7 cực kỳ mượt.',
      'Đệm Ballad dùng rải nốt chậm [0.7x] để nghe rõ từng lớp màu hợp âm.',
    ],
    targetChords: [bM7b5, csDim7, bDim7, eMin7, aMin7, fMaj7],
    comparePairs: [
      {
        title: 'Bm7b5 vs Bdim7',
        chordA: bM7b5,
        chordB: bDim7,
        explanationVi: 'Bm7b5 có nốt A (b7), trong khi Bdim7 hạ tiếp xuống Ab/G# (bb7) rất kịch tính.',
      },
    ],
    progression: {
      title: 'Ballad bắc cầu Cmaj7 -> C#dim7 -> Dm7 -> G7',
      bpm: 72,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj7, beats: 4, roman: 'Imaj7' },
        { chord: csDim7, beats: 4, roman: '#idim7' },
        { chord: dMin7, beats: 4, roman: 'ii7' },
        { chord: gDom7, beats: 4, roman: 'V7' },
      ],
    },
    goalSummaryVi: 'Bấm đúng m7b5, dim7 và ứng dụng đệm Ballad chậm rãi.',
  },

  // ================= LEVEL 4 =================
  {
    id: 'l4-sus-add9-slash',
    level: 4,
    orderLabel: 'Bài 1',
    title: 'Hợp âm Sus2, Sus4, Add9 & Slash Chords',
    subtitle: 'Tạo độ mở hiện đại cho Pop, Worship và Ballad',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Hợp âm Sus2/Sus4 thay thế quãng 3 bằng bậc 2 hoặc bậc 4 nên không còn tính chất Trưởng/Thứ rõ rệt, tạo độ mở rộng lớn. Add9 giữ nguyên tam âm và thêm bậc 9 (nốt bậc 2 ở quãng cao) cho tiếng đàn lung linh.',
    theoryBulletsVi: [
      'Csus2 (C-D-G) & Csus4 (C-F-G): thường dùng treo trước khi giải quyết về C (C-E-G).',
      'Cadd9 (C-E-G-D): bỏ qua nốt bậc 7 để giữ âm sắc trong trẻo của Pop.',
      'Slash F/G (G dưới + F-A-C trên): hợp âm "Dominant 11 không quãng 3" rất đặc trưng khi đệm kết câu.',
    ],
    targetChords: [cSus2, cSus4, cAdd9, fOverG, gOverB, amOverG],
    comparePairs: [
      {
        title: 'Csus2 vs Cadd9',
        chordA: cSus2,
        chordB: cAdd9,
        explanationVi: 'Csus2 bỏ nốt E (không có quãng 3), còn Cadd9 giữ cả E lẫn D tạo độ dày lung linh.',
      },
      {
        title: 'Csus4 vs C Trưởng',
        chordA: cSus4,
        chordB: cMaj,
        explanationVi: 'Nốt F trong Csus4 có xu hướng rơi xuống E để tạo cảm giác giải quyết êm ái.',
      },
    ],
    progression: {
      title: 'Pop hiện đại Cadd9 -> G/B -> Am/G -> F/G',
      bpm: 74,
      timeSignature: '4/4',
      steps: [
        { chord: cAdd9, beats: 4, roman: 'Iadd9' },
        { chord: gOverB, beats: 4, roman: 'V6' },
        { chord: amOverG, beats: 4, roman: 'vi/5' },
        { chord: fOverG, beats: 4, roman: 'IV/V' },
      ],
    },
    goalSummaryVi: 'Sử dụng thuần thục Sus2, Sus4, Add9 và Slash Chords.',
  },
  {
    id: 'l4-extensions-9-11-13',
    level: 4,
    orderLabel: 'Bài 2',
    title: 'Hợp âm màu 9, 11, 13',
    subtitle: 'Xây dựng lớp hòa âm dày dặn cho R&B, Neo-Soul và Jazz',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Hợp âm mở rộng chồng thêm các quãng 3 phía trên nốt bậc 7: bậc 9 (= bậc 2 + quãng 8), bậc 11 (= bậc 4 + quãng 8), bậc 13 (= bậc 6 + quãng 8). Trên đàn phím, thường lược bỏ bớt quãng 3 hoặc 5 để tránh đục âm.',
    theoryBulletsVi: [
      'Cmaj9 (C-E-G-B-D) & Dm9 (D-F-A-C-E): rất êm khi đánh kiểu rải hoặc block nhẹ.',
      'G13 (G-B-F-A-E): giữ bộ khung 3-7 (B-F) kết hợp màu 9 (A) và 13 (E).',
      'Dm11 (D-A-C-E-G): tạo âm thanh mở rộng kiểu Fusion/Gospel.',
    ],
    targetChords: [cMaj9, dMin9, gDom9, dMin11, gDom13],
    comparePairs: [
      {
        title: 'Cmaj7 vs Cmaj9',
        chordA: cMaj7,
        chordB: cMaj9,
        explanationVi: 'Thêm nốt D (bậc 9) trên đỉnh Cmaj7 làm màu âm sáng và sang hơn hẳn.',
      },
      {
        title: 'G9 vs G13',
        chordA: gDom9,
        chordB: gDom13,
        explanationVi: 'G13 thêm nốt E ở đỉnh, tạo giai điệu dẫn xuống rất đẹp về Cmaj9.',
      },
    ],
    progression: {
      title: 'Neo-Soul ii9 - V13 - Imaj9 - ii11',
      bpm: 72,
      timeSignature: '4/4',
      steps: [
        { chord: dMin9, beats: 4, roman: 'ii9' },
        { chord: gDom13, beats: 4, roman: 'V13' },
        { chord: cMaj9, beats: 4, roman: 'Imaj9' },
        { chord: dMin11, beats: 4, roman: 'ii11' },
      ],
    },
    goalSummaryVi: 'Nắm công thức và bấm gọn các hợp âm màu 9, 11, 13.',
  },
  {
    id: 'l4-organ-techniques',
    level: 4,
    orderLabel: 'Bài 3',
    title: 'Kỹ thuật đệm Organ (Ballad, Pop, Nhà thờ)',
    subtitle: 'Chuyển đổi giữa Piano Arpeggio và Organ Block/Swell với Preset Drawbar',
    recommendedInstrument: 'organ',
    recommendedOrganPreset: 'church-full',
    theorySummaryVi:
      'Khác với Piano có âm tắt dần và hay rải nốt, Organ giữ âm liên tục (infinite sustain) chừng nào còn giữ phím. Kỹ thuật cốt lõi của Organ là chọn Drawbar phù hợp (Ballad ấm, Pop sáng, Nhà thờ đầy dải tần) và điều khiển bàn đạp Swell để tăng/giảm độ dày và độ sáng.',
    theoryBulletsVi: [
      'Hãy chuyển nút [Piano | Organ] ở thanh trên cùng để cảm nhận sự khác biệt rõ rệt về độ giữ âm và thanh Swell.',
      'Đệm Nhà thờ / Gospel: chọn "Organ Nhà thờ" hoặc "Organ Sôi động", kéo Độ mở âm từ 45% lên 90% ở cuối ô nhịp.',
      'Trong bài thực hành Vòng hợp âm bên dưới, thử chuyển giữa chế độ đệm Piano Rải và Organ Block/Swell.',
    ],
    targetChords: [cAdd9, gOverB, aMin7, fMaj7, fOverG],
    comparePairs: [
      {
        title: 'Fmaj7 vs F/G (Chuyển tiếp Organ Swell)',
        chordA: fMaj7,
        chordB: fOverG,
        explanationVi: 'F/G đẩy âm bass lên G để tạo cao trào Swell trước khi về C.',
      },
    ],
    progression: {
      title: 'Đệm Nhà thờ & Ballad: Cadd9 -> G/B -> Am7 -> F/G',
      bpm: 68,
      timeSignature: '4/4',
      steps: [
        { chord: cAdd9, beats: 4, roman: 'Iadd9' },
        { chord: gOverB, beats: 4, roman: 'V6' },
        { chord: aMin7, beats: 4, roman: 'vi7' },
        { chord: fOverG, beats: 4, roman: 'IV/V' },
      ],
    },
    goalSummaryVi: 'Chuyển đổi nhịp nhàng giữa Piano arpeggio và Organ block/swell.',
  },

  // ================= LEVEL 5 =================
  {
    id: 'l5-altered-secondary-dom',
    level: 5,
    orderLabel: 'Bài 1',
    title: 'Altered Chords (#5, b5, #9, b9) & Secondary Dominants',
    subtitle: 'Tăng sức hút hòa âm bằng biến âm bậc 5, bậc 9 và át phụ V/x',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Altered chords biến đổi bậc 5 (#5, b5) hoặc bậc 9 (#9, b9) của hợp âm Dominant 7 để tạo sức căng cực đại trước khi về hợp âm chủ. Secondary Dominant (V/ii, V/V, V/vi) tạm thời mượn hợp âm Dominant 7 để hút vào một bậc bất kỳ.',
    theoryBulletsVi: [
      'G7#9 (Hendrix chord) và G7b9 tạo màu Jazz/Gospel cực kỳ sắc nét khi giải quyết về Cmaj7 hoặc Cm7.',
      'Secondary Dominant: A7 là V/ii dẫn về Dm7; D7 là V/V dẫn về G7; E7 là V/vi dẫn về Am7.',
      'Thử bấm G7b9 (G-B-D-F-Ab) rồi thả về Cmaj9 để nghe độ giải quyết thỏa mãn.',
    ],
    targetChords: [g7Sharp5, g7Flat5, g7Sharp9, g7Flat9, dDom7, aDom7, eDom7],
    comparePairs: [
      {
        title: 'G7 thường vs G7b9',
        chordA: gDom7,
        chordB: g7Flat9,
        explanationVi: 'Nốt Ab (b9) trên đỉnh G7 tạo màu căng thẳng rất đặc trưng của Jazz cổ điển.',
      },
      {
        title: 'G7#5 vs G7b5',
        chordA: g7Sharp5,
        chordB: g7Flat5,
        explanationVi: 'G7#5 nâng bậc 5 lên Eb/D#, còn G7b5 hạ bậc 5 xuống Db/C#.',
      },
    ],
    progression: {
      title: 'Chuỗi Secondary Dominant: Cmaj7 -> A7 -> Dm7 -> G7b9',
      bpm: 84,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj7, beats: 4, roman: 'Imaj7' },
        { chord: aDom7, beats: 4, roman: 'V/ii' },
        { chord: dMin7, beats: 4, roman: 'ii7' },
        { chord: g7Flat9, beats: 4, roman: 'V7b9' },
      ],
    },
    goalSummaryVi: 'Bấm chuẩn Altered chords (#5, b5, #9, b9) và chuỗi V/x.',
  },
  {
    id: 'l5-tritone-modal',
    level: 5,
    orderLabel: 'Bài 2',
    title: 'Tritone Substitution & Modal Interchange',
    subtitle: 'Thay thế hợp âm át cách nửa cung và vay mượn điệu thức song song',
    recommendedInstrument: 'piano',
    theorySummaryVi:
      'Tritone Substitution thay thế V7 (G7) bằng hợp âm Dominant 7 cách đúng 1 quãng tam toàn (Db7), vì cả G7 (B-F) và Db7 (F-Cb/B) đều chia sẻ chung 2 nốt dẫn tritone! Modal Interchange vay mượn hợp âm từ Đô Thứ tự nhiên (như Fm7, Bb7) để làm mới giọng Đô Trưởng.',
    theoryBulletsVi: [
      'Thay Dm9 -> G7 -> Cmaj9 bằng Dm9 -> Db7 -> Cmaj9 để có đường Bass đi nửa cung D -> Db -> C.',
      'Modal Interchange: vay Fm7 (iv7) hoặc Bb7 (bVII7 - "Backdoor progression") về Cmaj7.',
      'Kết hợp chế độ "Organ Jazz ấm" cũng cho âm thanh rất mượt với chuỗi hợp âm này.',
    ],
    targetChords: [dMin9, dbDom7, cMaj9, fm7, bbDom7],
    comparePairs: [
      {
        title: 'G7 vs Db7 (Tritone Substitution)',
        chordA: gDom7,
        chordB: dbDom7,
        explanationVi: 'Cùng chứa cặp nốt dẫn B và F (tritone), nhưng Db7 đưa Bass đi xuống Db -> C.',
      },
      {
        title: 'Fmaj7 vs Fm7 (Modal Interchange)',
        chordA: fMaj7,
        chordB: fm7,
        explanationVi: 'Chuyển từ IVmaj7 sang ivm7 (vay từ giọng Thứ song song) tạo cảm xúc da diết.',
      },
    ],
    progression: {
      title: 'Chromatic Bass: Dm9 -> Db7 -> Cmaj9 -> Fm7',
      bpm: 76,
      timeSignature: '4/4',
      steps: [
        { chord: dMin9, beats: 4, roman: 'ii9' },
        { chord: dbDom7, beats: 4, roman: 'bII7' },
        { chord: cMaj9, beats: 4, roman: 'Imaj9' },
        { chord: fm7, beats: 4, roman: 'iv7' },
      ],
    },
    goalSummaryVi: 'Vận dụng thành thạo Tritone Sub và Modal Interchange.',
  },
  {
    id: 'l5-reharmonize-chorus',
    level: 5,
    orderLabel: 'Bài 3',
    title: 'Voicing 2 tay & Phối lại điệp khúc (Reharmonize)',
    subtitle: 'Phối lại vòng I–V–vi–IV thành phiên bản Jazz/Gospel cao cấp theo backing track',
    recommendedInstrument: 'organ',
    recommendedOrganPreset: 'gospel-bright',
    theorySummaryVi:
      'Để phối lại (Reharmonize) một đoạn điệp khúc quen thuộc C -> G -> Am -> F, ta kết hợp Secondary Dominant (E7 trước Am7), Passing Dim7, Tritone Sub (Db7 về C) và Modal Interchange (Fm7 về C).',
    theoryBulletsVi: [
      'Ô 1–2: Cmaj9 -> E7b9/G7#5 dẫn màu căng đầy nội lực sang Am9.',
      'Ô 3–4: Am7 -> D9 -> Dm9 -> Db7 (hoặc Fm7) kết thúc về Cmaj9.',
      'Bật [Metronome] + Backing Track trong bước Vòng hợp âm để luyện phản xạ chuyển hợp âm theo nhịp.',
    ],
    targetChords: [cMaj9, eDom7, aMin7, dMin9, dbDom7, fm7, g7Sharp5],
    comparePairs: [
      {
        title: 'Điệp khúc gốc (G/B) vs Phối lại (E7 -> Am7)',
        chordA: gOverB,
        chordB: eDom7,
        explanationVi: 'Dùng E7 (V/vi) thay thế hợp âm dẫn trước Am7 tạo bước chuyển cao trào rõ rệt.',
      },
    ],
    progression: {
      title: 'Reharmonize Điệp khúc: Cmaj9 -> E7 -> Am7 -> Db7',
      bpm: 80,
      timeSignature: '4/4',
      steps: [
        { chord: cMaj9, beats: 4, roman: 'Imaj9' },
        { chord: eDom7, beats: 4, roman: 'V/vi' },
        { chord: aMin7, beats: 4, roman: 'vi7' },
        { chord: dbDom7, beats: 4, roman: 'bII7' },
      ],
    },
    goalSummaryVi: 'Hoàn thành phối lại điệp khúc và phản xạ đúng nhịp cùng backing track.',
  },
];

export function getLessonsByLevel(level: LevelNumber): LessonSpec[] {
  return CURRICULUM_LESSONS.filter((l) => l.level === level);
}
