import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/departments';
import {
  DepartmentCategory,
  UserProgressState,
  VocabularyItem,
} from '../types/hoteltalk';
import { computeStreakDays } from '../utils/learningEngine';

interface ProgressViewProps {
  departments: DepartmentCategory[];
  vocabulary: VocabularyItem[];
  progress: UserProgressState;
  onOpenWordDetail: (word: VocabularyItem) => void;
  onRemoveFromReview: (wordId: string) => void;
  onPracticeReview: () => void;
  onStartLearning: () => void;
  onResetProgress: () => void;
}

export function ProgressView({
  departments,
  vocabulary,
  progress,
  onOpenWordDetail,
  onRemoveFromReview,
  onPracticeReview,
  onStartLearning,
  onResetProgress,
}: ProgressViewProps) {
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const completedLessons = Object.values(progress.lessonProgress).filter(
    (l) => l?.completed
  ).length;
  const dailyCount = progress.dailyWordIds.length;
  const dailyPct = Math.min(100, Math.round((dailyCount / progress.dailyGoalTarget) * 100));
  const streakDays = computeStreakDays(progress.activeDates);

  const vocabById = useMemo(() => new Map(vocabulary.map((v) => [v.id, v])), [vocabulary]);
  const reviewWords = progress.reviewWordIds
    .map((id) => vocabById.get(id))
    .filter((item): item is VocabularyItem => Boolean(item));

  const averageQuizPct = useMemo(() => {
    if (progress.quizAttempts.length === 0) return null;
    const sum = progress.quizAttempts.reduce((acc, item) => acc + item.percentage, 0);
    return Math.round(sum / progress.quizAttempts.length);
  }, [progress.quizAttempts]);

  const isBrandNewLearner =
    progress.learnedWordIds.length === 0 &&
    progress.xp === 0 &&
    progress.quizAttempts.length === 0 &&
    completedLessons === 0;

  const renderBadgeIcon = (iconName: (typeof BADGE_DEFINITIONS)[number]['iconName']) => {
    switch (iconName) {
      case 'award':
        return <Award className="w-5 h-5" aria-hidden="true" />;
      case 'book-open':
        return <BookOpen className="w-5 h-5" aria-hidden="true" />;
      case 'sparkles':
        return <Sparkles className="w-5 h-5" aria-hidden="true" />;
      case 'rotate-ccw':
        return <RotateCcw className="w-5 h-5" aria-hidden="true" />;
      case 'compass':
        return <Compass className="w-5 h-5" aria-hidden="true" />;
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14283F]">
          My Learning Progress
        </h1>
        <p className="text-sm text-[#526377]">
          Progress is saved locally on this browser and device — no registration required.
        </p>
      </div>

      {/* Helpful Onboarding / Empty State for Brand New Learners */}
      {isBrandNewLearner && (
        <section className="rounded-2xl p-6 sm:p-7 bg-[#14283F] text-[#FFFEFA] shadow-sm space-y-4">
          <h2 className="font-display text-xl font-bold">
            Welcome! Start your first hotel vocabulary session
          </h2>
          <p className="text-sm text-[#F7F4ED]/85 max-w-2xl leading-relaxed">
            You have not completed any lessons yet. Begin with Front Office (5 words) to earn your
            first XP, track your daily goal of 5 words, and unlock your First Lesson badge.
          </p>
          <button
            type="button"
            onClick={onStartLearning}
            className="px-5 py-3 rounded-xl bg-[#D7A84B] text-[#14283F] hover:bg-[#e3b760] text-sm font-semibold min-h-[44px] cursor-pointer"
          >
            Start Front Office Lesson
          </button>
        </section>
      )}

      {/* Key Metrics */}
      <section aria-label="Learning statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="hotel-card rounded-2xl p-5 space-y-1">
          <p className="text-xs text-[#526377]">Words Learned</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-[#14283F] tabular-nums">
            {progress.learnedWordIds.length}
            <span className="text-sm font-normal text-[#526377]"> / {vocabulary.length}</span>
          </p>
        </div>

        <div className="hotel-card rounded-2xl p-5 space-y-1">
          <p className="text-xs text-[#526377]">Lessons Completed</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-[#14283F] tabular-nums">
            {completedLessons}
            <span className="text-sm font-normal text-[#526377]"> / {departments.length}</span>
          </p>
        </div>

        <div className="hotel-card rounded-2xl p-5 space-y-1">
          <p className="text-xs text-[#526377]">Total XP</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-[#875F17] tabular-nums">
            {progress.xp} XP
          </p>
        </div>

        <div className="hotel-card rounded-2xl p-5 space-y-1">
          <p className="text-xs text-[#526377]">Quiz Average</p>
          <p className="font-display text-2xl sm:text-3xl font-bold text-[#14283F] tabular-nums">
            {averageQuizPct !== null ? `${averageQuizPct}%` : '—'}
          </p>
          <p className="text-xs text-[#526377]">
            {progress.quizAttempts.length} {progress.quizAttempts.length === 1 ? 'attempt' : 'attempts'}
          </p>
        </div>
      </section>

      {/* Daily Goal & Consistency */}
      <section className="hotel-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#14283F]">
              Daily Goal Progress · Target Harian
            </h2>
            <p className="text-xs text-[#526377]">
              Goal: {progress.dailyGoalTarget} new or reviewed words per local calendar day.
            </p>
          </div>
          <span className="text-sm font-bold text-[#14283F] tabular-nums">
            {dailyCount} / {progress.dailyGoalTarget} ({dailyPct}%)
          </span>
        </div>

        <div
          className="w-full h-3 bg-[#EDE7DA] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={dailyCount}
          aria-valuemin={0}
          aria-valuemax={progress.dailyGoalTarget}
          aria-label="Daily goal progress"
        >
          <div
            className="h-full bg-[#14283F] transition-all duration-300"
            style={{ width: `${dailyPct}%` }}
          />
        </div>

        <p className="text-xs text-[#526377]">
          Active study streak: <span className="font-semibold text-[#14283F]">{streakDays} {streakDays === 1 ? 'day' : 'days'}</span> (counts consecutive local calendar days you learn or review words; missing a day simply restarts calmly without penalty).
        </p>
      </section>

      {/* Badges & Achievements */}
      <section aria-labelledby="badges-heading" className="space-y-4">
        <div>
          <h2 id="badges-heading" className="font-display text-xl font-bold text-[#14283F]">
            Badges & Achievements
          </h2>
          <p className="text-sm text-[#526377]">
            Earn badges by completing lessons, learning words, practising, and reviewing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const isUnlocked = progress.earnedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-5 border flex items-start gap-3.5 ${
                  isUnlocked
                    ? 'bg-[#FFFEFA] border-[#D7A84B] shadow-xs'
                    : 'bg-[#F7F4ED] border-[#14283F]/10 opacity-85'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isUnlocked
                      ? 'bg-[#14283F] text-[#D7A84B]'
                      : 'bg-[#EDE7DA] text-[#526377]'
                  }`}
                >
                  {renderBadgeIcon(badge.iconName)}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-[#14283F]">
                      {badge.title}
                    </h3>
                    <span
                      className={`text-xs font-semibold ${
                        isUnlocked ? 'text-[#166534]' : 'text-[#526377]'
                      }`}
                    >
                      · {isUnlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="text-xs text-[#203044]">{badge.description}</p>
                  <p className="text-xs text-[#875F17] font-medium">
                    Criteria: {badge.criteriaText}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Words Needing Review */}
      <section aria-labelledby="review-list-heading" className="hotel-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id="review-list-heading" className="font-display text-xl font-bold text-[#14283F]">
              Words Needing Review ({reviewWords.length})
            </h2>
            <p className="text-sm text-[#526377]">
              Words you saved or missed in quizzes appear here for focused practice.
            </p>
          </div>
          {reviewWords.length > 0 && (
            <button
              type="button"
              onClick={onPracticeReview}
              className="px-4 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold min-h-[44px] self-start sm:self-auto cursor-pointer"
            >
              Practice Review List
            </button>
          )}
        </div>

        {reviewWords.length === 0 ? (
          <p className="text-sm text-[#526377] bg-[#F7F4ED] p-4 rounded-xl">
            No words waiting for review right now. Save any word using “Save for Review” to build
            your personal review list.
          </p>
        ) : (
          <div className="divide-y divide-[#14283F]/10">
            {reviewWords.map((word) => (
              <div
                key={word.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenWordDetail(word)}
                  className="text-left hover:underline cursor-pointer"
                >
                  <span className="font-semibold text-[#14283F]">{word.term}</span>
                  <span className="text-sm text-[#526377]"> — {word.meaningId}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFromReview(word.id)}
                  className="text-xs font-semibold text-[#166534] hover:underline min-h-[36px] px-2 cursor-pointer"
                >
                  Mark Reviewed
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Guest Storage & Reset Progress */}
      <section className="hotel-card rounded-2xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-[#14283F]">
            Device Storage & Reset Progress
          </h2>
          <p className="text-sm text-[#526377]">
            Because HotelTalk uses guest access without personal accounts, your progress is stored
            only on this browser/device and may not transfer to another device.
          </p>
        </div>

        {!showResetConfirm ? (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#9A3412]/30 text-[#9A3412] hover:bg-[#FEF2F2] text-sm font-semibold min-h-[44px] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Reset Progress</span>
          </button>
        ) : (
          <div
            role="alertdialog"
            aria-labelledby="reset-confirm-title"
            className="p-4 rounded-xl bg-[#FEF2F2] border border-[#9A3412]/30 space-y-3"
          >
            <p id="reset-confirm-title" className="text-sm font-bold text-[#9A3412]">
              Are you sure you want to reset all progress?
            </p>
            <p className="text-xs text-[#203044]">
              This will clear your learned words, XP, badges, quiz history, and review list on this
              browser. This action cannot be undone.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#9A3412] text-[#FFFEFA] text-xs font-semibold min-h-[44px] cursor-pointer"
              >
                Confirm Reset Progress
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2.5 rounded-xl bg-[#FFFEFA] border border-[#14283F]/20 text-[#14283F] text-xs font-semibold min-h-[44px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
