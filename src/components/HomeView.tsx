import { ArrowRight, BookOpen, CheckCircle2, Clock, RotateCcw, Sparkles } from 'lucide-react';
import {
  DepartmentCategory,
  DepartmentId,
  DepartmentStatus,
  NavDestination,
  UserProgressState,
  VocabularyItem,
} from '../types/hoteltalk';
import { computeDepartmentStatus } from '../utils/learningEngine';
import { DepartmentIcon } from './DepartmentIcon';

interface HomeViewProps {
  departments: DepartmentCategory[];
  vocabulary: VocabularyItem[];
  progress: UserProgressState;
  onStartDepartmentLesson: (deptId: DepartmentId) => void;
  onNavigate: (dest: NavDestination) => void;
  onStartRecommended: () => void;
}

const STATUS_META: Record<DepartmentStatus, { label: string; labelId: string; colorClass: string }> = {
  not_started: {
    label: 'Not started',
    labelId: 'Belum dimulai',
    colorClass: 'text-[#526377]',
  },
  in_progress: {
    label: 'In progress',
    labelId: 'Sedang dipelajari',
    colorClass: 'text-[#875F17] font-semibold',
  },
  completed: {
    label: 'Completed',
    labelId: 'Selesai',
    colorClass: 'text-[#166534] font-semibold',
  },
  needs_review: {
    label: 'Needs review',
    labelId: 'Perlu diulang',
    colorClass: 'text-[#9A3412] font-semibold',
  },
};

export function HomeView({
  departments,
  vocabulary,
  progress,
  onStartDepartmentLesson,
  onNavigate,
  onStartRecommended,
}: HomeViewProps) {
  const totalWords = vocabulary.length;
  const learnedCount = progress.learnedWordIds.length;
  const completedLessonsCount = Object.values(progress.lessonProgress).filter(
    (l) => l?.completed
  ).length;
  const dailyCount = progress.dailyWordIds.length;
  const dailyPercent = Math.min(100, Math.round((dailyCount / progress.dailyGoalTarget) * 100));
  const reviewCount = progress.reviewWordIds.length;

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Section */}
      <section className="rounded-2xl p-6 sm:p-8 lg:p-10 bg-[#14283F] text-[#FFFEFA] shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-sm font-medium text-[#D7A84B]">
              Hospitality English Self-Learning · CEFR A1–A2
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.15] text-balance text-[#FFFEFA]">
              Learn the words. Master the service.
            </h1>
            <p className="text-base sm:text-lg text-[#F7F4ED]/90 max-w-2xl leading-relaxed">
              Build confidence in real hotel situations across 8 departments — with clear English,
              Bahasa Indonesia support, pronunciation, and short practice sessions.
            </p>
            <p className="text-sm text-[#F7F4ED]/75 max-w-2xl leading-relaxed">
              Belajar kosakata bahasa Inggris perhotelan secara mandiri, praktis, dan langsung
              tanpa perlu membuat akun.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartRecommended}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#D7A84B] text-[#14283F] hover:bg-[#e3b760] font-semibold text-sm sm:text-base transition-colors min-h-[48px] cursor-pointer"
              >
                <span>{learnedCount > 0 ? 'Continue Learning' : 'Start Learning Now'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('vocabulary')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#203C58] text-[#FFFEFA] hover:bg-[#2d5174] font-medium text-sm sm:text-base transition-colors min-h-[48px] cursor-pointer"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Browse All Words</span>
              </button>
            </div>
          </div>

          {/* Right Summary Card: Daily Goal & Guest Stats */}
          <div className="lg:col-span-5 bg-[#203C58] rounded-2xl p-5 sm:p-6 space-y-5 border border-[#FFFEFA]/10">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#D7A84B]">Daily Goal · Target Harian</p>
                <p className="font-display text-2xl font-bold text-[#FFFEFA] tabular-nums mt-0.5">
                  {dailyCount} / {progress.dailyGoalTarget} words
                </p>
              </div>
              <span className="text-sm font-semibold text-[#FFFEFA] tabular-nums">
                {dailyPercent}%
              </span>
            </div>

            <div
              className="w-full h-2.5 bg-[#14283F] rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={dailyCount}
              aria-valuemin={0}
              aria-valuemax={progress.dailyGoalTarget}
              aria-label="Daily vocabulary goal progress"
            >
              <div
                className="h-full bg-[#D7A84B] transition-all duration-300"
                style={{ width: `${dailyPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#FFFEFA]/10">
              <div className="flex flex-col justify-between">
                <p className="text-xs text-[#F7F4ED]/75 whitespace-nowrap">Words</p>
                <p className="font-display text-lg sm:text-xl font-bold tabular-nums text-[#FFFEFA] mt-0.5">
                  {learnedCount}/{totalWords}
                </p>
              </div>
              <div className="flex flex-col justify-between">
                <p className="text-xs text-[#F7F4ED]/75 whitespace-nowrap">Lessons</p>
                <p className="font-display text-lg sm:text-xl font-bold tabular-nums text-[#FFFEFA] mt-0.5">
                  {completedLessonsCount}/8
                </p>
              </div>
              <div className="flex flex-col justify-between">
                <p className="text-xs text-[#F7F4ED]/75 whitespace-nowrap">Total XP</p>
                <p className="font-display text-lg sm:text-xl font-bold tabular-nums text-[#D7A84B] mt-0.5">
                  {progress.xp} XP
                </p>
              </div>
            </div>

            <p className="text-xs text-[#F7F4ED]/75 leading-relaxed">
              Guest access active — your learning progress is saved automatically on this browser
              and device.
            </p>
          </div>
        </div>
      </section>

      {/* Review Reminder Banner if words are waiting */}
      {reviewCount > 0 && (
        <section className="hotel-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-[#875F17] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#14283F]">
                You have {reviewCount} {reviewCount === 1 ? 'word' : 'words'} saved for review
              </h2>
              <p className="text-sm text-[#526377]">
                Quick review helps move new hotel terms into long-term memory.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('practice')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold whitespace-nowrap min-h-[44px] cursor-pointer"
          >
            <span>Practice Review Words</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Learning Cycle Guide */}
      <section aria-labelledby="how-it-works-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="how-it-works-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#14283F]"
            >
              How HotelTalk Works
            </h2>
            <p className="text-sm text-[#526377]">
              Cara belajar terstruktur dalam sesi singkat (5 kata per sesi)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              step: '01. Learn',
              desc: 'Read clear hotel words with Indonesian meanings and listen to pronunciation.',
            },
            {
              step: '02. Understand',
              desc: 'See short, polite sentences used in real hotel work situations.',
            },
            {
              step: '03. Practise',
              desc: 'Match words, flip flashcards, and complete workplace phrases.',
            },
            {
              step: '04. Check',
              desc: 'Take a short quiz with bilingual feedback after each answer.',
            },
            {
              step: '05. Review',
              desc: 'Save tricky words and revisit them anytime from My Progress.',
            },
          ].map((item) => (
            <div key={item.step} className="hotel-card rounded-xl p-4 space-y-1.5">
              <h3 className="font-display text-sm font-bold text-[#14283F]">{item.step}</h3>
              <p className="text-xs text-[#526377] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Eight Hotel Departments Grid */}
      <section aria-labelledby="departments-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="departments-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#14283F]"
            >
              Choose a Hotel Department
            </h2>
            <p className="text-sm text-[#526377]">
              Pilih salah satu dari 8 departemen hotel untuk memulai pelajaran bertahap
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="text-sm font-semibold text-[#14283F] hover:text-[#203C58] inline-flex items-center gap-1.5 self-start sm:self-auto min-h-[44px] cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#875F17]" aria-hidden="true" />
            <span>Take a Mixed Quiz</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {departments.map((dept) => {
            const deptWords = vocabulary.filter((v) => v.categoryId === dept.id);
            const learnedInDept = deptWords.filter((v) =>
              progress.learnedWordIds.includes(v.id)
            ).length;
            const status = computeDepartmentStatus(dept.id, progress, vocabulary);
            const meta = STATUS_META[status];
            const pct = deptWords.length
              ? Math.round((learnedInDept / deptWords.length) * 100)
              : 0;

            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => onStartDepartmentLesson(dept.id)}
                className="hotel-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-[#14283F]/35 hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10 flex items-center justify-center text-[#14283F] group-hover:bg-[#14283F] group-hover:text-[#FFFEFA] transition-colors">
                      <DepartmentIcon iconName={dept.iconName} className="w-5 h-5" />
                    </div>
                    <span className="text-xs text-[#526377] tabular-nums">
                      0{dept.order} · {deptWords.length} words
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-bold text-[#14283F] group-hover:text-[#203C58]">
                      {dept.name}
                    </h3>
                    <p className="text-xs font-medium text-[#875F17]">{dept.nameId}</p>
                  </div>

                  <p className="text-xs text-[#526377] leading-relaxed line-clamp-2">
                    {dept.shortTagline}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#14283F]/10 w-full">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`inline-flex items-center gap-1 ${meta.colorClass}`}>
                      {status === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : status === 'in_progress' ? (
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : null}
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-[#526377] tabular-nums">
                      {learnedInDept}/{deptWords.length}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#EDE7DA] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#14283F] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
