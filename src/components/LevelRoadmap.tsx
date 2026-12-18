import React from 'react';
import { Award, BookOpen, CheckCircle2, ChevronRight, Flame } from 'lucide-react';
import { CURRICULUM_LESSONS, LEVEL_OVERVIEWS } from '../data/curriculum';
import type { LessonSpec } from '../data/curriculum';
import type { LessonProgressRecord } from '../storage/db';
import type { LevelNumber } from '../theory/types';

interface LevelRoadmapProps {
  progressMap: Map<string, LessonProgressRecord>;
  streakDays: number;
  dueSrsCount: number;
  onSelectLesson: (lesson: LessonSpec) => void;
  onOpenSrs: () => void;
}

export const LevelRoadmap: React.FC<LevelRoadmapProps> = ({
  progressMap,
  streakDays,
  dueSrsCount,
  onSelectLesson,
  onOpenSrs,
}) => {
  const totalLessons = CURRICULUM_LESSONS.length;
  const completedLessonsCount = CURRICULUM_LESSONS.filter((l) => {
    const rec = progressMap.get(l.id);
    return rec && rec.completedStages.length >= 5;
  }).length;

  return (
    <div className="space-y-6">
      {/* Hero Summary Banner */}
      <div className="rounded-2xl border border-teal-800/20 bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 p-5 text-white shadow-md">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold tracking-wide uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              Lộ trình Piano & Organ (Level 0 – Level 5)
            </div>
            <h1 className="text-xl font-bold sm:text-2xl">
              Học hợp âm từ nốt cơ bản đến Reharmonize
            </h1>
            <p className="max-w-2xl text-sm text-teal-50/90">
              Mỗi bài học kết hợp 5 bước thực hành: Lý thuyết trực quan → Nghe &amp; So sánh → Đèn
              hướng dẫn → Luyện nghe → Vòng hợp âm có nhịp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-xs">
              <div className="text-xs text-teal-100">Tiến độ toàn khóa</div>
              <div className="text-lg font-bold">
                {completedLessonsCount}/{totalLessons} bài
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-xs">
              <div className="flex items-center gap-1 text-xs text-teal-100">
                <Flame className="h-3.5 w-3.5 text-amber-300" />
                Chuỗi ngày
              </div>
              <div className="text-lg font-bold">{streakDays} ngày</div>
            </div>
            {dueSrsCount > 0 && (
              <button
                type="button"
                onClick={onOpenSrs}
                className="rounded-xl bg-amber-400 px-4 py-2.5 text-left text-slate-900 shadow-sm transition hover:bg-amber-300"
              >
                <div className="text-xs font-semibold">Cần ôn tập SRS</div>
                <div className="text-base font-bold">{dueSrsCount} hợp âm →</div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Levels 0-5 Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {LEVEL_OVERVIEWS.map((lvl) => {
          const lessons = CURRICULUM_LESSONS.filter((l) => l.level === (lvl.level as LevelNumber));
          const completedInLevel = lessons.filter((l) => {
            const rec = progressMap.get(l.id);
            return rec && rec.completedStages.length >= 5;
          }).length;
          const levelPct =
            lessons.length === 0
              ? 0
              : Math.round(
                  (lessons.reduce((sum, l) => {
                    const rec = progressMap.get(l.id);
                    return sum + Math.min(5, rec?.completedStages.length ?? 0);
                  }, 0) /
                    (lessons.length * 5)) *
                    100,
                );

          return (
            <section
              key={lvl.level}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className="inline-block rounded-md px-2.5 py-0.5 text-xs font-bold text-white"
                      style={{ backgroundColor: lvl.accentColor }}
                    >
                      Level {lvl.level}
                    </span>
                    <h2 className="mt-1.5 text-lg font-bold text-slate-900">{lvl.name}</h2>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold text-slate-500">
                      {completedInLevel}/{lessons.length} hoàn tất
                    </span>
                    <div className="mt-1 h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${levelPct}%`,
                          backgroundColor: lvl.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <p className="mt-2 text-sm text-slate-600">{lvl.focusVi}</p>
                <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                  <span>
                    <strong className="text-slate-800">Đầu ra:</strong> {lvl.assessmentVi}
                  </span>
                </div>

                {/* Lessons inside level */}
                <div className="mt-4 space-y-2">
                  {lessons.map((lesson) => {
                    const rec = progressMap.get(lesson.id);
                    const doneStages = rec?.completedStages.length ?? 0;
                    const pct = Math.round((doneStages / 5) * 100);
                    const isDone = doneStages >= 5;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onSelectLesson(lesson)}
                        className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-teal-500 hover:bg-teal-50/40"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-teal-700">
                              {lesson.orderLabel}
                            </span>
                            {lesson.recommendedInstrument === 'organ' && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                Organ
                              </span>
                            )}
                            {lesson.hasSpeedNoteDrill && (
                              <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                                Drill 60s
                              </span>
                            )}
                            {isDone && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                          </div>
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {lesson.title}
                          </div>
                          <div className="truncate text-xs text-slate-500">{lesson.subtitle}</div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs font-semibold text-slate-500">{pct}%</span>
                          <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
