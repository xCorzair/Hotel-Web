import {
  DepartmentId,
  DepartmentStatus,
  QuizAttemptRecord,
  QuizQuestion,
  UserProgressState,
  VocabularyItem,
} from '../types/hoteltalk';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"()]/g, '')
    .replace(/\s+/g, ' ');
}

export function isAnswerCorrect(
  userInput: string,
  expected: string,
  acceptedVariants: string[] = []
): boolean {
  const normalizedUser = normalizeAnswer(userInput);
  if (!normalizedUser) return false;

  const candidates = [expected, ...acceptedVariants].map(normalizeAnswer).filter(Boolean);
  return candidates.includes(normalizedUser);
}

export function awardXp(
  state: UserProgressState,
  actionKey: string,
  amount: number
): UserProgressState {
  if (amount <= 0) return state;
  if (state.awardedActionKeys.includes(actionKey)) {
    return state;
  }
  return {
    ...state,
    xp: state.xp + amount,
    awardedActionKeys: [...state.awardedActionKeys, actionKey],
  };
}

export function recordDailyWordActivity(
  state: UserProgressState,
  wordId: string,
  dateKey: string = getLocalDateKey()
): UserProgressState {
  const isSameDay = state.dailyActivityDate === dateKey;
  const currentDailyWords = isSameDay ? state.dailyWordIds : [];
  const nextDailyWords = currentDailyWords.includes(wordId)
    ? currentDailyWords
    : [...currentDailyWords, wordId];
  const nextActiveDates = state.activeDates.includes(dateKey)
    ? state.activeDates
    : [...state.activeDates, dateKey];

  return {
    ...state,
    dailyActivityDate: dateKey,
    dailyWordIds: nextDailyWords,
    activeDates: nextActiveDates,
  };
}

export function evaluateBadges(
  state: UserProgressState,
  vocabulary: VocabularyItem[]
): string[] {
  const earned = new Set<string>(state.earnedBadgeIds);

  const completedLessonsCount = Object.values(state.lessonProgress).filter(
    (lesson) => lesson?.completed
  ).length;
  if (completedLessonsCount >= 1) {
    earned.add('first-lesson');
  }

  if (state.learnedWordIds.length >= 15) {
    earned.add('word-explorer');
  }

  if (state.practiceSessionsCompleted >= 3) {
    earned.add('practice-champion');
  }

  if (state.reviewWordsCompletedCount >= 5) {
    earned.add('review-hero');
  }

  const learnedCategories = new Set<DepartmentId>();
  const vocabById = new Map(vocabulary.map((item) => [item.id, item]));
  for (const id of state.learnedWordIds) {
    const item = vocabById.get(id);
    if (item) {
      learnedCategories.add(item.categoryId);
    }
  }
  if (learnedCategories.size >= 4) {
    earned.add('hotel-starter');
  }

  return Array.from(earned);
}

export function computeDepartmentStatus(
  deptId: DepartmentId,
  state: UserProgressState,
  vocabulary: VocabularyItem[]
): DepartmentStatus {
  const deptWords = vocabulary.filter((item) => item.categoryId === deptId);
  const deptWordIds = new Set(deptWords.map((w) => w.id));

  const hasSavedReview = state.reviewWordIds.some((id) => deptWordIds.has(id));
  const lesson = state.lessonProgress[deptId];

  if (lesson?.completed && hasSavedReview) {
    return 'needs_review';
  }
  if (lesson?.completed) {
    return 'completed';
  }
  const learnedInDept = state.learnedWordIds.filter((id) => deptWordIds.has(id)).length;
  if (lesson?.started || learnedInDept > 0) {
    return 'in_progress';
  }
  if (hasSavedReview) {
    return 'needs_review';
  }
  return 'not_started';
}

export function chunkItems<T>(items: T[], size: number = 5): T[][] {
  if (size <= 0) return [items];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export function shuffleDeterministically<T>(items: T[], seed: number = 1): T[] {
  const arr = [...items];
  let s = Math.abs(seed) + 1;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
  return arr;
}

export function buildBlankedSentence(item: VocabularyItem): string {
  const escaped = item.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}\\b`, 'i');
  if (regex.test(item.exampleSentence)) {
    return item.exampleSentence.replace(regex, '________');
  }
  return `Complete the hotel phrase for "${item.meaningId}": ________`;
}

export function buildQuizQuestions(
  scope: DepartmentId | 'all',
  vocabulary: VocabularyItem[],
  seed: number = Date.now(),
  count: number = 6
): QuizQuestion[] {
  const pool =
    scope === 'all' ? vocabulary : vocabulary.filter((item) => item.categoryId === scope);

  if (pool.length === 0) return [];

  const shuffledPool = shuffleDeterministically(pool, seed);
  const selected = shuffledPool.slice(0, Math.min(count, shuffledPool.length));
  const questions: QuizQuestion[] = [];

  selected.forEach((item, index) => {
    const mod = index % 3;
    if (mod === 0) {
      // Fill-in-the-blank contextual question
      questions.push({
        id: `q-${item.id}-${index}`,
        type: 'fill-blank',
        wordId: item.id,
        departmentId: item.categoryId,
        prompt: `Complete the sentence: "${buildBlankedSentence(item)}"`,
        promptId: `Lengkapi kalimat berikut (arti kata: ${item.meaningId}):`,
        correctAnswer: item.term,
        acceptedAnswers: item.acceptedAnswers ?? [],
        explanationEn: `"${item.term}" means ${item.simpleDefinition.toLowerCase()}`,
        explanationId: `"${item.term}" berarti "${item.meaningId}". Contoh: ${item.exampleTranslationId}`,
      });
    } else if (mod === 1) {
      // Workplace scenario choice (sparingly used, 1/3 of quiz)
      const distractors = shuffleDeterministically(
        pool.filter((other) => other.id !== item.id),
        seed + index * 17
      )
        .slice(0, 3)
        .map((d) => d.term);
      const options = shuffleDeterministically([item.term, ...distractors], seed + index * 31);
      questions.push({
        id: `q-${item.id}-${index}`,
        type: 'scenario',
        wordId: item.id,
        departmentId: item.categoryId,
        prompt: `${item.workplaceContext} Which English term fits best?`,
        promptId: `Situasi kerja (${item.meaningId}): pilih istilah bahasa Inggris yang paling tepat.`,
        options,
        correctAnswer: item.term,
        explanationEn: `"${item.term}" — ${item.simpleDefinition}`,
        explanationId: `Jawaban tepat: "${item.term}" (${item.meaningId}).`,
      });
    } else {
      // Mini-matching question (match 3 terms to Indonesian meanings)
      const partnerCandidates = shuffleDeterministically(
        pool.filter((other) => other.id !== item.id),
        seed + index * 29
      ).slice(0, 2);
      const pairItems = [item, ...partnerCandidates];
      questions.push({
        id: `q-${item.id}-${index}`,
        type: 'matching-pair',
        wordId: item.id,
        departmentId: item.categoryId,
        prompt: 'Match each English hotel term with its Indonesian meaning.',
        promptId: 'Pasangkan setiap istilah hotel berikut dengan arti bahasa Indonesianya.',
        pairs: pairItems.map((p) => ({
          id: p.id,
          term: p.term,
          meaningId: p.meaningId,
        })),
        correctAnswer: pairItems.map((p) => `${p.id}:${p.meaningId}`).join('|'),
        explanationEn: pairItems.map((p) => `${p.term}: ${p.simpleDefinition}`).join(' · '),
        explanationId: pairItems.map((p) => `${p.term} = ${p.meaningId}`).join(' · '),
      });
    }
  });

  return questions;
}

export function evaluateQuizQuestion(
  question: QuizQuestion,
  userResponse: string | Record<string, string>
): boolean {
  if (question.type === 'matching-pair' && question.pairs) {
    if (typeof userResponse !== 'object' || userResponse === null) return false;
    return question.pairs.every(
      (pair) => normalizeAnswer(userResponse[pair.id] ?? '') === normalizeAnswer(pair.meaningId)
    );
  }
  if (typeof userResponse !== 'string') return false;
  return isAnswerCorrect(userResponse, question.correctAnswer, question.acceptedAnswers);
}

export function recordQuizAttempt(
  state: UserProgressState,
  departmentId: DepartmentId | 'all',
  score: number,
  total: number,
  missedWordIds: string[],
  dateKey: string = getLocalDateKey()
): UserProgressState {
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const attempt: QuizAttemptRecord = {
    id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    departmentId,
    score,
    total,
    percentage,
    missedWordIds,
    timestamp: new Date().toISOString(),
  };

  const prevBest = state.bestQuizPercentageByScope[departmentId] ?? 0;
  const nextBest = Math.max(prevBest, percentage);

  // Add missed words to review list automatically so learners can review them
  const nextReview = Array.from(new Set([...state.reviewWordIds, ...missedWordIds]));

  let nextState: UserProgressState = {
    ...state,
    quizAttempts: [attempt, ...state.quizAttempts].slice(0, 15),
    bestQuizPercentageByScope: {
      ...state.bestQuizPercentageByScope,
      [departmentId]: nextBest,
    },
    reviewWordIds: nextReview,
  };

  // Award modest XP once per scope pass (>= 60%) or completion
  if (percentage >= 60) {
    nextState = awardXp(nextState, `quiz-pass-${departmentId}-${dateKey}`, 25);
  } else {
    nextState = awardXp(nextState, `quiz-try-${departmentId}-${dateKey}`, 10);
  }

  return nextState;
}

export function computeStreakDays(activeDates: string[], todayKey: string = getLocalDateKey()): number {
  if (activeDates.length === 0) return 0;
  const dateSet = new Set(activeDates);
  const parseKey = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  let cursor = parseKey(todayKey);
  if (!dateSet.has(getLocalDateKey(cursor))) {
    // Also count if yesterday was active so learner isn't punished mid-day
    cursor.setDate(cursor.getDate() - 1);
    if (!dateSet.has(getLocalDateKey(cursor))) {
      return 0;
    }
  }
  let streak = 0;
  while (dateSet.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
