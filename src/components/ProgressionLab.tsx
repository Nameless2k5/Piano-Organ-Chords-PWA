import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileJson,
  FileMusic,
  Play,
  Plus,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import { getBeatsPerBar, sequencer } from '../audio/Sequencer';
import type { AudioConfig } from '../audio/types';
import { LAB_TEMPLATE_PROGRESSIONS } from '../data/labTemplates';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import {
  buildChord,
  CHORD_QUALITY_SPECS,
  CHROMATIC_ROOTS_SHARP,
  formatChordNotesText,
  getChordSymbol,
  transposeChord,
} from '../theory/chords';
import { exportProgressionToMidi } from '../theory/midiExport';
import type { ChordQuality, Progression, ProgressionStep, TimeSignature } from '../theory/types';
import { InstrumentControls } from './InstrumentControls';
import { SvgKeyboard } from './SvgKeyboard';

interface ProgressionLabProps {
  savedProgressions: Progression[];
  audioConfig: AudioConfig;
  showNoteNames: boolean;
  showKeyHints: boolean;
  latchMode: boolean;
  handMode: 'right' | 'left';
  onAudioConfigChange: (patch: Partial<AudioConfig>) => void;
  onToggleShowKeyHints: () => void;
  onSaveProgression: (progression: Progression) => void;
  onDeleteProgression: (id: string) => void;
}

const LAB_QUALITIES: ChordQuality[] = [
  'maj',
  'min',
  'dim',
  'aug',
  'maj7',
  'm7',
  '7',
  'm7b5',
  'sus2',
  'sus4',
  'add9',
  '9',
  'm9',
  'maj9',
  '13',
  '7#5',
  '7b9',
];

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const ProgressionLab: React.FC<ProgressionLabProps> = ({
  savedProgressions,
  audioConfig,
  showNoteNames,
  showKeyHints,
  latchMode,
  handMode,
  onAudioConfigChange,
  onToggleShowKeyHints,
  onSaveProgression,
  onDeleteProgression,
}) => {
  const [progression, setProgression] = useState<Progression>(() => ({
    ...LAB_TEMPLATE_PROGRESSIONS[0],
    id: `prog-${Date.now()}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }));

  const [newRoot, setNewRoot] = useState<string>('C');
  const [newQuality, setNewQuality] = useState<ChordQuality>('maj7');
  const [newBass, setNewBass] = useState<string>('');
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playStepIdx, setPlayStepIdx] = useState(0);
  const [playBeatInBar, setPlayBeatInBar] = useState(0);
  const [backingStyle, setBackingStyle] = useState<'piano-block' | 'piano-arpeggio' | 'organ-swell'>(
    'piano-arpeggio',
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const { activeNotes, triggerNoteOn, triggerNoteOff } = useKeyboardInput({
    baseMidi: 48,
    latchMode,
    audioConfig,
    onSustainChange: (sustain) => onAudioConfigChange({ sustain }),
    onSwellChange: (swell) => onAudioConfigChange({ swell }),
  });

  useEffect(() => {
    return () => {
      sequencer.stop();
    };
  }, []);

  const activeChord =
    progression.steps[isPlaying ? playStepIdx : selectedStepIdx]?.chord ??
    progression.steps[0]?.chord ??
    null;

  const handleTranspose = (semitones: number) => {
    setProgression((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      steps: prev.steps.map((s) => ({
        ...s,
        chord: transposeChord(s.chord, semitones),
      })),
    }));
  };

  const handleTimeSignatureChange = (ts: TimeSignature) => {
    const beats = getBeatsPerBar(ts);
    setProgression((prev) => ({
      ...prev,
      timeSignature: ts,
      updatedAt: Date.now(),
      steps: prev.steps.map((s) => ({ ...s, beats })),
    }));
  };

  const handleAddChord = () => {
    const chord = buildChord({
      root: newRoot,
      quality: newQuality,
      bassNote: newBass || undefined,
      baseOctave: 4,
    });
    const newStep: ProgressionStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      chord,
      beats: getBeatsPerBar(progression.timeSignature),
    };
    setProgression((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      steps: [...prev.steps, newStep],
    }));
    setSelectedStepIdx(progression.steps.length);
    void audioEngine.playChord(chord.midiNotes);
  };

  const handleRemoveStep = (idx: number) => {
    if (progression.steps.length <= 1) return;
    setProgression((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      steps: prev.steps.filter((_, i) => i !== idx),
    }));
    setSelectedStepIdx((prev) => Math.max(0, Math.min(prev, progression.steps.length - 2)));
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      sequencer.stop();
      setIsPlaying(false);
      return;
    }
    setPlayStepIdx(0);
    setPlayBeatInBar(0);
    setIsPlaying(true);
    void sequencer.start({
      steps: progression.steps,
      bpm: progression.bpm,
      timeSignature: progression.timeSignature,
      metronomeEnabled: true,
      backingEnabled: true,
      backingStyle,
      instrument: audioConfig.instrument,
      onBeat: (ev) => {
        setPlayStepIdx(ev.stepIndex);
        setPlayBeatInBar(ev.beatInBar);
      },
    });
  };

  useEffect(() => {
    if (isPlaying) {
      sequencer.updateOptions({
        bpm: progression.bpm,
        timeSignature: progression.timeSignature,
        backingStyle,
        steps: progression.steps,
      });
    }
  }, [backingStyle, isPlaying, progression]);

  const handleSave = () => {
    const toSave: Progression = {
      ...progression,
      instrument: audioConfig.instrument,
      organPreset: audioConfig.organPreset,
      updatedAt: Date.now(),
    };
    onSaveProgression(toSave);
    setSaveNotice('Đã lưu vòng hợp âm vào IndexedDB (dùng được ngoại tuyến).');
    window.setTimeout(() => setSaveNotice(null), 2600);
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(progression, null, 2);
    triggerDownload(
      new Blob([payload], { type: 'application/json' }),
      `${progression.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
    );
  };

  const handleExportMidi = () => {
    const bytes = exportProgressionToMidi({
      ...progression,
      instrument: audioConfig.instrument,
    });
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    triggerDownload(
      new Blob([buffer], { type: 'audio/midi' }),
      `${progression.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mid`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Chord Progression Lab</h1>
          <p className="text-xs text-slate-500">
            Tạo vòng hợp âm tự do, dịch giọng (Transpose), đổi nhịp (4/4, 3/4, 6/8), lưu ngoại tuyến &amp; xuất MIDI/JSON.
          </p>
        </div>
        <InstrumentControls config={audioConfig} onChange={onAudioConfigChange} />
      </div>

      {/* Controls & Transport */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={progression.name}
            onChange={(e) => setProgression((p) => ({ ...p, name: e.target.value }))}
            aria-label="Tên vòng hợp âm"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                isPlaying ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-700 hover:bg-teal-800'
              }`}
            >
              {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Dừng phát' : 'Phát vòng hợp âm'}
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              <Save className="h-3.5 w-3.5" />
              Lưu
            </button>

            <button
              type="button"
              onClick={handleExportMidi}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <FileMusic className="h-3.5 w-3.5 text-amber-600" />
              Xuất MIDI
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <FileJson className="h-3.5 w-3.5 text-blue-600" />
              Xuất JSON
            </button>
          </div>
        </div>

        {saveNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            {saveNotice}
          </div>
        )}

        {/* Transpose, Time Signature, BPM, Style */}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500">Dịch giọng (Transpose):</span>
            <button
              type="button"
              onClick={() => handleTranspose(-1)}
              className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
            >
              <ArrowDown className="h-3.5 w-3.5" /> -1
            </button>
            <button
              type="button"
              onClick={() => handleTranspose(1)}
              className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
            >
              <ArrowUp className="h-3.5 w-3.5" /> +1
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500">Nhịp:</span>
            {(['4/4', '3/4', '6/8'] as TimeSignature[]).map((ts) => (
              <button
                key={ts}
                type="button"
                onClick={() => handleTimeSignatureChange(ts)}
                className={`rounded-lg border px-2.5 py-1 font-bold ${
                  progression.timeSignature === ts
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {ts}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 font-semibold text-slate-600">
            <span>BPM: {progression.bpm}</span>
            <input
              type="range"
              min={50}
              max={150}
              value={progression.bpm}
              onChange={(e) =>
                setProgression((p) => ({ ...p, bpm: parseInt(e.target.value, 10) }))
              }
              className="h-1.5 w-24 accent-teal-700"
            />
          </label>

          <select
            value={backingStyle}
            onChange={(e) =>
              setBackingStyle(e.target.value as 'piano-block' | 'piano-arpeggio' | 'organ-swell')
            }
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700"
          >
            <option value="piano-arpeggio">Đệm Piano Rải</option>
            <option value="piano-block">Đệm Piano Block</option>
            <option value="organ-swell">Đệm Organ Block/Swell</option>
          </select>
        </div>

        {/* Add Chord Row */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
          <span className="font-bold text-slate-700">Thêm hợp âm:</span>
          <select
            value={newRoot}
            onChange={(e) => setNewRoot(e.target.value)}
            aria-label="Root hợp âm mới"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold"
          >
            {CHROMATIC_ROOTS_SHARP.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={newQuality}
            onChange={(e) => setNewQuality(e.target.value as ChordQuality)}
            aria-label="Loại hợp âm mới"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            {LAB_QUALITIES.map((q) => (
              <option key={q} value={q}>
                {CHORD_QUALITY_SPECS[q].symbolSuffix || 'maj'} ({CHORD_QUALITY_SPECS[q].displayNameVi})
              </option>
            ))}
          </select>

          <select
            value={newBass}
            onChange={(e) => setNewBass(e.target.value)}
            aria-label="Slash bass hợp âm mới"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            <option value="">Bass mặc định</option>
            {CHROMATIC_ROOTS_SHARP.map((r) => (
              <option key={r} value={r}>
                /{r}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAddChord}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm ô nhịp
          </button>
        </div>

        {/* Progression Steps Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {progression.steps.map((step, idx) => {
            const isCurrent = isPlaying ? playStepIdx === idx : selectedStepIdx === idx;
            return (
              <div
                key={step.id}
                onClick={() => {
                  setSelectedStepIdx(idx);
                  void audioEngine.playChord(step.chord.midiNotes);
                }}
                className={`cursor-pointer rounded-xl border p-3 transition ${
                  isCurrent
                    ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/30'
                    : 'border-slate-200 bg-white hover:border-teal-300'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-semibold">
                    Ô {idx + 1} {step.roman ? `(${step.roman})` : ''}
                  </span>
                  {progression.steps.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveStep(idx);
                      }}
                      className="rounded p-0.5 text-slate-400 hover:text-red-600"
                      title="Xóa ô nhịp"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {getChordSymbol(step.chord)}
                </div>
                <div className="font-mono text-[11px] text-slate-500">
                  {formatChordNotesText(step.chord)}
                </div>
                {isPlaying && playStepIdx === idx && (
                  <div className="mt-2 flex gap-1">
                    {Array.from({ length: step.beats }).map((_, b) => (
                      <span
                        key={b}
                        className={`h-1.5 flex-1 rounded-full ${
                          b === playBeatInBar ? 'bg-teal-700' : 'bg-teal-200'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Keyboard showing active progression chord */}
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
          startMidi={48}
          octaveCount={3}
          activeNotes={activeNotes}
          targetChord={activeChord}
          showNoteNames={showNoteNames}
          showKeyHints={showKeyHints}
          showFingerNumbers={true}
          handMode={handMode}
          latchMode={latchMode}
          onNoteOn={(midi) => triggerNoteOn(midi, 'pointer', 0.85)}
          onNoteOff={(midi) => triggerNoteOff(midi, 'pointer')}
        />
      </div>

      {/* Templates & Saved Progressions */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            Mẫu vòng hợp âm có sẵn
          </h3>
          <div className="space-y-2">
            {LAB_TEMPLATE_PROGRESSIONS.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  sequencer.stop();
                  setIsPlaying(false);
                  setProgression({
                    ...tpl,
                    id: `prog-${Date.now()}`,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  });
                  setSelectedStepIdx(0);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs transition hover:border-teal-500 hover:bg-teal-50/40"
              >
                <div>
                  <div className="font-bold text-slate-900">{tpl.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {tpl.timeSignature} • {tpl.bpm} BPM • {tpl.instrument.toUpperCase()}
                  </div>
                </div>
                <Download className="h-4 w-4 text-teal-700" />
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            Vòng hợp âm đã lưu ({savedProgressions.length})
          </h3>
          {savedProgressions.length === 0 ? (
            <p className="text-xs text-slate-500">
              Chưa có vòng hợp âm tự tạo nào được lưu. Nhấn nút &ldquo;Lưu&rdquo; ở trên để lưu vào
              IndexedDB ngoại tuyến.
            </p>
          ) : (
            <div className="space-y-2">
              {savedProgressions.map((saved) => (
                <div
                  key={saved.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      sequencer.stop();
                      setIsPlaying(false);
                      setProgression(saved);
                      setSelectedStepIdx(0);
                    }}
                    className="flex-1 text-left"
                  >
                    <div className="font-bold text-slate-900">{saved.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {saved.steps.length} ô nhịp • {saved.timeSignature} • {saved.bpm} BPM
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProgression(saved.id)}
                    className="ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-600"
                    title="Xóa"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
