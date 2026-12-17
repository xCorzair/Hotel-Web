import { useEffect, useState } from 'react';
import { HOTEL_DEPARTMENTS } from './data/departments';
import { VOCABULARY_DATA } from './data/vocabulary';
import {
  DepartmentId,
  NavDestination,
  UserProgressState,
  VocabularyItem,
} from './types/hoteltalk';
import {
  awardXp,
  evaluateBadges,
  getLocalDateKey,
  recordDailyWordActivity,
  recordQuizAttempt,
} from './utils/learningEngine';
import {
  loadProgressState,
  resetStoredProgress,
  saveProgressState,
} from './utils/storage';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { LessonFlowView } from './components/LessonFlowView';
import { VocabularyView } from './components/VocabularyView';
import { PracticeView } from './components/PracticeView';
import { QuizView } from './components/QuizView';
import { ProgressView } from './components/ProgressView';
import { WordDetailModal } from './components/WordDetailModal';

export default function App() {
  const [progress, setProgress] = useState<UserProgressState>(() => loadProgressState());
  const [activeNav, setActiveNav] = useState<NavDestination>('home');
  const [activeLessonDeptId, setActiveLessonDeptId] = useState<DepartmentId | null>(null);
  const [vocabDeptFilter, setVocabDeptFilter] = useState<DepartmentId | 'all'>('all');
  const [practiceInitialScope, setPracticeInitialScope] = useState<DepartmentId | 'all' | 'review'>('all');
  const [selectedWord, setSelectedWord] = useState<VocabularyItem | null>(null);

  // Sync progress to localStorage and evaluate badges on every state update
  useEffect(() => {
    saveProgressState(progress);
  }, [progress]);

  const updateProgress = (updater: (prev: UserProgressState) => UserProgressState) => {
    setProgress((prev) => {
      const next = updater(prev);
      const earnedBadgeIds = evaluateBadges(next, VOCABULARY_DATA);
      return {
        ...next,
        earnedBadgeIds,
      };
    });
  };

  const handleNavigate = (dest: NavDestination) => {
    setActiveLessonDeptId(null);
    setActiveNav(dest);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartRecommended = () => {
    // Pick the first uncompleted department, or Front Office if all done
    const nextDept =
      HOTEL_DEPARTMENTS.find((d) => !progress.lessonProgress[d.id]?.completed) ??
      HOTEL_DEPARTMENTS[0];
    setActiveLessonDeptId(nextDept.id);
    setActiveNav('home');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartDepartmentLesson = (deptId: DepartmentId) => {
    setActiveLessonDeptId(deptId);
    setActiveNav('home');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleLearned = (wordId: string) => {
    const todayKey = getLocalDateKey();
    updateProgress((prev) => {
      const already = prev.learnedWordIds.includes(wordId);
      if (already) {
        return {
          ...prev,
          learnedWordIds: prev.learnedWordIds.filter((id) => id !== wordId),
        };
      }
      let next: UserProgressState = {
        ...prev,
        learnedWordIds: [...prev.learnedWordIds, wordId],
      };
      next = recordDailyWordActivity(next, wordId, todayKey);
      next = awardXp(next, `learn-word-${wordId}`, 5);
      return next;
    });
  };

  const handleToggleReview = (wordId: string) => {
    const todayKey = getLocalDateKey();
    updateProgress((prev) => {
      const already = prev.reviewWordIds.includes(wordId);
      if (already) {
        return {
          ...prev,
          reviewWordIds: prev.reviewWordIds.filter((id) => id !== wordId),
          reviewWordsCompletedCount: prev.reviewWordsCompletedCount + 1,
        };
      }
      let next: UserProgressState = {
        ...prev,
        reviewWordIds: [...prev.reviewWordIds, wordId],
      };
      next = recordDailyWordActivity(next, wordId, todayKey);
      return next;
    });
  };

  const handleMarkWordViewed = (deptId: DepartmentId, wordId: string, chunkIndex: number) => {
    updateProgress((prev) => {
      const existing = prev.lessonProgress[deptId];
      const viewedWordIds = existing?.viewedWordIds ?? [];
      const nextViewed = viewedWordIds.includes(wordId) ? viewedWordIds : [...viewedWordIds, wordId];
      return {
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [deptId]: {
            departmentId: deptId,
            started: true,
            completed: existing?.completed ?? false,
            currentChunkIndex: chunkIndex,
            viewedWordIds: nextViewed,
            practiceCompleted: existing?.practiceCompleted ?? false,
            checkCompleted: existing?.checkCompleted ?? false,
            lastUpdatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleCompleteLesson = (deptId: DepartmentId) => {
    const todayKey = getLocalDateKey();
    updateProgress((prev) => {
      const existing = prev.lessonProgress[deptId];
      let next: UserProgressState = {
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [deptId]: {
            departmentId: deptId,
            started: true,
            completed: true,
            currentChunkIndex: existing?.currentChunkIndex ?? 0,
            viewedWordIds: existing?.viewedWordIds ?? [],
            practiceCompleted: true,
            checkCompleted: true,
            lastUpdatedAt: new Date().toISOString(),
          },
        },
      };
      next = awardXp(next, `complete-lesson-${deptId}`, 30);
      const deptWords = VOCABULARY_DATA.filter((w) => w.categoryId === deptId);
      if (deptWords[0]) {
        next = recordDailyWordActivity(next, deptWords[0].id, todayKey);
      }
      return next;
    });
  };

  const handleCompletePracticeSession = (
    activityType: string,
    scope: string,
    wordIds: string[]
  ) => {
    const todayKey = getLocalDateKey();
    updateProgress((prev) => {
      let next: UserProgressState = {
        ...prev,
        practiceSessionsCompleted: prev.practiceSessionsCompleted + 1,
      };
      for (const id of wordIds.slice(0, 2)) {
        next = recordDailyWordActivity(next, id, todayKey);
      }
      next = awardXp(next, `practice-${activityType}-${scope}-${todayKey}-${prev.practiceSessionsCompleted}`, 15);
      return next;
    });
  };

  const handleMarkFlashcardKnown = (wordId: string) => {
    const todayKey = getLocalDateKey();
    updateProgress((prev) => {
      const wasInReview = prev.reviewWordIds.includes(wordId);
      const nextLearned = prev.learnedWordIds.includes(wordId)
        ? prev.learnedWordIds
        : [...prev.learnedWordIds, wordId];
      let next: UserProgressState = {
        ...prev,
        learnedWordIds: nextLearned,
        reviewWordIds: prev.reviewWordIds.filter((id) => id !== wordId),
        reviewWordsCompletedCount: wasInReview
          ? prev.reviewWordsCompletedCount + 1
          : prev.reviewWordsCompletedCount,
      };
      next = recordDailyWordActivity(next, wordId, todayKey);
      next = awardXp(next, `learn-word-${wordId}`, 5);
      return next;
    });
  };

  const handleMarkFlashcardReview = (wordId: string) => {
    const todayKey = getLocalDateKey();
    updateProgress((prev) => {
      const nextReview = prev.reviewWordIds.includes(wordId)
        ? prev.reviewWordIds
        : [...prev.reviewWordIds, wordId];
      let next: UserProgressState = {
        ...prev,
        reviewWordIds: nextReview,
      };
      next = recordDailyWordActivity(next, wordId, todayKey);
      return next;
    });
  };

  const handleFinishQuiz = (
    scope: DepartmentId | 'all',
    score: number,
    total: number,
    missedWordIds: string[]
  ) => {
    const todayKey = getLocalDateKey();
    updateProgress((prev) => recordQuizAttempt(prev, scope, score, total, missedWordIds, todayKey));
  };

  const handleResetProgress = () => {
    const fresh = resetStoredProgress();
    setProgress(fresh);
  };

  const activeDepartment = activeLessonDeptId
    ? HOTEL_DEPARTMENTS.find((d) => d.id === activeLessonDeptId)
    : undefined;

  const hasStartedAny =
    progress.learnedWordIds.length > 0 || Object.keys(progress.lessonProgress).length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#203044]">
      <Navbar
        activeNav={activeNav}
        onNavigate={handleNavigate}
        onStartLearning={handleStartRecommended}
        hasStartedAny={hasStartedAny}
        dailyCount={progress.dailyWordIds.length}
        dailyTarget={progress.dailyGoalTarget}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {activeDepartment ? (
          <LessonFlowView
            department={activeDepartment}
            words={VOCABULARY_DATA.filter((v) => v.categoryId === activeDepartment.id)}
            progress={progress}
            onExit={() => setActiveLessonDeptId(null)}
            onMarkWordViewed={handleMarkWordViewed}
            onToggleLearned={handleToggleLearned}
            onToggleReview={handleToggleReview}
            onCompleteLesson={handleCompleteLesson}
            onOpenPractice={(deptId) => {
              setActiveLessonDeptId(null);
              setPracticeInitialScope(deptId);
              setActiveNav('practice');
            }}
          />
        ) : activeNav === 'home' ? (
          <HomeView
            departments={HOTEL_DEPARTMENTS}
            vocabulary={VOCABULARY_DATA}
            progress={progress}
            onStartDepartmentLesson={handleStartDepartmentLesson}
            onNavigate={(dest) => {
              if (dest === 'practice' && progress.reviewWordIds.length > 0) {
                setPracticeInitialScope('review');
              } else {
                setPracticeInitialScope('all');
              }
              handleNavigate(dest);
            }}
            onStartRecommended={handleStartRecommended}
          />
        ) : activeNav === 'vocabulary' ? (
          <VocabularyView
            departments={HOTEL_DEPARTMENTS}
            vocabulary={VOCABULARY_DATA}
            progress={progress}
            initialDepartmentFilter={vocabDeptFilter}
            onSelectWord={(word) => setSelectedWord(word)}
            onToggleLearned={handleToggleLearned}
            onToggleReview={handleToggleReview}
            onStartLesson={(deptId) => {
              setVocabDeptFilter(deptId);
              handleStartDepartmentLesson(deptId);
            }}
          />
        ) : activeNav === 'practice' ? (
          <PracticeView
            departments={HOTEL_DEPARTMENTS}
            vocabulary={VOCABULARY_DATA}
            progress={progress}
            initialScope={practiceInitialScope}
            onCompletePracticeSession={handleCompletePracticeSession}
            onMarkFlashcardKnown={handleMarkFlashcardKnown}
            onMarkFlashcardReview={handleMarkFlashcardReview}
          />
        ) : activeNav === 'quiz' ? (
          <QuizView
            departments={HOTEL_DEPARTMENTS}
            vocabulary={VOCABULARY_DATA}
            progress={progress}
            onFinishQuiz={handleFinishQuiz}
            onOpenWordDetail={(word) => setSelectedWord(word)}
            onPracticeReview={() => {
              setPracticeInitialScope('review');
              handleNavigate('practice');
            }}
          />
        ) : (
          <ProgressView
            departments={HOTEL_DEPARTMENTS}
            vocabulary={VOCABULARY_DATA}
            progress={progress}
            onOpenWordDetail={(word) => setSelectedWord(word)}
            onRemoveFromReview={handleToggleReview}
            onPracticeReview={() => {
              setPracticeInitialScope('review');
              handleNavigate('practice');
            }}
            onStartLearning={handleStartRecommended}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-[#14283F]/10 bg-[#FFFEFA] py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#526377]">
          <p>
            <span className="font-semibold text-[#14283F]">HotelTalk</span> · Bilingual
            Hospitality English (CEFR A1–A2)
          </p>
          <p>Guest access · Progress saved locally on this device</p>
        </div>
      </footer>

      <WordDetailModal
        word={selectedWord}
        department={
          selectedWord
            ? HOTEL_DEPARTMENTS.find((d) => d.id === selectedWord.categoryId)
            : undefined
        }
        isLearned={selectedWord ? progress.learnedWordIds.includes(selectedWord.id) : false}
        isSavedForReview={
          selectedWord ? progress.reviewWordIds.includes(selectedWord.id) : false
        }
        onToggleLearned={handleToggleLearned}
        onToggleReview={handleToggleReview}
        onClose={() => setSelectedWord(null)}
      />
    </div>
  );
}
