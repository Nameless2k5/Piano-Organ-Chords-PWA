import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Hand,
  Headphones,
  Layers,
  Music2,
  Play,
  RotateCcw,
  Square,
  Usb,
  Volume2,
} from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import { sequencer } from '../audio/Sequencer';
import type { AudioConfig } from '../audio/types';
import type { LessonSpec } from '../data/curriculum';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import type { LessonProgressRecord, LessonStageId } from '../storage/db';
import {
  CHORD_QUALITY_SPECS,
  detectChordFromMidi,
  formatChordNotesText,
  formatFingeringText,
  getChordSymbol,
  midiToNoteName,
} from '../theory/chords';
import { gradeChordAttempt, gradeSingleNoteAttempt } from '../theory/grading';
import type { ChordDefinition } from '../theory/types';
import { InstrumentControls } from './InstrumentControls';
import { SvgKeyboard } from './SvgKeyboard';

interface LessonWorkspaceProps {
  lesson: LessonSpec;
  progress?: LessonProgressRecord;
  streakDays: number;
  audioConfig: AudioConfig;
  showNoteNames: boolean;
  showKeyHints: boolean;
  latchMode: boolean;
  handMode: 'right' | 'left';
  onAudioConfigChange: (patch: Partial<AudioConfig>) => void;
  onToggleShowNoteNames: () => void;
  onToggleShowKeyHints: () => void;
  onToggleLatchMode: () => void;
  onToggleHandMode: () => void;
  onCompleteStage: (lessonId: string, stage: LessonStageId, accuracy?: number) => void;
  onRecordMistake: (chord: ChordDefinition) => void;
  onRecordQuizResult: (type: 'speed-note' | 'ear-training' | 'song-context', score: number, total: number) => void;
  onBack: () => void;
}

const STAGES: { id: LessonStageId; label: string; shortLabel: string }[] = [
  { id: 'theory', label: '1. Lý thuyết', shortLabel: '1. Lý thuyết' },
  { id: 'listen', label: '2. Nghe & So sánh', shortLabel: '2. Nghe' },
  { id: 'guided', label: '3. Đèn hướng dẫn', shortLabel: '3. Thực hành' },
  { id: 'ear', label: '4. Luyện nghe', shortLabel: '4. Nghe đoán' },
  { id: 'song', label: '5. Vòng hợp âm', shortLabel: '5. Nhịp điệu' },
];

export const LessonWorkspace: React.FC<LessonWorkspaceProps> = ({
  lesson,
  progress,
  streakDays,
  audioConfig,
  showNoteNames,
  showKeyHints,
  latchMode,
  handMode,
  onAudioConfigChange,
  onToggleShowNoteNames,
  onToggleShowKeyHints,
  onToggleLatchMode,
  onToggleHandMode,
  onCompleteStage,
  onRecordMistake,
  onRecordQuizResult,
  onBack,
}) => {
  const [stage, setStage] = useState<LessonStageId>('theory');
  const [selectedChordIdx, setSelectedChordIdx] = useState(0);
  const [guidedIdx, setGuidedIdx] = useState(0);
  const [slowMode, setSlowMode] = useState(false); // [0.7x]
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [showMidiPanel, setShowMidiPanel] = useState(false);
  const [octaveCount, setOctaveCount] = useState<2 | 3>(3);
  const [baseMidi, setBaseMidi] = useState(48); // C3

  // Feedback states
  const [wrongNotesFlash, setWrongNotesFlash] = useState<number[]>([]);
  const [successGlow, setSuccessGlow] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const wrongLockRef = useRef(0);
  const guidedLockRef = useRef(false);

  // Ear training state
  const [earChoices, setEarChoices] = useState<ChordDefinition[]>([]);
  const [earTargetIdx, setEarTargetIdx] = useState(0);
  const [earScore, setEarScore] = useState({ right: 0, total: 0 });
  const [earFeedback, setEarFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Song context state
  const [songPlaying, setSongPlaying] = useState(false);
  const [songStepIdx, setSongStepIdx] = useState(0);
  const [songBeatInBar, setSongBeatInBar] = useState(0);
  const [backingEnabled, setBackingEnabled] = useState(true);
  const [backingStyle, setBackingStyle] = useState<'piano-block' | 'piano-arpeggio' | 'organ-swell'>(
    lesson.recommendedInstrument === 'organ' ? 'organ-swell' : 'piano-arpeggio',
  );
  const [songHits, setSongHits] = useState<Record<number, boolean>>({});

  // Level 0 60s Speed Note Identification drill
  const [speedActive, setSpeedActive] = useState(false);
  const [speedSecondsLeft, setSpeedSecondsLeft] = useState(60);
  const [speedTargetMidi, setSpeedTargetMidi] = useState<number | null>(null);
  const [speedStats, setSpeedStats] = useState({ score: 0, attempts: 0 });

  // Adapt default octaves to narrow mobile screens
  useEffect(() => {
    const updateWidth = () => {
      if (window.innerWidth < 640) {
        setOctaveCount(2);
        setBaseMidi(48);
      } else {
        setOctaveCount(3);
        setBaseMidi(48);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Cleanup sequencer on unmount or lesson change
  useEffect(() => {
    return () => {
      sequencer.stop();
    };
  }, [lesson.id]);

  // Reset lesson local state when changing lessons
  useEffect(() => {
    sequencer.stop();
    setSongPlaying(false);
    setStage('theory');
    setSelectedChordIdx(0);
    setGuidedIdx(0);
    setSongHits({});
    setSpeedActive(false);
    setSpeedTargetMidi(null);
    setEarScore({ right: 0, total: 0 });
    setStatusMessage(null);
    setBackingStyle(lesson.recommendedInstrument === 'organ' ? 'organ-swell' : 'piano-arpeggio');
  }, [lesson]);

  const speedMultiplier = slowMode ? 0.7 : 1;

  const currentFormulaChord =
    stage === 'guided'
      ? lesson.targetChords[guidedIdx] ?? lesson.targetChords[0]
      : stage === 'song'
        ? lesson.progression.steps[songStepIdx]?.chord ?? lesson.targetChords[0]
        : lesson.targetChords[selectedChordIdx] ?? lesson.targetChords[0];

  // Auto-frame baseMidi so the highlighted chord always fits nicely on 2-octave mobile too
  useEffect(() => {
    if (!currentFormulaChord || currentFormulaChord.midiNotes.length === 0) return;
    const minNote = Math.min(...currentFormulaChord.midiNotes);
    const maxNote = Math.max(...currentFormulaChord.midiNotes);
    const span = octaveCount * 12;
    if (minNote < baseMidi || maxNote > baseMidi + span) {
      const targetStart = Math.max(36, Math.floor(minNote / 12) * 12);
      setBaseMidi(targetStart);
    }
  }, [baseMidi, currentFormulaChord, octaveCount]);

  const triggerErrorFeedback = useCallback((badNotes: number[]) => {
    const now = Date.now();
    if (now - wrongLockRef.current < 260) return;
    wrongLockRef.current = now;

    setWrongNotesFlash(badNotes);
    void audioEngine.playFeedbackTone('error');
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(45);
      } catch {
        // Ignore unsupported vibration
      }
    }
    window.setTimeout(() => setWrongNotesFlash([]), 360);
  }, []);

  const handleSpeedNoteTrigger = useCallback(
    (playedMidi: number) => {
      if (!speedActive || speedTargetMidi === null) return;
      const ok = gradeSingleNoteAttempt(playedMidi, speedTargetMidi, true);
      setSpeedStats((prev) => ({
        score: prev.score + (ok ? 1 : 0),
        attempts: prev.attempts + 1,
      }));
      if (ok) {
        void audioEngine.playFeedbackTone('success');
        // Pick next random note in 2 octaves C3..B4 (48..71)
        const nextMidi = 48 + Math.floor(Math.random() * 24);
        setSpeedTargetMidi(nextMidi);
      } else {
        triggerErrorFeedback([playedMidi]);
      }
    },
    [speedActive, speedTargetMidi, triggerErrorFeedback],
  );

  const {
    activeNotes,
    triggerNoteOn,
    triggerNoteOff,
    clearLatchedAndActive,
    midiSupported,
    midiDevices,
    midiConnected,
    midiError,
    selectedMidiId,
    connectMidi,
    selectMidiDevice,
  } = useKeyboardInput({
    baseMidi,
    latchMode,
    audioConfig,
    onSustainChange: (active) => onAudioConfigChange({ sustain: active }),
    onSwellChange: (swell) => onAudioConfigChange({ swell }),
    onNoteTriggered: handleSpeedNoteTrigger,
  });

  // Grade Guided Practice & Song Context & Ear Training when activeNotes change
  useEffect(() => {
    if (activeNotes.length === 0) return;

    if (stage === 'guided' && !guidedLockRef.current) {
      const target = lesson.targetChords[guidedIdx];
      if (!target) return;
      const res = gradeChordAttempt(activeNotes, target);

      if (res.wrongNotes.length > 0 || (res.bassMismatch && activeNotes.length >= target.midiNotes.length)) {
        const bad = res.wrongNotes.length > 0 ? res.wrongNotes : [activeNotes[0]];
        triggerErrorFeedback(bad);
        onRecordMistake(target);
        setStatusMessage(
          res.bassMismatch
            ? `Chú ý nốt trầm (Bass) phải là ${target.bassNote ?? midiToNoteName(target.midiNotes[0]).replace(/\d+$/, '')}!`
            : 'Có nốt lệch công thức — kiểm tra lại phím nháy đỏ.',
        );
        return;
      }

      if (res.isComplete) {
        guidedLockRef.current = true;
        setSuccessGlow(true);
        void audioEngine.playFeedbackTone('success');
        setStatusMessage(`Chính xác! ${getChordSymbol(target)}`);

        window.setTimeout(() => {
          setSuccessGlow(false);
          clearLatchedAndActive();
          if (guidedIdx + 1 < lesson.targetChords.length) {
            setGuidedIdx((i) => i + 1);
            setStatusMessage(null);
          } else {
            onCompleteStage(lesson.id, 'guided', 100);
            setStatusMessage('Tuyệt vời! Bạn đã hoàn thành toàn bộ hợp âm bài này.');
          }
          guidedLockRef.current = false;
        }, 620);
      }
    }

    if (stage === 'song' && songPlaying) {
      const step = lesson.progression.steps[songStepIdx];
      if (!step || songHits[songStepIdx]) return;
      const res = gradeChordAttempt(activeNotes, step.chord);
      if (res.isComplete) {
        setSongHits((prev) => ({ ...prev, [songStepIdx]: true }));
        setSuccessGlow(true);
        window.setTimeout(() => setSuccessGlow(false), 320);
      }
    }

    if (stage === 'ear' && earFeedback === 'idle' && earChoices.length > 0) {
      const mystery = earChoices[earTargetIdx];
      if (!mystery) return;
      const res = gradeChordAttempt(activeNotes, mystery, 'pitch-class');
      if (res.isComplete) {
        setEarFeedback('correct');
        void audioEngine.playFeedbackTone('success');
        const nextRight = earScore.right + 1;
        const nextTotal = earScore.total + 1;
        setEarScore({ right: nextRight, total: nextTotal });
        if (nextTotal >= 4) {
          onCompleteStage(lesson.id, 'ear', Math.round((nextRight / nextTotal) * 100));
          onRecordQuizResult('ear-training', nextRight, nextTotal);
        }
      }
    }
  }, [
    activeNotes,
    clearLatchedAndActive,
    earChoices,
    earFeedback,
    earScore,
    earTargetIdx,
    guidedIdx,
    lesson,
    onCompleteStage,
    onRecordMistake,
    onRecordQuizResult,
    songHits,
    songPlaying,
    songStepIdx,
    stage,
    triggerErrorFeedback,
  ]);

  // Setup Ear Training round
  const setupEarRound = useCallback(
    (autoPlay = true) => {
      const pool = [...lesson.targetChords];
      if (pool.length === 0) return;
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(4, pool.length));
      const targetIndex = Math.floor(Math.random() * shuffled.length);
      setEarChoices(shuffled);
      setEarTargetIdx(targetIndex);
      setEarFeedback('idle');
      clearLatchedAndActive();
      if (autoPlay && shuffled[targetIndex]) {
        void audioEngine.playChord(shuffled[targetIndex].midiNotes, {
          arpeggio: slowMode,
          speed: speedMultiplier,
        });
      }
    },
    [clearLatchedAndActive, lesson.targetChords, slowMode, speedMultiplier],
  );

  useEffect(() => {
    if (stage === 'ear' && earChoices.length === 0) {
      setupEarRound(false);
    }
  }, [earChoices.length, setupEarRound, stage]);

  // Speed Note Drill 60s countdown
  useEffect(() => {
    if (!speedActive) return;
    if (speedSecondsLeft <= 0) {
      setSpeedActive(false);
      onRecordQuizResult('speed-note', speedStats.score, Math.max(1, speedStats.attempts));
      onCompleteStage(
        lesson.id,
        'song',
        Math.round((speedStats.score / Math.max(1, speedStats.attempts)) * 100),
      );
      return;
    }
    const id = window.setTimeout(() => setSpeedSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [lesson.id, onCompleteStage, onRecordQuizResult, speedActive, speedSecondsLeft, speedStats]);

  // Standalone Metronome toggle when not playing Song Context
  const toggleMetronome = () => {
    if (songPlaying) {
      setMetronomeOn((m) => {
        const next = !m;
        sequencer.updateOptions({ metronomeEnabled: next });
        return next;
      });
      return;
    }
    if (metronomeOn) {
      sequencer.stop();
      setMetronomeOn(false);
    } else {
      setMetronomeOn(true);
      void sequencer.start({
        steps: lesson.progression.steps.map((s, i) => ({
          id: `m-${i}`,
          chord: s.chord,
          beats: s.beats,
          roman: s.roman,
        })),
        bpm: lesson.progression.bpm,
        timeSignature: lesson.progression.timeSignature,
        speedMultiplier,
        metronomeEnabled: true,
        backingEnabled: false,
      });
    }
  };

  // Start / Stop Song Context progression loop
  const toggleSongContext = () => {
    if (songPlaying) {
      sequencer.stop();
      setSongPlaying(false);
      const hitsCount = Object.values(songHits).filter(Boolean).length;
      if (hitsCount > 0) {
        const acc = Math.round((hitsCount / lesson.progression.steps.length) * 100);
        onRecordQuizResult('song-context', hitsCount, lesson.progression.steps.length);
        if (hitsCount >= Math.ceil(lesson.progression.steps.length / 2)) {
          onCompleteStage(lesson.id, 'song', acc);
        }
      }
      return;
    }

    setSongHits({});
    setSongStepIdx(0);
    setSongBeatInBar(0);
    setSongPlaying(true);
    setMetronomeOn(true);

    void sequencer.start({
      steps: lesson.progression.steps.map((s, i) => ({
        id: `song-${i}`,
        chord: s.chord,
        beats: s.beats,
        roman: s.roman,
      })),
      bpm: lesson.progression.bpm,
      timeSignature: lesson.progression.timeSignature,
      speedMultiplier,
      metronomeEnabled: true,
      backingEnabled,
      backingStyle,
      instrument: audioConfig.instrument,
      onBeat: (ev) => {
        setSongStepIdx(ev.stepIndex);
        setSongBeatInBar(ev.beatInBar);
        if (ev.stepIndex === lesson.progression.steps.length - 1 && ev.beatInBar === 2) {
          onCompleteStage(lesson.id, 'song', 90);
        }
      },
    });
  };

  useEffect(() => {
    if (songPlaying) {
      sequencer.updateOptions({
        speedMultiplier,
        backingEnabled,
        backingStyle,
        metronomeEnabled: metronomeOn,
      });
    }
  }, [backingEnabled, backingStyle, metronomeOn, slowMode, songPlaying, speedMultiplier]);

  const handleStageSwitch = (nextStage: LessonStageId) => {
    if (stage === 'theory' || stage === 'listen') {
      onCompleteStage(lesson.id, stage, 100);
    }
    if (nextStage !== 'song' && songPlaying) {
      sequencer.stop();
      setSongPlaying(false);
    }
    clearLatchedAndActive();
    setStatusMessage(null);
    setStage(nextStage);
  };

  const completedStages = useMemo(
    () => new Set<LessonStageId>(progress?.completedStages ?? []),
    [progress],
  );
  const progressPct = Math.round((completedStages.size / 5) * 100);

  const detectedLiveChords = useMemo(() => detectChordFromMidi(activeNotes), [activeNotes]);

  const keyboardTargetChord: ChordDefinition | null =
    stage === 'ear' || speedActive ? null : currentFormulaChord;

  return (
    <div className="space-y-4">
      {/* Top Bar matching PDF Wireframe: [<- Level X] Title [Piano|Organ] */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => {
              sequencer.stop();
              onBack();
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Level {lesson.level}
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {lesson.orderLabel}: {lesson.title}
            </h1>
            <p className="text-xs text-slate-500">{lesson.subtitle}</p>
          </div>
        </div>

        <InstrumentControls config={audioConfig} onChange={onAudioConfigChange} />
      </div>

      {/* Formula & Fingering Card matching PDF Wireframe */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 overflow-x-auto">
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="font-semibold text-slate-500">Công thức:</span>
              {lesson.progression.steps.map((step, idx) => {
                const symbol = getChordSymbol(step.chord);
                const notesTxt = formatChordNotesText(step.chord);
                const isFocused =
                  (stage === 'song' && songStepIdx === idx) ||
                  (stage !== 'song' && currentFormulaChord.chordId === step.chord.chordId);
                return (
                  <React.Fragment key={`${step.chord.chordId}-${idx}`}>
                    {idx > 0 && <span className="text-slate-400">→</span>}
                    <button
                      type="button"
                      onClick={() => {
                        const found = lesson.targetChords.findIndex(
                          (c) => c.chordId === step.chord.chordId,
                        );
                        if (found >= 0) setSelectedChordIdx(found);
                        void audioEngine.playChord(step.chord.midiNotes, {
                          speed: speedMultiplier,
                        });
                      }}
                      className={`rounded-lg px-2 py-0.5 font-mono text-xs font-semibold transition ${
                        isFocused
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-800 hover:bg-teal-50'
                      }`}
                    >
                      {symbol} ({notesTxt})
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-500">
                Gợi ý ngón ({handMode === 'right' ? 'Tay phải' : 'Tay trái'}):
              </span>
              {lesson.progression.steps.map((step, idx) => {
                const fingers =
                  handMode === 'right'
                    ? step.chord.fingerings.rightHand
                    : step.chord.fingerings.leftHand;
                return (
                  <span
                    key={`f-${idx}`}
                    className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700"
                  >
                    {formatFingeringText(fingers)}
                  </span>
                );
              })}
              <button
                type="button"
                onClick={onToggleHandMode}
                className="ml-1 inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <Hand className="h-3 w-3" />
                Đổi {handMode === 'right' ? 'Tay trái' : 'Tay phải'}
              </button>
            </div>
          </div>
        </div>

        {/* Action Toolbar: [Nghe mẫu] [Rải nốt] [0.7x] [Metronome] [Ẩn tên nốt] [MIDI] */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() =>
              void audioEngine.playChord(currentFormulaChord.midiNotes, {
                arpeggio: false,
                speed: speedMultiplier,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Nghe mẫu
          </button>

          <button
            type="button"
            onClick={() =>
              void audioEngine.playChord(currentFormulaChord.midiNotes, {
                arpeggio: true,
                speed: speedMultiplier,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
          >
            <Music2 className="h-3.5 w-3.5" />
            Rải nốt
          </button>

          <button
            type="button"
            onClick={() => setSlowMode((s) => !s)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              slowMode
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            0.7x {slowMode ? 'Chậm' : ''}
          </button>

          <button
            type="button"
            onClick={toggleMetronome}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              metronomeOn
                ? 'border-amber-500 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Metronome {metronomeOn ? `(${lesson.progression.bpm})` : ''}
          </button>

          <button
            type="button"
            onClick={onToggleShowNoteNames}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {showNoteNames ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showNoteNames ? 'Ẩn tên nốt' : 'Hiện tên nốt'}
          </button>

          <button
            type="button"
            onClick={onToggleLatchMode}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              latchMode
                ? 'border-purple-600 bg-purple-50 text-purple-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
            title="Giữ phím khi bấm từng nốt bằng chuột"
          >
            <Layers className="h-3.5 w-3.5" />
            Giữ phím chuột
          </button>

          <button
            type="button"
            onClick={() => {
              setShowMidiPanel((v) => !v);
              if (!midiConnected) void connectMidi();
            }}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              midiConnected
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Usb className="h-3.5 w-3.5" />
            MIDI {midiConnected ? `(${midiDevices.length})` : ''}
          </button>
        </div>

        {/* Optional Web MIDI dropdown panel */}
        {showMidiPanel && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            {!midiSupported ? (
              <span className="text-amber-700">
                Trình duyệt chưa hỗ trợ Web MIDI API. Dùng Chrome/Edge trên máy tính hoặc Android để
                nối đàn thật qua USB/Bluetooth.
              </span>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-700">Thiết bị MIDI:</span>
                  {midiDevices.length === 0 ? (
                    <span className="text-slate-500">Chưa phát hiện đàn MIDI nào.</span>
                  ) : (
                    <select
                      value={selectedMidiId}
                      onChange={(e) => selectMidiDevice(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="all">Tất cả thiết bị ({midiDevices.length})</option>
                      {midiDevices.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void connectMidi()}
                  className="rounded-lg bg-slate-800 px-2.5 py-1 font-semibold text-white hover:bg-slate-900"
                >
                  Quét lại MIDI
                </button>
              </>
            )}
            {midiError && <div className="w-full text-red-600">{midiError}</div>}
          </div>
        )}
      </div>

      {/* 5-Stage Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {STAGES.map((s) => {
          const isCurrent = stage === s.id;
          const isDone = completedStages.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleStageSwitch(s.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                isCurrent
                  ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                  : isDone
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {isDone && !isCurrent && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
              <span className="hidden sm:inline">{s.label}</span>
              <span className="sm:hidden">{s.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Stage Workspace Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        {stage === 'theory' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2">
                <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
                  Lý thuyết trực quan
                </h2>
                <p className="text-sm leading-relaxed text-slate-700">{lesson.theorySummaryVi}</p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {lesson.theoryBulletsVi.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-3 md:w-72">
                <div className="text-xs font-semibold text-slate-500">Hợp âm đang xem</div>
                <div className="mt-0.5 text-lg font-bold text-slate-900">
                  {getChordSymbol(currentFormulaChord)}
                </div>
                <div className="text-xs text-slate-600">
                  {CHORD_QUALITY_SPECS[currentFormulaChord.quality].displayNameVi} •{' '}
                  {CHORD_QUALITY_SPECS[currentFormulaChord.quality].stepFormulaVi}
                </div>
                <div className="mt-2 font-mono text-xs text-slate-700">
                  Nốt: {formatChordNotesText(currentFormulaChord)} | Ngón:{' '}
                  {formatFingeringText(
                    handMode === 'right'
                      ? currentFormulaChord.fingerings.rightHand
                      : currentFormulaChord.fingerings.leftHand,
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {lesson.targetChords.map((chord, idx) => (
                <button
                  key={`${chord.chordId}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedChordIdx(idx);
                    void audioEngine.playChord(chord.midiNotes, { speed: speedMultiplier });
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    selectedChordIdx === idx
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {getChordSymbol(chord)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onCompleteStage(lesson.id, 'theory', 100);
                  handleStageSwitch('listen');
                }}
                className="ml-auto inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Sang bước 2: Nghe &amp; So sánh
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {stage === 'listen' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
                Nghe đối chiếu &amp; Rải nốt
              </h2>
              <button
                type="button"
                onClick={() => {
                  onCompleteStage(lesson.id, 'listen', 100);
                  handleStageSwitch('guided');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Sang bước 3: Đèn hướng dẫn
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {lesson.comparePairs.map((pair, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5"
                >
                  <div className="text-sm font-bold text-slate-900">{pair.title}</div>
                  <p className="text-xs text-slate-600">{pair.explanationVi}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const found = lesson.targetChords.findIndex(
                          (c) => c.chordId === pair.chordA.chordId,
                        );
                        if (found >= 0) setSelectedChordIdx(found);
                        void audioEngine.playChord(pair.chordA.midiNotes, {
                          arpeggio: false,
                          speed: speedMultiplier,
                        });
                      }}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:border-teal-500"
                    >
                      ▶ {getChordSymbol(pair.chordA)} (Block)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void audioEngine.playChord(pair.chordA.midiNotes, {
                          arpeggio: true,
                          speed: speedMultiplier,
                        })
                      }
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-teal-800 hover:border-teal-500"
                    >
                      Rải {getChordSymbol(pair.chordA)}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const found = lesson.targetChords.findIndex(
                          (c) => c.chordId === pair.chordB.chordId,
                        );
                        if (found >= 0) setSelectedChordIdx(found);
                        void audioEngine.playChord(pair.chordB.midiNotes, {
                          arpeggio: false,
                          speed: speedMultiplier,
                        });
                      }}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:border-amber-500"
                    >
                      ▶ {getChordSymbol(pair.chordB)} (Block)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {stage === 'guided' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
                  Thực hành theo đèn hướng dẫn ({guidedIdx + 1}/{lesson.targetChords.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Hãy bấm đủ bộ nốt của hợp âm{' '}
                  <strong className="text-slate-900">
                    {getChordSymbol(currentFormulaChord)} ({formatChordNotesText(currentFormulaChord)})
                  </strong>{' '}
                  bằng cảm ứng, phím máy tính hoặc đàn MIDI.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGuidedIdx((i) => Math.max(0, i - 1))}
                  disabled={guidedIdx === 0}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearLatchedAndActive();
                    setGuidedIdx((i) => (i + 1) % lesson.targetChords.length);
                    setStatusMessage(null);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hợp âm tiếp
                </button>
                <button
                  type="button"
                  onClick={clearLatchedAndActive}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Xóa phím
                </button>
              </div>
            </div>

            {statusMessage && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                  statusMessage.includes('Chính xác') || statusMessage.includes('Tuyệt vời')
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {statusMessage}
              </div>
            )}
          </div>
        )}

        {stage === 'ear' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
                  Luyện nghe hợp âm (Ear Training)
                </h2>
                <p className="text-xs text-slate-600">
                  Nghe hợp âm mẫu rồi chọn đáp án bên dưới hoặc bấm trực tiếp hợp âm đó trên bàn phím!
                </p>
              </div>
              <div className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800">
                Điểm: {earScore.right}/{earScore.total}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = earChoices[earTargetIdx];
                  if (target) {
                    void audioEngine.playChord(target.midiNotes, {
                      arpeggio: false,
                      speed: speedMultiplier,
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                <Headphones className="h-4 w-4" />
                Phát lại hợp âm bí mật
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = earChoices[earTargetIdx];
                  if (target) {
                    void audioEngine.playChord(target.midiNotes, {
                      arpeggio: true,
                      speed: 0.7,
                    });
                  }
                }}
                className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                Gợi ý rải chậm (0.7x)
              </button>
              <button
                type="button"
                onClick={() => setupEarRound(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Câu mới
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {earChoices.map((choice, idx) => {
                const isTarget = idx === earTargetIdx;
                let btnStyle = 'border-slate-200 bg-white text-slate-800 hover:border-teal-500';
                if (earFeedback !== 'idle') {
                  if (isTarget) {
                    btnStyle = 'border-emerald-600 bg-emerald-50 text-emerald-900';
                  } else if (earFeedback === 'wrong') {
                    btnStyle = 'border-slate-200 bg-slate-50 text-slate-400';
                  }
                }
                return (
                  <button
                    key={`${choice.chordId}-${idx}`}
                    type="button"
                    disabled={earFeedback !== 'idle'}
                    onClick={() => {
                      const nextTotal = earScore.total + 1;
                      if (isTarget) {
                        const nextRight = earScore.right + 1;
                        setEarFeedback('correct');
                        setEarScore({ right: nextRight, total: nextTotal });
                        void audioEngine.playFeedbackTone('success');
                        if (nextTotal >= 4) {
                          onCompleteStage(lesson.id, 'ear', Math.round((nextRight / nextTotal) * 100));
                          onRecordQuizResult('ear-training', nextRight, nextTotal);
                        }
                      } else {
                        setEarFeedback('wrong');
                        setEarScore({ right: earScore.right, total: nextTotal });
                        void audioEngine.playFeedbackTone('error');
                        const mystery = earChoices[earTargetIdx];
                        if (mystery) onRecordMistake(mystery);
                      }
                    }}
                    className={`rounded-xl border px-3 py-3 text-sm font-bold transition ${btnStyle}`}
                  >
                    {getChordSymbol(choice)}
                  </button>
                );
              })}
            </div>

            {earFeedback !== 'idle' && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                  earFeedback === 'correct'
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {earFeedback === 'correct'
                  ? `Chính xác! Đó là hợp âm ${getChordSymbol(earChoices[earTargetIdx])}.`
                  : `Đáp án đúng là ${getChordSymbol(earChoices[earTargetIdx])}. Đã thêm vào hàng đợi ôn tập SRS!`}
              </div>
            )}
          </div>
        )}

        {stage === 'song' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-teal-700">
                  {lesson.progression.title}
                </h2>
                <p className="text-xs text-slate-600">
                  Nhịp {lesson.progression.timeSignature} • {lesson.progression.bpm} BPM • Bấm hợp
                  âm đúng khi đầu phát đi qua từng ô nhịp.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={backingStyle}
                  onChange={(e) =>
                    setBackingStyle(
                      e.target.value as 'piano-block' | 'piano-arpeggio' | 'organ-swell',
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <option value="piano-arpeggio">Đệm Piano Rải (Arpeggio)</option>
                  <option value="piano-block">Đệm Piano Block</option>
                  <option value="organ-swell">Đệm Organ Block / Swell</option>
                </select>

                <button
                  type="button"
                  onClick={() => setBackingEnabled((b) => !b)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    backingEnabled
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Backing: {backingEnabled ? 'BẬT' : 'TẮT'}
                </button>

                <button
                  type="button"
                  onClick={toggleSongContext}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold text-white transition ${
                    songPlaying
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-teal-700 hover:bg-teal-800'
                  }`}
                >
                  {songPlaying ? (
                    <>
                      <Square className="h-3.5 w-3.5" /> Dừng
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Phát vòng hợp âm
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 4-bar visual playhead */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {lesson.progression.steps.map((step, idx) => {
                const isActiveBar = songPlaying && songStepIdx === idx;
                const isHit = songHits[idx];
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3 transition ${
                      isActiveBar
                        ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/30'
                        : isHit
                          ? 'border-emerald-300 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span>Ô {idx + 1} ({step.roman})</span>
                      {isHit && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                    </div>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      {getChordSymbol(step.chord)}
                    </div>
                    {isActiveBar && (
                      <div className="mt-2 flex gap-1">
                        {Array.from({ length: step.beats }).map((_, b) => (
                          <span
                            key={b}
                            className={`h-1.5 flex-1 rounded-full ${
                              b === songBeatInBar ? 'bg-teal-700' : 'bg-teal-200'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Level 0 60-second Speed Note Identification Challenge */}
            {lesson.hasSpeedNoteDrill && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase text-blue-800">
                      Đầu ra Level 0: Nhận diện nốt tốc độ (60 giây)
                    </div>
                    <div className="text-xs text-blue-700">
                      Nhấn đúng phím phát sáng trên bàn phím (phạm vi 2 quãng tám C3–B4).
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {speedActive ? (
                      <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                        <span className="rounded-lg bg-white px-2.5 py-1">
                          ⏱ {speedSecondsLeft}s
                        </span>
                        <span className="rounded-lg bg-white px-2.5 py-1">
                          Đúng: {speedStats.score}/{speedStats.attempts}
                        </span>
                        {speedTargetMidi !== null && (
                          <span className="rounded-lg bg-blue-700 px-2.5 py-1 text-white">
                            Tìm nốt: {midiToNoteName(speedTargetMidi)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSpeedStats({ score: 0, attempts: 0 });
                          setSpeedSecondsLeft(60);
                          setSpeedTargetMidi(48 + Math.floor(Math.random() * 24));
                          setSpeedActive(true);
                        }}
                        className="rounded-xl bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                      >
                        Bắt đầu thử thách 60s
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Keyboard Controls Strip + Persistent Multi-touch SVG Keyboard */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBaseMidi((m) => Math.max(36, m - 12))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold hover:bg-slate-50"
            >
              ← Quãng thấp
            </button>
            <span className="font-mono font-semibold text-slate-700">
              {midiToNoteName(baseMidi)} – {midiToNoteName(baseMidi + octaveCount * 12)}
            </span>
            <button
              type="button"
              onClick={() => setBaseMidi((m) => Math.min(60, m + 12))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-semibold hover:bg-slate-50"
            >
              Quãng cao →
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {detectedLiveChords.length > 0 && (
              <span className="rounded-lg bg-teal-50 px-2.5 py-1 font-semibold text-teal-800">
                Đang bấm: {detectedLiveChords[0]}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleShowKeyHints}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
            >
              {showKeyHints ? 'Ẩn phím tắt PC' : 'Hiện phím tắt PC'}
            </button>
          </div>
        </div>

        <SvgKeyboard
          startMidi={baseMidi}
          octaveCount={octaveCount}
          activeNotes={activeNotes}
          targetChord={keyboardTargetChord}
          highlightNoteMidi={speedActive ? speedTargetMidi : null}
          wrongNotes={wrongNotesFlash}
          showNoteNames={showNoteNames}
          showKeyHints={showKeyHints}
          showFingerNumbers={stage === 'guided' || stage === 'theory'}
          handMode={handMode}
          latchMode={latchMode}
          successGlow={successGlow}
          onNoteOn={(midi) => triggerNoteOn(midi, 'pointer', 0.85)}
          onNoteOff={(midi) => triggerNoteOff(midi, 'pointer')}
        />
      </div>

      {/* Footer Progress Bar matching PDF Wireframe */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-xs">
        <div className="flex flex-1 items-center gap-3 min-w-[220px]">
          <span className="font-bold text-slate-700 shrink-0">Tiến độ bài:</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-700 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-bold text-teal-800 shrink-0">{progressPct}%</span>
        </div>

        <div className="flex items-center gap-1.5 font-bold text-amber-700">
          <Flame className="h-4 w-4 text-amber-500" />
          Chuỗi ngày: {streakDays}
        </div>
      </div>
    </div>
  );
};
