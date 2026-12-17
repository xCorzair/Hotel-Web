export type DifficultyLevel = 'A1' | 'A2';

export type DepartmentId =
  | 'front-office'
  | 'housekeeping'
  | 'food-beverage'
  | 'concierge'
  | 'maintenance'
  | 'guest-relations'
  | 'security-safety'
  | 'reservations-payments';

export type DepartmentStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_review';

export type NavDestination = 'home' | 'vocabulary' | 'practice' | 'quiz' | 'progress';

export interface DepartmentCategory {
  id: DepartmentId;
  order: number;
  name: string;
  nameId: string;
  shortTagline: string;
  description: string;
  descriptionId: string;
  learningGoal: string;
  learningGoalId: string;
  iconName:
    | 'bell-ring'
    | 'bed-double'
    | 'utensils'
    | 'luggage'
    | 'wrench'
    | 'message-square-heart'
    | 'shield-check'
    | 'credit-card';
}

export interface VocabularyItem {
  id: string;
  term: string;
  partOfSpeech: string;
  phonetic: string;
  meaningId: string;
  simpleDefinition: string;
  exampleSentence: string;
  exampleTranslationId: string;
  workplaceContext: string;
  categoryId: DepartmentId;
  difficulty: DifficultyLevel;
  tags: string[];
  audioSource?: string;
  textToSpeech: boolean;
  acceptedAnswers?: string[];
  variationNote?: string;
  policyNote?: string;
}

export interface LessonProgressRecord {
  departmentId: DepartmentId;
  started: boolean;
  completed: boolean;
  currentChunkIndex: number;
  viewedWordIds: string[];
  practiceCompleted: boolean;
  checkCompleted: boolean;
  lastUpdatedAt: string;
}

export interface QuizAttemptRecord {
  id: string;
  departmentId: DepartmentId | 'all';
  score: number;
  total: number;
  percentage: number;
  missedWordIds: string[];
  timestamp: string;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  titleId: string;
  description: string;
  descriptionId: string;
  criteriaText: string;
  iconName: 'award' | 'book-open' | 'sparkles' | 'rotate-ccw' | 'compass';
}

export interface UserProgressState {
  learnedWordIds: string[];
  reviewWordIds: string[];
  lessonProgress: Partial<Record<DepartmentId, LessonProgressRecord>>;
  xp: number;
  awardedActionKeys: string[];
  earnedBadgeIds: string[];
  quizAttempts: QuizAttemptRecord[];
  bestQuizPercentageByScope: Record<string, number>;
  dailyGoalTarget: number;
  dailyActivityDate: string;
  dailyWordIds: string[];
  activeDates: string[];
  practiceSessionsCompleted: number;
  reviewWordsCompletedCount: number;
}

export type QuizQuestionType = 'fill-blank' | 'scenario' | 'matching-pair';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  wordId: string;
  departmentId: DepartmentId;
  prompt: string;
  promptId: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  pairs?: Array<{ id: string; term: string; meaningId: string }>;
  explanationEn: string;
  explanationId: string;
}
