import React, { useEffect, useMemo, useState } from 'react';
import { Brain, CheckCircle2, Eye, RotateCcw, Sparkles, Trash2, Volume2 } from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import type { AudioConfig } from '../audio/types';
import { useKeyboardInput } from '../hooks/useKeyboardInput';
import { getDueCards, type SrsCard } from '../storage/srs';
import {
  buildChord,
  formatChordNotesText,
  formatFingeringText,
  getChordSymbol,
} from '../theory/chords';
import { gradeChordAttempt } from '../theory/grading';
import { InstrumentControls } from './InstrumentControls';
import { SvgKeyboard } from './SvgKeyboard';

interface SrsReviewViewProps {
  cards: SrsCard[];
  audioConfig: AudioConfig;
  showNoteNames: boolean;
  showKeyHints: boolean;
  latchMode: boolean;
  handMode: 'right' | 'left';
  onAudioConfigChange: (patch: Partial<AudioConfig>) => void;
  onToggleShowKeyHints: () => void;
  onToggleLatchMode: () => void;
  onReviewCard: (card: SrsCard, quality: 1 | 3 | 4 | 5) => void;
  onRemoveCard: (chordId: string) => void;
  onSeedSampleCards: () => void;
}

export const SrsReviewView: React.FC<SrsReviewViewProps> = ({
  cards,
  audioConfig,
  showNoteNames,
  showKeyHints,
  latchMode,
  handMode,
  onAudioConfigChange,
  onToggleShowKeyHints,
  onToggleLatchMode,
  onReviewCard,
  onRemoveCard,
  onSeedSampleCards,
}) => {
  const [revealHint, setRevealHint] = useState(false);
  const [solvedCurrent, setSolvedCurrent] = useState(false);
  const [wrongFlash, setWrongFlash] = useState<number[]>([]);

  const dueCards = useMemo(() => getDueCards(cards, Date.now()), [cards]);
  const currentCard = dueCards[0] ?? null;

  const baseMidi = useMemo(() => {
    if (!currentCard) return 48;
    const min = Math.min(...currentCard.chord.midiNotes);
    return min < 48 ? 36 : 48;
  }, [currentCard]);

  const { activeNotes, triggerNoteOn, triggerNoteOff, clearLatchedAndActive } = useKeyboardInput({
    baseMidi,
    latchMode,
    audioConfig,
    onSustainChange: (sustain) => onAudioConfigChange({ sustain }),
    onSwellChange: (swell) => onAudioConfigChange({ swell }),
  });

  useEffect(() => {
    setRevealHint(false);
    setSolvedCurrent(false);
    setWrongFlash([]);
    clearLatchedAndActive();
  }, [clearLatchedAndActive, currentCard?.chordId]);

  useEffect(() => {
    if (!currentCard || activeNotes.length === 0 || solvedCurrent) return;
    const res = gradeChordAttempt(activeNotes, currentCard.chord);
    if (res.wrongNotes.length > 0) {
      setWrongFlash(res.wrongNotes);
      void audioEngine.playFeedbackTone('error');
      const id = window.setTimeout(() => setWrongFlash([]), 320);
      return () => window.clearTimeout(id);
    }
    if (res.isComplete) {
      setSolvedCurrent(true);
      setRevealHint(true);
      void audioEngine.playFeedbackTone('success');
    }
  }, [activeNotes, currentCard, solvedCurrent]);

  const handleGrade = (quality: 1 | 3 | 4 | 5) => {
    if (!currentCard) return;
    onReviewCard(currentCard, quality);
    clearLatchedAndActive();
    setSolvedCurrent(false);
    setRevealHint(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Brain className="h-5 w-5 text-teal-700" />
            Ôn tập ngắt quãng (SRS)
          </h1>
          <p className="text-xs text-slate-500">
            Những hợp âm bấm sai trong bài học sẽ tự động vào hàng đợi ôn tập theo thuật toán SM-2.
          </p>
        </div>
        <InstrumentControls config={audioConfig} onChange={onAudioConfigChange} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="text-xs text-slate-500">Đến hạn ôn</div>
          <div className="text-xl font-bold text-amber-600">{dueCards.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="text-xs text-slate-500">Tổng thẻ đang theo dõi</div>
          <div className="text-xl font-bold text-slate-900">{cards.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="text-xs text-slate-500">Tổng lượt đúng</div>
          <div className="text-xl font-bold text-emerald-700">
            {cards.reduce((s, c) => s + c.rightCount, 0)}
          </div>
        </div>
      </div>

      {currentCard ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  Sai {currentCard.wrongCount} lần • Đúng {currentCard.rightCount} lần
                </div>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">
                  Bấm hợp âm: {getChordSymbol(currentCard.chord)}
                </h2>
                {revealHint ? (
                  <p className="mt-1 font-mono text-xs text-teal-800">
                    Nốt: {formatChordNotesText(currentCard.chord)} • Ngón:{' '}
                    {formatFingeringText(
                      handMode === 'right'
                        ? currentCard.chord.fingerings.rightHand
                        : currentCard.chord.fingerings.leftHand,
                    )}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    Hãy tự nhớ và bấm trên bàn phím ảo hoặc MIDI.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void audioEngine.playChord(currentCard.chord.midiNotes)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Nghe mẫu
                </button>
                <button
                  type="button"
                  onClick={() => setRevealHint((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {revealHint ? 'Ẩn gợi ý' : 'Xem đèn gợi ý'}
                </button>
                <button
                  type="button"
                  onClick={onToggleLatchMode}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    latchMode
                      ? 'border-purple-600 bg-purple-50 text-purple-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  Giữ phím chuột
                </button>
              </div>
            </div>

            {solvedCurrent && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Chính xác! Chọn mức độ ghi nhớ của bạn để lên lịch ôn tiếp theo:
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleGrade(1)}
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                Quên (10 phút)
              </button>
              <button
                type="button"
                onClick={() => handleGrade(3)}
                className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
              >
                Khó (1 ngày)
              </button>
              <button
                type="button"
                onClick={() => handleGrade(4)}
                className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
              >
                Tốt ({Math.max(1, currentCard.intervalDays || 1)} ngày)
              </button>
              <button
                type="button"
                onClick={() => handleGrade(5)}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Rất dễ ({Math.max(3, Math.round((currentCard.intervalDays || 1) * 2))} ngày)
              </button>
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
              targetChord={revealHint ? currentCard.chord : null}
              wrongNotes={wrongFlash}
              showNoteNames={showNoteNames}
              showKeyHints={showKeyHints}
              showFingerNumbers={revealHint}
              handMode={handMode}
              latchMode={latchMode}
              successGlow={solvedCurrent}
              onNoteOn={(midi) => triggerNoteOn(midi, 'pointer', 0.85)}
              onNoteOff={(midi) => triggerNoteOff(midi, 'pointer')}
            />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-3">
          <Sparkles className="mx-auto h-10 w-10 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900">
            {cards.length === 0
              ? 'Hàng đợi ôn tập SRS hiện đang trống'
              : 'Bạn đã ôn xong toàn bộ hợp âm đến hạn hôm nay!'}
          </h2>
          <p className="mx-auto max-w-md text-xs text-slate-500">
            {cards.length === 0
              ? 'Khi bạn bấm sai hợp âm trong phần Thực hành hoặc Luyện nghe, hệ thống sẽ tự động đưa hợp âm đó vào đây. Bạn cũng có thể nạp bộ thẻ mẫu để thử ngay.'
              : `Tổng cộng ${cards.length} thẻ đang được theo dõi và sẽ tự động xuất hiện khi tới lịch ôn.`}
          </p>
          {cards.length === 0 && (
            <button
              type="button"
              onClick={onSeedSampleCards}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nạp 4 hợp âm mẫu để luyện tập (C, G/B, Cmaj7, G7b9)
            </button>
          )}
        </div>
      )}

      {/* List of tracked cards */}
      {cards.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
            Danh sách hợp âm trong kho SRS ({cards.length})
          </h3>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {cards.map((card) => (
              <div
                key={card.chordId}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {getChordSymbol(card.chord)}
                    <span className="ml-1.5 font-normal text-slate-500">
                      (L{card.chord.level})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Sai: {card.wrongCount} • Chu kỳ: {card.intervalDays}d
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void audioEngine.playChord(card.chord.midiNotes)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-teal-700"
                    title="Nghe hợp âm"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCard(card.chordId)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-600"
                    title="Xóa thẻ"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Export helper for seeding demo cards
export function createSampleSrsCards() {
  return [
    buildChord({ root: 'C', quality: 'maj', level: 1 }),
    buildChord({ root: 'G', quality: 'maj', bassNote: 'B', level: 2 }),
    buildChord({ root: 'C', quality: 'maj7', inversion: 1, level: 3 }),
    buildChord({ root: 'G', quality: '7b9', level: 5 }),
  ];
}
