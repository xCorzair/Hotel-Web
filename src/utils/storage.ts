import { UserProgressState } from '../types/hoteltalk';
import { getLocalDateKey } from './learningEngine';

export const STORAGE_KEY = 'hoteltalk_guest_progress_v1';

export function createInitialProgressState(todayKey = getLocalDateKey()): UserProgressState {
  return {
    learnedWordIds: [],
    reviewWordIds: [],
    lessonProgress: {},
    xp: 0,
    awardedActionKeys: [],
    earnedBadgeIds: [],
    quizAttempts: [],
    bestQuizPercentageByScope: {},
    dailyGoalTarget: 5,
    dailyActivityDate: todayKey,
    dailyWordIds: [],
    activeDates: [],
    practiceSessionsCompleted: 0,
    reviewWordsCompletedCount: 0,
  };
}

export function loadProgressState(): UserProgressState {
  const todayKey = getLocalDateKey();
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialProgressState(todayKey);
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialProgressState(todayKey);
    }
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    const initial = createInitialProgressState(todayKey);
    const merged: UserProgressState = {
      ...initial,
      ...parsed,
      learnedWordIds: Array.isArray(parsed.learnedWordIds) ? parsed.learnedWordIds : [],
      reviewWordIds: Array.isArray(parsed.reviewWordIds) ? parsed.reviewWordIds : [],
      lessonProgress: parsed.lessonProgress && typeof parsed.lessonProgress === 'object' ? parsed.lessonProgress : {},
      awardedActionKeys: Array.isArray(parsed.awardedActionKeys) ? parsed.awardedActionKeys : [],
      earnedBadgeIds: Array.isArray(parsed.earnedBadgeIds) ? parsed.earnedBadgeIds : [],
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      bestQuizPercentageByScope:
        parsed.bestQuizPercentageByScope && typeof parsed.bestQuizPercentageByScope === 'object'
          ? parsed.bestQuizPercentageByScope
          : {},
      dailyWordIds: Array.isArray(parsed.dailyWordIds) ? parsed.dailyWordIds : [],
      activeDates: Array.isArray(parsed.activeDates) ? parsed.activeDates : [],
      dailyGoalTarget: typeof parsed.dailyGoalTarget === 'number' && parsed.dailyGoalTarget > 0 ? parsed.dailyGoalTarget : 5,
      xp: typeof parsed.xp === 'number' && parsed.xp >= 0 ? parsed.xp : 0,
      practiceSessionsCompleted:
        typeof parsed.practiceSessionsCompleted === 'number' ? parsed.practiceSessionsCompleted : 0,
      reviewWordsCompletedCount:
        typeof parsed.reviewWordsCompletedCount === 'number' ? parsed.reviewWordsCompletedCount : 0,
    };

    // Reset daily count automatically when local calendar day changes
    if (merged.dailyActivityDate !== todayKey) {
      merged.dailyActivityDate = todayKey;
      merged.dailyWordIds = [];
    }

    return merged;
  } catch {
    return createInitialProgressState(todayKey);
  }
}

export function saveProgressState(state: UserProgressState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function resetStoredProgress(): UserProgressState {
  const fresh = createInitialProgressState(getLocalDateKey());
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }
  return fresh;
}
