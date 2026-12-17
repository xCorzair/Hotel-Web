import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardXp,
  chunkItems,
  computeDepartmentStatus,
  evaluateBadges,
  evaluateQuizQuestion,
  isAnswerCorrect,
  normalizeAnswer,
  recordDailyWordActivity,
  recordQuizAttempt,
  buildQuizQuestions,
} from './learningEngine';
import { createInitialProgressState } from './storage';
import { VOCABULARY_DATA } from '../data/vocabulary';
import { HOTEL_DEPARTMENTS } from '../data/departments';

test('dataset covers all 8 hotel departments with at least 15 items each', () => {
  assert.equal(HOTEL_DEPARTMENTS.length, 8);
  for (const dept of HOTEL_DEPARTMENTS) {
    const items = VOCABULARY_DATA.filter((v) => v.categoryId === dept.id);
    assert.ok(items.length >= 15, `${dept.id} has ${items.length} items, expected >= 15`);
  }
});

test('fair answer validation ignores capitalization, extra spaces, and accepts genuine equivalents', () => {
  assert.equal(normalizeAnswer('  Check-In  '), 'check-in');
  assert.equal(isAnswerCorrect('  RECEPTIONIST ', 'receptionist'), true);
  assert.equal(isAnswerCorrect('  front   desk  ', 'reception desk', ['front desk']), true);
  assert.equal(isAnswerCorrect('keycard', 'room key', ['key card', 'keycard']), true);
  assert.equal(isAnswerCorrect('   ', 'room key'), false);
  assert.equal(isAnswerCorrect('towel', 'passport'), false);
});

test('awardXp prevents repeated duplicate clicks from granting unlimited XP', () => {
  const initial = createInitialProgressState('2026-12-02');
  const once = awardXp(initial, 'lesson-front-office', 30);
  const twice = awardXp(once, 'lesson-front-office', 30);
  assert.equal(once.xp, 30);
  assert.equal(twice.xp, 30);
  assert.equal(twice.awardedActionKeys.length, 1);
});

test('recordDailyWordActivity tracks unique words per local calendar day and resets on new day', () => {
  const day1 = createInitialProgressState('2026-12-02');
  const s1 = recordDailyWordActivity(day1, 'fo-guest', '2026-12-02');
  const s2 = recordDailyWordActivity(s1, 'fo-guest', '2026-12-02');
  const s3 = recordDailyWordActivity(s2, 'fo-lobby', '2026-12-02');
  assert.equal(s3.dailyWordIds.length, 2);

  const nextDay = recordDailyWordActivity(s3, 'fo-passport', '2026-12-03');
  assert.equal(nextDay.dailyActivityDate, '2026-12-03');
  assert.deepEqual(nextDay.dailyWordIds, ['fo-passport']);
  assert.deepEqual(nextDay.activeDates, ['2026-12-02', '2026-12-03']);
});

test('badge evaluation unlocks badges strictly when criteria are met', () => {
  let state = createInitialProgressState('2026-12-02');
  assert.deepEqual(evaluateBadges(state, VOCABULARY_DATA), []);

  state = {
    ...state,
    lessonProgress: {
      'front-office': {
        departmentId: 'front-office',
        started: true,
        completed: true,
        currentChunkIndex: 2,
        viewedWordIds: [],
        practiceCompleted: true,
        checkCompleted: true,
        lastUpdatedAt: '2026-12-02T10:00:00Z',
      },
    },
    learnedWordIds: VOCABULARY_DATA.slice(0, 15).map((v) => v.id),
    practiceSessionsCompleted: 3,
    reviewWordsCompletedCount: 5,
  };

  // Add words from 4 departments
  state.learnedWordIds = [
    'fo-guest',
    'hk-towel',
    'fb-menu',
    'cg-luggage',
    ...VOCABULARY_DATA.slice(0, 15).map((v) => v.id),
  ];

  const badges = evaluateBadges(state, VOCABULARY_DATA);
  assert.ok(badges.includes('first-lesson'));
  assert.ok(badges.includes('word-explorer'));
  assert.ok(badges.includes('practice-champion'));
  assert.ok(badges.includes('review-hero'));
  assert.ok(badges.includes('hotel-starter'));
});

test('computeDepartmentStatus differentiates not_started, in_progress, completed, and needs_review', () => {
  let state = createInitialProgressState('2026-12-02');
  assert.equal(computeDepartmentStatus('front-office', state, VOCABULARY_DATA), 'not_started');

  state = { ...state, learnedWordIds: ['fo-guest'] };
  assert.equal(computeDepartmentStatus('front-office', state, VOCABULARY_DATA), 'in_progress');

  state = {
    ...state,
    lessonProgress: {
      'front-office': {
        departmentId: 'front-office',
        started: true,
        completed: true,
        currentChunkIndex: 2,
        viewedWordIds: [],
        practiceCompleted: true,
        checkCompleted: true,
        lastUpdatedAt: '2026-12-02T10:00:00Z',
      },
    },
  };
  assert.equal(computeDepartmentStatus('front-office', state, VOCABULARY_DATA), 'completed');

  state = { ...state, reviewWordIds: ['fo-passport'] };
  assert.equal(computeDepartmentStatus('front-office', state, VOCABULARY_DATA), 'needs_review');
});

test('buildQuizQuestions creates mixed question types and evaluates responses accurately', () => {
  const questions = buildQuizQuestions('front-office', VOCABULARY_DATA, 42, 6);
  assert.equal(questions.length, 6);

  const types = new Set(questions.map((q) => q.type));
  assert.ok(types.has('fill-blank'));
  assert.ok(types.has('scenario'));
  assert.ok(types.has('matching-pair'));

  const fillQ = questions.find((q) => q.type === 'fill-blank')!;
  assert.equal(evaluateQuizQuestion(fillQ, `  ${fillQ.correctAnswer.toUpperCase()} `), true);
  assert.equal(evaluateQuizQuestion(fillQ, 'completely-wrong-word'), false);

  const matchQ = questions.find((q) => q.type === 'matching-pair')!;
  const correctMap = Object.fromEntries(matchQ.pairs!.map((p) => [p.id, p.meaningId]));
  assert.equal(evaluateQuizQuestion(matchQ, correctMap), true);
});

test('recordQuizAttempt adds missed words to review list and tracks best score', () => {
  const initial = createInitialProgressState('2026-12-02');
  const next = recordQuizAttempt(initial, 'housekeeping', 4, 6, ['hk-towel'], '2026-12-02');
  assert.equal(next.quizAttempts.length, 1);
  assert.equal(next.bestQuizPercentageByScope.housekeeping, 67);
  assert.ok(next.reviewWordIds.includes('hk-towel'));
  assert.equal(next.xp, 25);
});

test('chunkItems splits department words into manageable 5-word mini-sessions', () => {
  const fo = VOCABULARY_DATA.filter((v) => v.categoryId === 'front-office');
  const chunks = chunkItems(fo, 5);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 5);
});
