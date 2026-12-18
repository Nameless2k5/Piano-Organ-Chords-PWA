import React, { useMemo, useState } from 'react';
import { CheckCircle2, Hand, Music2, Search, Volume2 } from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import type { AudioConfig } from '../audio/types';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import {
  buildChord,
  CHORD_QUALITY_SPECS,
  CHROMATIC_ROOTS_SHARP,
  detectChordFromMidi,
  formatChordNotesText,
  formatFingeringText,
  getChordSymbol,
} from '../theory/chords';
import { gradeChordAttempt } from '../theory/grading';
import type { ChordQuality } from '../theory/types';
import { InstrumentControls } from './InstrumentControls';
import { SvgKeyboard } from './SvgKeyboard';

interface ChordDictionaryProps {
  audioConfig: AudioConfig;
  showNoteNames: boolean;
  showKeyHints: boolean;
  latchMode: boolean;
  handMode: 'right' | 'left';
  onAudioConfigChange: (patch: Partial<AudioConfig>) => void;
  onToggleShowKeyHints: () => void;
  onToggleHandMode: () => void;
  onToggleLatchMode: () => void;
}

const QUALITY_ORDER: ChordQuality[] = [
  'maj',
  'min',
  'dim',
  'aug',
  'maj7',
  'm7',
  '7',
  'm7b5',
  'dim7',
  'sus2',
  'sus4',
  'add9',
  '9',
  'm9',
  'maj9',
  '11',
  '13',
  '7#5',
  '7b5',
  '7#9',
  '7b9',
];

export const ChordDictionary: React.FC<ChordDictionaryProps> = ({
  audioConfig,
  showNoteNames,
  showKeyHints,
  latchMode,
  handMode,
  onAudioConfigChange,
  onToggleShowKeyHints,
  onToggleHandMode,
  onToggleLatchMode,
}) => {
  const [root, setRoot] = useState<string>('C');
  const [quality, setQuality] = useState<ChordQuality>('maj7');
  const [inversion, setInversion] = useState<number>(0);
  const [bassNote, setBassNote] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const spec = CHORD_QUALITY_SPECS[quality];
  const maxInversion = Math.min(3, spec.intervals.length - 1);
  const effectiveInversion = Math.min(inversion, maxInversion);

  const currentChord = useMemo(
    () =>
      buildChord({
        root,
        quality,
        inversion: bassNote ? 0 : effectiveInversion,
        bassNote: bassNote || undefined,
        baseOctave: 4,
      }),
    [bassNote, effectiveInversion, quality, root],
  );

  const baseMidi = useMemo(() => {
    const min = Math.min(...currentChord.midiNotes);
    return min < 48 ? 36 : 48;
  }, [currentChord]);

  const { activeNotes, triggerNoteOn, triggerNoteOff, clearLatchedAndActive } = useKeyboardInput({
    baseMidi,
    latchMode,
    audioConfig,
    onSustainChange: (sustain) => onAudioConfigChange({ sustain }),
    onSwellChange: (swell) => onAudioConfigChange({ swell }),
  });

  const liveGrade = useMemo(() => {
    if (activeNotes.length === 0) return null;
    return gradeChordAttempt(activeNotes, currentChord);
  }, [activeNotes, currentChord]);

  const detectedLive = useMemo(() => detectChordFromMidi(activeNotes), [activeNotes]);

  const handleQuickSearch = (q: string) => {
    setSearchQuery(q);
    const trimmed = q.trim();
    if (!trimmed) return;
    const match = trimmed.match(/^([A-Ga-g][#b]?)(.*?)(?:\/([A-Ga-g][#b]?))?$/);
    if (!match) return;
    const rawRoot = match[1].charAt(0).toUpperCase() + match[1].slice(1);
    const rawSuffix = match[2];
    const rawBass = match[3] ? match[3].charAt(0).toUpperCase() + match[3].slice(1) : '';

    const matchedQuality = QUALITY_ORDER.find(
      (ql) => CHORD_QUALITY_SPECS[ql].symbolSuffix.toLowerCase() === rawSuffix.toLowerCase(),
    );
    if (CHROMATIC_ROOTS_SHARP.includes(rawRoot as (typeof CHROMATIC_ROOTS_SHARP)[number])) {
      setRoot(rawRoot);
    }
    if (matchedQuality) {
      setQuality(matchedQuality);
    }
    setBassNote(rawBass);
    if (rawBass) setInversion(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Từ điển hợp âm Piano &amp; Organ</h1>
          <p className="text-xs text-slate-500">
            Tra cứu theo tên, thế đảo (Root, Đảo 1–3), Slash bass, ngón tay gợi ý và bấm thử trực tiếp.
          </p>
        </div>
        <InstrumentControls config={audioConfig} onChange={onAudioConfigChange} />
      </div>

      {/* Filter & Search Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleQuickSearch(e.target.value)}
              placeholder="Tìm nhanh hợp âm: ví dụ Cmaj7, G/B, Dm7b5, G7#9..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void audioEngine.playChord(currentChord.midiNotes, { arpeggio: false })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              <Volume2 className="h-4 w-4" />
              Nghe hợp âm
            </button>
            <button
              type="button"
              onClick={() => void audioEngine.playChord(currentChord.midiNotes, { arpeggio: true })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              <Music2 className="h-4 w-4" />
              Rải nốt
            </button>
          </div>
        </div>

        {/* 12 Roots */}
        <div>
          <div className="mb-1.5 text-xs font-semibold text-slate-500">Âm chủ (Root)</div>
          <div className="flex flex-wrap gap-1.5">
            {CHROMATIC_ROOTS_SHARP.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoot(r)}
                className={`min-w-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  root === r
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Qualities */}
        <div>
          <div className="mb-1.5 text-xs font-semibold text-slate-500">Loại hợp âm (Quality)</div>
          <div className="flex flex-wrap gap-1.5">
            {QUALITY_ORDER.map((q) => {
              const qSpec = CHORD_QUALITY_SPECS[q];
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setQuality(q);
                    setBassNote('');
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    quality === q
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {qSpec.symbolSuffix || 'maj'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inversions & Slash Bass */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Thế đảo:</span>
            {[0, 1, 2, 3].map((inv) => {
              const disabled = inv > maxInversion;
              const label = inv === 0 ? 'Thế gốc' : `Đảo ${inv}`;
              return (
                <button
                  key={inv}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setBassNote('');
                    setInversion(inv);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-35 ${
                    !bassNote && effectiveInversion === inv
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            <label className="ml-2 flex items-center gap-1.5 text-xs text-slate-600">
              <span>Slash Bass:</span>
              <select
                value={bassNote}
                onChange={(e) => setBassNote(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold"
              >
                <option value="">Không</option>
                {CHROMATIC_ROOTS_SHARP.map((r) => (
                  <option key={r} value={r}>
                    /{r}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleHandMode}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Hand className="h-3.5 w-3.5" />
              {handMode === 'right' ? 'Tay phải' : 'Tay trái'}
            </button>
            <button
              type="button"
              onClick={onToggleLatchMode}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                latchMode
                  ? 'border-purple-600 bg-purple-50 text-purple-800'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              Giữ phím chuột
            </button>
          </div>
        </div>
      </div>

      {/* Chord Spec Summary Card */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
        <div>
          <div className="text-xs text-slate-500">Ký hiệu</div>
          <div className="text-xl font-bold text-slate-900">{getChordSymbol(currentChord)}</div>
          <div className="text-xs text-teal-700">{spec.displayNameVi}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Cấu tạo nốt</div>
          <div className="mt-0.5 font-mono text-sm font-bold text-slate-800">
            {formatChordNotesText(currentChord)}
          </div>
          <div className="text-xs text-slate-500">Bậc: {spec.formulaText}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Ngón tay gợi ý</div>
          <div className="mt-0.5 font-mono text-sm font-bold text-slate-800">
            TP: {formatFingeringText(currentChord.fingerings.rightHand)}
          </div>
          <div className="font-mono text-xs text-slate-600">
            TT: {formatFingeringText(currentChord.fingerings.leftHand)}
          </div>
        </div>
        <div className="flex flex-col justify-center">
          {liveGrade?.isComplete ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Bấm chuẩn {getChordSymbol(currentChord)}!
            </div>
          ) : detectedLive.length > 0 ? (
            <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
              Đang nhận diện: {detectedLive[0]}
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Thử bấm các phím được đánh dấu bên dưới để kiểm tra.
            </div>
          )}
          {latchMode && activeNotes.length > 0 && (
            <button
              type="button"
              onClick={clearLatchedAndActive}
              className="mt-1.5 text-left text-xs font-semibold text-teal-700 hover:underline"
            >
              Xóa các phím đang giữ
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-end px-1 text-xs">
          <button
            type="button"
            onClick={onToggleShowKeyHints}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            {showKeyHints ? 'Ẩn phím tắt PC' : 'Hiện phím tắt PC'}
          </button>
        </div>

        <SvgKeyboard
          startMidi={baseMidi}
          octaveCount={3}
          activeNotes={activeNotes}
          targetChord={currentChord}
          wrongNotes={liveGrade?.wrongNotes ?? []}
          showNoteNames={showNoteNames}
          showKeyHints={showKeyHints}
          showFingerNumbers={true}
          handMode={handMode}
          latchMode={latchMode}
          successGlow={Boolean(liveGrade?.isComplete)}
          onNoteOn={(midi) => triggerNoteOn(midi, 'pointer', 0.85)}
          onNoteOff={(midi) => triggerNoteOff(midi, 'pointer')}
        />
      </div>
    </div>
  );
};
