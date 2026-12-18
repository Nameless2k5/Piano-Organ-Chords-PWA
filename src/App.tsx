import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Brain,
  Download,
  Flame,
  GraduationCap,
  Music,
  Sliders,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { AudioConfig } from './audio/types';
import { ChordDictionary } from './components/ChordDictionary';
import { LessonWorkspace } from './components/LessonWorkspace';
import { LevelRoadmap } from './components/LevelRoadmap';
import { ProgressionLab } from './components/ProgressionLab';
import { createSampleSrsCards, SrsReviewView } from './components/SrsReviewView';
import type { LessonSpec } from './data/curriculum';
import {
  addQuizResult,
  DEFAULT_PREFERENCES,
  deleteProgression,
  deleteSrsCard,
  getAllLessonProgress,
  getAllProgressions,
  getAllSrsCards,
  getPreferences,
  getStreakMeta,
  type LessonProgressRecord,
  type LessonStageId,
  saveLessonProgress,
  savePreferences,
  saveProgression,
  saveSrsCard,
  touchPracticeStreak,
  type UserPreferences,
} from './storage/db';
import {
  createSrsCard,
  getDueCards,
  recordChordMistake,
  reviewSrsCard,
  type SrsCard,
  type StreakMeta,
} from './storage/srs';
import type { ChordDefinition, Progression } from './theory/types';

type TabId = 'roadmap' | 'dictionary' | 'srs' | 'lab';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('roadmap');
  const [selectedLesson, setSelectedLesson] = useState<LessonSpec | null>(null);

  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [progressMap, setProgressMap] = useState<Map<string, LessonProgressRecord>>(new Map());
  const [srsCards, setSrsCards] = useState<SrsCard[]>([]);
  const [savedProgressions, setSavedProgressions] = useState<Progression[]>([]);
  const [streak, setStreak] = useState<StreakMeta>({
    currentStreak: 0,
    longestStreak: 0,
    lastPracticeDate: '',
  });
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Hydrate all state from IndexedDB on startup
  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedPrefs, loadedProgress, loadedSrs, loadedProgs, loadedStreak] =
        await Promise.all([
          getPreferences(),
          getAllLessonProgress(),
          getAllSrsCards(),
          getAllProgressions(),
          getStreakMeta(),
        ]);
      if (!active) return;
      setPrefs(loadedPrefs);
      const pMap = new Map<string, LessonProgressRecord>();
      loadedProgress.forEach((rec) => pMap.set(rec.lessonId, rec));
      setProgressMap(pMap);
      setSrsCards(loadedSrs);
      setSavedProgressions(loadedProgs);
      setStreak(loadedStreak);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Network status & PWA beforeinstallprompt listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      void savePreferences(next);
      return next;
    });
  }, []);

  const audioConfig: AudioConfig = useMemo(
    () => ({
      instrument: prefs.instrument,
      sustain: false,
      reverbMix: prefs.reverbMix,
      organPreset: prefs.organPreset,
      swell: prefs.swell,
      rotary: prefs.rotary,
    }),
    [prefs],
  );

  const [sustainPedal, setSustainPedal] = useState(false);
  const fullAudioConfig: AudioConfig = useMemo(
    () => ({ ...audioConfig, sustain: sustainPedal }),
    [audioConfig, sustainPedal],
  );

  const handleAudioConfigChange = useCallback(
    (patch: Partial<AudioConfig>) => {
      if (patch.sustain !== undefined) {
        setSustainPedal(patch.sustain);
      }
      const prefPatch: Partial<UserPreferences> = {};
      if (patch.instrument !== undefined) prefPatch.instrument = patch.instrument;
      if (patch.organPreset !== undefined) prefPatch.organPreset = patch.organPreset;
      if (patch.swell !== undefined) prefPatch.swell = patch.swell;
      if (patch.reverbMix !== undefined) prefPatch.reverbMix = patch.reverbMix;
      if (patch.rotary !== undefined) prefPatch.rotary = patch.rotary;
      if (Object.keys(prefPatch).length > 0) {
        updatePrefs(prefPatch);
      }
    },
    [updatePrefs],
  );

  const handleCompleteStage = useCallback(
    (lessonId: string, stage: LessonStageId, accuracy = 100) => {
      const lessonLevel = (selectedLesson?.level ?? 0) as LessonProgressRecord['level'];
      setProgressMap((prev) => {
        const nextMap = new Map(prev);
        const existing = nextMap.get(lessonId);
        const mergedStages = Array.from(
          new Set<LessonStageId>([...(existing?.completedStages ?? []), stage]),
        );
        const updated: LessonProgressRecord = {
          lessonId,
          level: existing?.level ?? lessonLevel,
          completedStages: mergedStages,
          bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, accuracy),
          completedAt:
            mergedStages.length >= 5
              ? existing?.completedAt ?? Date.now()
              : existing?.completedAt,
          updatedAt: Date.now(),
        };
        nextMap.set(lessonId, updated);
        void saveLessonProgress(updated);
        return nextMap;
      });

      void touchPracticeStreak().then((nextStreak) => setStreak(nextStreak));
    },
    [selectedLesson],
  );

  const handleRecordMistake = useCallback((chord: ChordDefinition) => {
    setSrsCards((prev) => {
      const existing = prev.find((c) => c.chordId === chord.chordId);
      const updatedCard = recordChordMistake(existing, chord, Date.now());
      void saveSrsCard(updatedCard);
      if (existing) {
        return prev.map((c) => (c.chordId === chord.chordId ? updatedCard : c));
      }
      return [updatedCard, ...prev];
    });
  }, []);

  const handleReviewSrsCard = useCallback((card: SrsCard, quality: 1 | 3 | 4 | 5) => {
    const updated = reviewSrsCard(card, quality, Date.now());
    setSrsCards((prev) => prev.map((c) => (c.chordId === card.chordId ? updated : c)));
    void saveSrsCard(updated);
    void touchPracticeStreak().then((nextStreak) => setStreak(nextStreak));
  }, []);

  const handleRemoveSrsCard = useCallback((chordId: string) => {
    setSrsCards((prev) => prev.filter((c) => c.chordId !== chordId));
    void deleteSrsCard(chordId);
  }, []);

  const handleSeedSrs = useCallback(() => {
    const samples = createSampleSrsCards().map((ch) => createSrsCard(ch, Date.now()));
    setSrsCards(samples);
    samples.forEach((card) => void saveSrsCard(card));
  }, []);

  const handleSaveProgression = useCallback((prog: Progression) => {
    setSavedProgressions((prev) => {
      const filtered = prev.filter((p) => p.id !== prog.id);
      return [prog, ...filtered];
    });
    void saveProgression(prog);
  }, []);

  const handleDeleteProgression = useCallback((id: string) => {
    setSavedProgressions((prev) => prev.filter((p) => p.id !== id));
    void deleteProgression(id);
  }, []);

  const handleSelectLesson = useCallback(
    (lesson: LessonSpec) => {
      setSelectedLesson(lesson);
      setActiveTab('roadmap');
      if (lesson.recommendedInstrument === 'organ') {
        updatePrefs({
          instrument: 'organ',
          organPreset: lesson.recommendedOrganPreset ?? prefs.organPreset,
        });
      }
    },
    [prefs.organPreset, updatePrefs],
  );

  const dueSrsCount = useMemo(() => getDueCards(srsCards, Date.now()).length, [srsCards]);

  const navItems: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'roadmap', label: 'Lộ trình', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'dictionary', label: 'Từ điển', icon: <BookOpen className="h-4 w-4" /> },
    {
      id: 'srs',
      label: 'Ôn tập SRS',
      icon: <Brain className="h-4 w-4" />,
      badge: dueSrsCount > 0 ? dueSrsCount : undefined,
    },
    { id: 'lab', label: 'Progression Lab', icon: <Sliders className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-8">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
              <Music className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-slate-900">
                Hợp Âm Studio
              </div>
              <div className="text-[11px] text-slate-500">Piano &amp; Organ PWA</div>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id !== 'roadmap') setSelectedLesson(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                        isActive ? 'bg-white text-teal-800' : 'bg-amber-400 text-slate-900'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right status pills */}
          <div className="flex items-center gap-2">
            <span
              className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-200"
              title="Chuỗi ngày luyện tập liên tiếp"
            >
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              {streak.currentStreak} ngày
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-200 text-slate-800 border border-slate-300'
              }`}
              title={isOnline ? 'Đang kết nối mạng' : 'Chế độ ngoại tuyến (Offline)'}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span className="hidden sm:inline">{isOnline ? 'Sẵn sàng' : 'Ngoại tuyến'}</span>
            </span>

            {installPrompt && (
              <button
                type="button"
                onClick={async () => {
                  await installPrompt.prompt();
                  await installPrompt.userChoice;
                  setInstallPrompt(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Cài PWA
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6">
        {activeTab === 'roadmap' &&
          (selectedLesson ? (
            <LessonWorkspace
              lesson={selectedLesson}
              progress={progressMap.get(selectedLesson.id)}
              streakDays={streak.currentStreak}
              audioConfig={fullAudioConfig}
              showNoteNames={prefs.showNoteNames}
              showKeyHints={prefs.showKeyHints}
              latchMode={prefs.latchMode}
              handMode={prefs.handMode}
              onAudioConfigChange={handleAudioConfigChange}
              onToggleShowNoteNames={() => updatePrefs({ showNoteNames: !prefs.showNoteNames })}
              onToggleShowKeyHints={() => updatePrefs({ showKeyHints: !prefs.showKeyHints })}
              onToggleLatchMode={() => updatePrefs({ latchMode: !prefs.latchMode })}
              onToggleHandMode={() =>
                updatePrefs({ handMode: prefs.handMode === 'right' ? 'left' : 'right' })
              }
              onCompleteStage={handleCompleteStage}
              onRecordMistake={handleRecordMistake}
              onRecordQuizResult={(type, score, total) => {
                void addQuizResult({
                  type,
                  level: selectedLesson.level,
                  score,
                  total,
                  accuracy: Math.round((score / Math.max(1, total)) * 100),
                  timestamp: Date.now(),
                });
              }}
              onBack={() => setSelectedLesson(null)}
            />
          ) : (
            <LevelRoadmap
              progressMap={progressMap}
              streakDays={streak.currentStreak}
              dueSrsCount={dueSrsCount}
              onSelectLesson={handleSelectLesson}
              onOpenSrs={() => setActiveTab('srs')}
            />
          ))}

        {activeTab === 'dictionary' && (
          <ChordDictionary
            audioConfig={fullAudioConfig}
            showNoteNames={prefs.showNoteNames}
            showKeyHints={prefs.showKeyHints}
            latchMode={prefs.latchMode}
            handMode={prefs.handMode}
            onAudioConfigChange={handleAudioConfigChange}
            onToggleShowKeyHints={() => updatePrefs({ showKeyHints: !prefs.showKeyHints })}
            onToggleHandMode={() =>
              updatePrefs({ handMode: prefs.handMode === 'right' ? 'left' : 'right' })
            }
            onToggleLatchMode={() => updatePrefs({ latchMode: !prefs.latchMode })}
          />
        )}

        {activeTab === 'srs' && (
          <SrsReviewView
            cards={srsCards}
            audioConfig={fullAudioConfig}
            showNoteNames={prefs.showNoteNames}
            showKeyHints={prefs.showKeyHints}
            latchMode={prefs.latchMode}
            handMode={prefs.handMode}
            onAudioConfigChange={handleAudioConfigChange}
            onToggleShowKeyHints={() => updatePrefs({ showKeyHints: !prefs.showKeyHints })}
            onToggleLatchMode={() => updatePrefs({ latchMode: !prefs.latchMode })}
            onReviewCard={handleReviewSrsCard}
            onRemoveCard={handleRemoveSrsCard}
            onSeedSampleCards={handleSeedSrs}
          />
        )}

        {activeTab === 'lab' && (
          <ProgressionLab
            savedProgressions={savedProgressions}
            audioConfig={fullAudioConfig}
            showNoteNames={prefs.showNoteNames}
            showKeyHints={prefs.showKeyHints}
            latchMode={prefs.latchMode}
            handMode={prefs.handMode}
            onAudioConfigChange={handleAudioConfigChange}
            onToggleShowKeyHints={() => updatePrefs({ showKeyHints: !prefs.showKeyHints })}
            onSaveProgression={handleSaveProgression}
            onDeleteProgression={handleDeleteProgression}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white py-1.5 shadow-lg md:hidden"
        aria-label="Điều hướng di động"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id !== 'roadmap') setSelectedLesson(null);
              }}
              className={`relative flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-semibold ${
                isActive ? 'text-teal-700' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="absolute right-1 top-0 rounded-full bg-amber-400 px-1.5 text-[9px] font-bold text-slate-900">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
