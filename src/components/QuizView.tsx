import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import {
  DepartmentCategory,
  DepartmentId,
  QuizQuestion,
  UserProgressState,
  VocabularyItem,
} from '../types/hoteltalk';
import {
  buildQuizQuestions,
  evaluateQuizQuestion,
  shuffleDeterministically,
} from '../utils/learningEngine';

interface QuizViewProps {
  departments: DepartmentCategory[];
  vocabulary: VocabularyItem[];
  progress: UserProgressState;
  onFinishQuiz: (
    scope: DepartmentId | 'all',
    score: number,
    total: number,
    missedWordIds: string[]
  ) => void;
  onOpenWordDetail: (word: VocabularyItem) => void;
  onPracticeReview: () => void;
}

interface AnswerRecord {
  question: QuizQuestion;
  correct: boolean;
  userAnswerText: string;
}

export function QuizView({
  departments,
  vocabulary,
  progress,
  onFinishQuiz,
  onOpenWordDetail,
  onPracticeReview,
}: QuizViewProps) {
  const [scope, setScope] = useState<DepartmentId | 'all'>('all');
  const [stage, setStage] = useState<'setup' | 'running' | 'results'>('setup');
  const [seed, setSeed] = useState<number>(101);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Per-question response inputs
  const [textResponse, setTextResponse] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [matchingMap, setMatchingMap] = useState<Record<string, string>>({});

  const [submitted, setSubmitted] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);
  const [history, setHistory] = useState<AnswerRecord[]>([]);

  const questions = useMemo(
    () => buildQuizQuestions(scope, vocabulary, seed, 6),
    [scope, vocabulary, seed]
  );

  const currentQuestion = questions[currentIndex];

  const shuffledMeaningsForMatch = useMemo(() => {
    if (!currentQuestion?.pairs) return [];
    return shuffleDeterministically(
      currentQuestion.pairs.map((p) => p.meaningId),
      seed + currentIndex * 19
    );
  }, [currentQuestion, seed, currentIndex]);

  const startNewQuiz = (newSeed = seed + 13) => {
    setSeed(newSeed);
    setCurrentIndex(0);
    setTextResponse('');
    setSelectedOption('');
    setMatchingMap({});
    setSubmitted(false);
    setIsCurrentCorrect(false);
    setHistory([]);
    setStage('running');
  };

  const canSubmitCurrent = () => {
    if (!currentQuestion || submitted) return false;
    if (currentQuestion.type === 'fill-blank') return textResponse.trim().length > 0;
    if (currentQuestion.type === 'scenario') return selectedOption.length > 0;
    if (currentQuestion.type === 'matching-pair' && currentQuestion.pairs) {
      return currentQuestion.pairs.every((p) => Boolean(matchingMap[p.id]));
    }
    return false;
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || !canSubmitCurrent()) return;

    let responsePayload: string | Record<string, string> = '';
    let displayAnswer = '';

    if (currentQuestion.type === 'fill-blank') {
      responsePayload = textResponse;
      displayAnswer = textResponse.trim();
    } else if (currentQuestion.type === 'scenario') {
      responsePayload = selectedOption;
      displayAnswer = selectedOption;
    } else if (currentQuestion.type === 'matching-pair') {
      responsePayload = matchingMap;
      displayAnswer =
        currentQuestion.pairs
          ?.map((p) => `${p.term} → ${matchingMap[p.id] ?? '?'}`)
          .join(', ') ?? '';
    }

    const correct = evaluateQuizQuestion(currentQuestion, responsePayload);
    setIsCurrentCorrect(correct);
    setSubmitted(true);
    setHistory((prev) => [
      ...prev,
      {
        question: currentQuestion,
        correct,
        userAnswerText: displayAnswer,
      },
    ]);
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setTextResponse('');
      setSelectedOption('');
      setMatchingMap({});
      setSubmitted(false);
      setIsCurrentCorrect(false);
    } else {
      const score = history.filter((h) => h.correct).length;
      const missedIds = history.filter((h) => !h.correct).map((h) => h.question.wordId);
      onFinishQuiz(scope, score, questions.length, missedIds);
      setStage('results');
    }
  };

  const bestForScope = progress.bestQuizPercentageByScope[scope] ?? 0;
  const vocabById = useMemo(() => new Map(vocabulary.map((v) => [v.id, v])), [vocabulary]);

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14283F]">
          Hospitality Vocabulary Quiz
        </h1>
        <p className="text-sm text-[#526377]">
          Short 6-question check mixing sentence completion, workplace scenarios, and matching.
        </p>
      </div>

      {/* SETUP SCREEN */}
      {stage === 'setup' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <label htmlFor="quiz-scope-select" className="block text-sm font-semibold text-[#14283F]">
              Choose Quiz Department (Pilih Topik Kuis)
            </label>
            <select
              id="quiz-scope-select"
              value={scope}
              onChange={(e) => setScope(e.target.value as DepartmentId | 'all')}
              className="w-full px-4 py-3 rounded-xl border border-[#14283F]/20 bg-[#FFFEFA] text-sm font-medium text-[#14283F] min-h-[48px]"
            >
              <option value="all">All 8 Hotel Departments (Mixed Review)</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.nameId})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10">
              <p className="text-xs text-[#526377]">Best Score for Selected Topic</p>
              <p className="font-display text-2xl font-bold text-[#14283F] tabular-nums mt-0.5">
                {bestForScope > 0 ? `${bestForScope}%` : 'No attempts yet'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10">
              <p className="text-xs text-[#526377]">Quiz Format</p>
              <p className="text-sm font-semibold text-[#14283F] mt-1">
                6 questions · Fill-in-the-blank, Scenarios & Matching
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startNewQuiz()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold min-h-[48px] cursor-pointer"
          >
            <span>Start Quiz (Mulai Kuis)</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          {progress.quizAttempts.length > 0 && (
            <div className="pt-4 border-t border-[#14283F]/10 space-y-2.5">
              <h2 className="text-xs font-semibold text-[#526377]">Recent Quiz Attempts</h2>
              <div className="space-y-2">
                {progress.quizAttempts.slice(0, 4).map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#F7F4ED]"
                  >
                    <span className="font-medium text-[#14283F]">
                      {attempt.departmentId === 'all'
                        ? 'All Departments'
                        : departments.find((d) => d.id === attempt.departmentId)?.name ??
                          attempt.departmentId}
                    </span>
                    <span className="tabular-nums font-semibold text-[#203044]">
                      {attempt.score}/{attempt.total} ({attempt.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* RUNNING QUIZ */}
      {stage === 'running' && currentQuestion && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#875F17]">
            <span className="tabular-nums">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="text-[#526377]">
              {currentQuestion.type === 'fill-blank'
                ? 'Fill in the blank'
                : currentQuestion.type === 'scenario'
                  ? 'Workplace Scenario'
                  : 'Matching Set'}
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#14283F] leading-snug">
              {currentQuestion.prompt}
            </h2>
            <p className="text-sm text-[#526377]">{currentQuestion.promptId}</p>
          </div>

          <form onSubmit={handleSubmitQuestion} className="space-y-5">
            {/* Fill-in-the-blank input */}
            {currentQuestion.type === 'fill-blank' && (
              <div>
                <label htmlFor="quiz-blank-input" className="sr-only">
                  Your answer
                </label>
                <input
                  id="quiz-blank-input"
                  type="text"
                  value={textResponse}
                  onChange={(e) => setTextResponse(e.target.value)}
                  disabled={submitted}
                  placeholder="Type the English hotel term..."
                  className="w-full px-4 py-3 rounded-xl border border-[#14283F]/20 bg-[#FFFEFA] text-[#14283F] text-base focus:outline-none focus:border-[#14283F]"
                />
              </div>
            )}

            {/* Scenario options */}
            {currentQuestion.type === 'scenario' && currentQuestion.options && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt) => {
                  const chosen = selectedOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={submitted}
                      onClick={() => setSelectedOption(opt)}
                      className={`p-4 rounded-xl border text-left text-sm font-semibold min-h-[48px] transition-colors cursor-pointer ${
                        chosen
                          ? 'bg-[#14283F] border-[#14283F] text-[#FFFEFA]'
                          : 'bg-[#FFFEFA] border-[#14283F]/15 text-[#14283F] hover:bg-[#F7F4ED]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Mini-matching pairs */}
            {currentQuestion.type === 'matching-pair' && currentQuestion.pairs && (
              <div className="space-y-3">
                {currentQuestion.pairs.map((pair) => (
                  <div
                    key={pair.id}
                    className="p-3.5 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <span className="font-semibold text-sm text-[#14283F]">{pair.term}</span>
                    <select
                      aria-label={`Select Indonesian meaning for ${pair.term}`}
                      disabled={submitted}
                      value={matchingMap[pair.id] ?? ''}
                      onChange={(e) =>
                        setMatchingMap((prev) => ({ ...prev, [pair.id]: e.target.value }))
                      }
                      className="px-3 py-2 rounded-lg border border-[#14283F]/20 bg-[#FFFEFA] text-sm text-[#203044] min-h-[44px] sm:min-w-[260px]"
                    >
                      <option value="">Choose Indonesian meaning...</option>
                      {shuffledMeaningsForMatch.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            {!submitted ? (
              <button
                type="submit"
                disabled={!canSubmitCurrent()}
                className="px-6 py-3 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] disabled:opacity-40 text-sm font-semibold min-h-[44px] cursor-pointer disabled:cursor-not-allowed"
              >
                Submit Answer
              </button>
            ) : (
              <div
                role="status"
                className={`p-4 rounded-xl border space-y-2 ${
                  isCurrentCorrect
                    ? 'bg-[#DCFCE7] border-[#166534]/30 text-[#14283F]'
                    : 'bg-[#FEF2F2] border-[#9A3412]/30 text-[#14283F]'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {isCurrentCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                      <span className="text-[#166534]">Correct! Jawaban benar.</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                      <span className="text-[#9A3412]">
                        {currentQuestion.type === 'matching-pair'
                          ? 'Check the correct pairs below:'
                          : `Correct answer: "${currentQuestion.correctAnswer}"`}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm text-[#203044]">{currentQuestion.explanationEn}</p>
                <p className="text-xs text-[#526377]">{currentQuestion.explanationId}</p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] text-sm font-semibold min-h-[44px] cursor-pointer"
                  >
                    <span>
                      {currentIndex + 1 < questions.length ? 'Next Question' : 'See Quiz Results'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </form>
        </section>
      )}

      {/* RESULTS SCREEN */}
      {stage === 'results' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          {(() => {
            const correctCount = history.filter((h) => h.correct).length;
            const total = history.length;
            const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
            const missedItems = history.filter((h) => !h.correct);

            return (
              <>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#14283F] text-[#D7A84B] flex items-center justify-center shrink-0">
                    <Trophy className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#875F17]">Quiz Summary</p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14283F] tabular-nums">
                      Score: {correctCount} / {total} ({pct}%)
                    </h2>
                    <p className="text-sm text-[#526377]">
                      {pct >= 80
                        ? 'Excellent work! Your hotel English is getting stronger.'
                        : pct >= 60
                          ? 'Good progress! Review the missed terms to lock them in.'
                          : 'Keep practising! Every review helps build confidence for real service.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10">
                    <p className="text-xs text-[#526377]">Correct Answers</p>
                    <p className="font-display text-xl font-bold text-[#166534] tabular-nums">
                      {correctCount}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10">
                    <p className="text-xs text-[#526377]">Words to Review</p>
                    <p className="font-display text-xl font-bold text-[#9A3412] tabular-nums">
                      {missedItems.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10">
                    <p className="text-xs text-[#526377]">Best Score (This Topic)</p>
                    <p className="font-display text-xl font-bold text-[#14283F] tabular-nums">
                      {Math.max(bestForScope, pct)}%
                    </p>
                  </div>
                </div>

                {/* Answer Breakdown */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#14283F]">
                    Question Review (Pembahasan)
                  </h3>
                  <div className="space-y-2.5">
                    {history.map((item, idx) => {
                      const wordObj = vocabById.get(item.question.wordId);
                      return (
                        <div
                          key={item.question.id}
                          className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#526377]">
                              Q{idx + 1} ·{' '}
                              <span
                                className={
                                  item.correct ? 'text-[#166534]' : 'text-[#9A3412]'
                                }
                              >
                                {item.correct ? 'Correct' : 'Needs Review'}
                              </span>
                            </span>
                            {wordObj && (
                              <button
                                type="button"
                                onClick={() => onOpenWordDetail(wordObj)}
                                className="text-xs font-semibold text-[#14283F] hover:underline cursor-pointer"
                              >
                                Open “{wordObj.term}”
                              </button>
                            )}
                          </div>
                          <p className="text-sm font-medium text-[#14283F]">
                            {item.question.explanationEn}
                          </p>
                          <p className="text-xs text-[#526377]">{item.question.explanationId}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => startNewQuiz(seed + 29)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold min-h-[44px] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Retry Quiz</span>
                  </button>

                  {missedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={onPracticeReview}
                      className="px-5 py-3 rounded-xl bg-[#D7A84B] text-[#14283F] hover:bg-[#e3b760] text-sm font-semibold min-h-[44px] cursor-pointer"
                    >
                      Review Missed Vocabulary
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setStage('setup')}
                    className="px-5 py-3 rounded-xl border border-[#14283F]/20 text-[#14283F] hover:bg-[#F7F4ED] text-sm font-medium min-h-[44px] cursor-pointer"
                  >
                    Change Topic
                  </button>
                </div>
              </>
            );
          })()}
        </section>
      )}
    </div>
  );
}
