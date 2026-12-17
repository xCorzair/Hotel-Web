import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Info,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { DepartmentCategory, UserProgressState, VocabularyItem } from '../types/hoteltalk';
import {
  buildBlankedSentence,
  chunkItems,
  isAnswerCorrect,
  shuffleDeterministically,
} from '../utils/learningEngine';
import { speakEnglishTerm } from '../utils/speech';
import { DepartmentIcon } from './DepartmentIcon';

interface LessonFlowViewProps {
  department: DepartmentCategory;
  words: VocabularyItem[];
  progress: UserProgressState;
  onExit: () => void;
  onMarkWordViewed: (deptId: DepartmentCategory['id'], wordId: string, chunkIndex: number) => void;
  onToggleLearned: (wordId: string) => void;
  onToggleReview: (wordId: string) => void;
  onCompleteLesson: (deptId: DepartmentCategory['id']) => void;
  onOpenPractice: (deptId: DepartmentCategory['id']) => void;
}

type LessonStage = 'preview' | 'learn' | 'mini-practice' | 'check' | 'summary';

export function LessonFlowView({
  department,
  words,
  progress,
  onExit,
  onMarkWordViewed,
  onToggleLearned,
  onToggleReview,
  onCompleteLesson,
  onOpenPractice,
}: LessonFlowViewProps) {
  const savedLesson = progress.lessonProgress[department.id];
  const chunks = useMemo(() => chunkItems(words, 5), [words]);

  const [stage, setStage] = useState<LessonStage>('preview');
  const [chunkIndex, setChunkIndex] = useState<number>(
    savedLesson && savedLesson.currentChunkIndex < chunks.length
      ? savedLesson.currentChunkIndex
      : 0
  );
  const [wordIndexInChunk, setWordIndexInChunk] = useState<number>(0);
  const [speechNote, setSpeechNote] = useState<string | null>(null);

  // Mini-practice state (Matching 4 words from the current chunk)
  const practiceWords = useMemo(() => {
    const activeChunk = chunks[chunkIndex] ?? words.slice(0, 4);
    return activeChunk.slice(0, 4);
  }, [chunks, chunkIndex, words]);

  const shuffledMeanings = useMemo(
    () =>
      shuffleDeterministically(
        practiceWords.map((w) => ({ id: w.id, meaningId: w.meaningId })),
        chunkIndex * 13 + words.length
      ),
    [practiceWords, chunkIndex, words.length]
  );

  const [selectedEnglishId, setSelectedEnglishId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [practiceError, setPracticeError] = useState<string | null>(null);

  // Knowledge check state (3 short contextual items)
  const checkItems = useMemo(() => {
    const chunk = chunks[chunkIndex] ?? words;
    return chunk.slice(0, 3);
  }, [chunks, chunkIndex, words]);

  const [checkIndex, setCheckIndex] = useState(0);
  const [checkAnswer, setCheckAnswer] = useState('');
  const [checkSubmitted, setCheckSubmitted] = useState(false);
  const [checkCorrectCount, setCheckCorrectCount] = useState(0);

  const currentChunk = chunks[chunkIndex] ?? [];
  const currentWord = currentChunk[wordIndexInChunk];

  const handleStartLearn = () => {
    setStage('learn');
    setWordIndexInChunk(0);
    if (currentChunk[0]) {
      onMarkWordViewed(department.id, currentChunk[0].id, chunkIndex);
    }
  };

  const handlePronounce = (term: string, audioSource?: string) => {
    setSpeechNote(null);
    const res = speakEnglishTerm(term, audioSource);
    if (!res.ok) {
      setSpeechNote(res.message ?? 'Audio unavailable; please use the phonetic guide.');
    }
  };

  const handleMoveWord = (nextIdx: number) => {
    if (nextIdx >= 0 && nextIdx < currentChunk.length) {
      setWordIndexInChunk(nextIdx);
      setSpeechNote(null);
      onMarkWordViewed(department.id, currentChunk[nextIdx].id, chunkIndex);
    }
  };

  const handleSwitchChunk = (nextChunk: number) => {
    if (nextChunk >= 0 && nextChunk < chunks.length) {
      setChunkIndex(nextChunk);
      setWordIndexInChunk(0);
      setSpeechNote(null);
      setMatchedIds([]);
      setSelectedEnglishId(null);
      setPracticeError(null);
      if (chunks[nextChunk]?.[0]) {
        onMarkWordViewed(department.id, chunks[nextChunk][0].id, nextChunk);
      }
    }
  };

  const handleMatchMeaning = (meaningWordId: string) => {
    if (!selectedEnglishId || matchedIds.includes(meaningWordId)) return;
    if (selectedEnglishId === meaningWordId) {
      setMatchedIds((prev) => [...prev, meaningWordId]);
      setSelectedEnglishId(null);
      setPracticeError(null);
    } else {
      setPracticeError('Not quite a match — try checking the Indonesian meaning again.');
      setSelectedEnglishId(null);
    }
  };

  const handleStartCheck = () => {
    setCheckIndex(0);
    setCheckAnswer('');
    setCheckSubmitted(false);
    setCheckCorrectCount(0);
    setStage('check');
  };

  const currentCheckWord = checkItems[checkIndex];
  const isCheckRight = currentCheckWord
    ? isAnswerCorrect(checkAnswer, currentCheckWord.term, currentCheckWord.acceptedAnswers)
    : false;

  const handleSubmitCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCheckWord || checkSubmitted) return;
    setCheckSubmitted(true);
    if (isCheckRight) {
      setCheckCorrectCount((c) => c + 1);
    }
  };

  const handleNextCheck = () => {
    if (checkIndex + 1 < checkItems.length) {
      setCheckIndex((i) => i + 1);
      setCheckAnswer('');
      setCheckSubmitted(false);
    } else {
      onCompleteLesson(department.id);
      setStage('summary');
    }
  };

  const deptReviewWords = words.filter((w) => progress.reviewWordIds.includes(w.id));
  const deptLearnedCount = words.filter((w) => progress.learnedWordIds.includes(w.id)).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {/* Top Lesson Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#203044] hover:text-[#14283F] min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Departments</span>
        </button>

        <div className="text-xs font-medium text-[#526377] tabular-nums">
          {department.name} · {deptLearnedCount}/{words.length} learned
        </div>
      </div>

      {/* Stage Stepper */}
      <div className="hotel-card rounded-xl p-3 flex items-center justify-between gap-2 overflow-x-auto text-xs">
        {[
          { id: 'preview', label: '1. Preview' },
          { id: 'learn', label: '2. Learn Words' },
          { id: 'mini-practice', label: '3. Mini-Practice' },
          { id: 'check', label: '4. Quick Check' },
          { id: 'summary', label: '5. Summary' },
        ].map((step) => {
          const active = stage === step.id;
          return (
            <span
              key={step.id}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap ${
                active
                  ? 'bg-[#14283F] text-[#FFFEFA] font-semibold'
                  : 'text-[#526377]'
              }`}
            >
              {step.label}
            </span>
          );
        })}
      </div>

      {/* STAGE 1: PREVIEW */}
      {stage === 'preview' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#14283F] text-[#D7A84B] flex items-center justify-center shrink-0">
              <DepartmentIcon iconName={department.iconName} className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#875F17]">
                Department 0{department.order} · {words.length} Vocabulary Words
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14283F]">
                {department.name}
              </h1>
              <p className="text-sm font-medium text-[#526377]">{department.nameId}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10 space-y-2">
            <h2 className="text-xs font-semibold text-[#526377]">
              Learning Goal · Tujuan Belajar
            </h2>
            <p className="text-base font-medium text-[#14283F]">{department.learningGoal}</p>
            <p className="text-sm text-[#526377]">{department.learningGoalId}</p>
          </div>

          {/* Chunk selector so learners study 5 words at a time */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#526377]">
              Choose a 5-word mini-session (Pilih sesi singkat 5 kata)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {chunks.map((chunk, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setChunkIndex(idx)}
                  className={`p-3 rounded-xl border text-left transition-colors min-h-[44px] cursor-pointer ${
                    chunkIndex === idx
                      ? 'bg-[#14283F] text-[#FFFEFA] border-[#14283F]'
                      : 'bg-[#FFFEFA] text-[#203044] border-[#14283F]/15 hover:bg-[#F7F4ED]'
                  }`}
                >
                  <p className="text-xs font-semibold">Session {idx + 1}</p>
                  <p
                    className={`text-xs truncate ${
                      chunkIndex === idx ? 'text-[#F7F4ED]/80' : 'text-[#526377]'
                    }`}
                  >
                    {chunk.map((w) => w.term).join(', ')}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleStartLearn}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] font-semibold text-sm min-h-[48px] cursor-pointer"
            >
              <span>
                {savedLesson?.completed ? 'Review Session' : `Start Session ${chunkIndex + 1}`}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {savedLesson?.completed && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Lesson completed — feel free to revisit anytime
              </span>
            )}
          </div>
        </section>
      )}

      {/* STAGE 2: LEARN WORDS (CHUNKED 5 AT A TIME) */}
      {stage === 'learn' && currentWord && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#875F17] tabular-nums">
              Session {chunkIndex + 1} of {chunks.length} · Word {wordIndexInChunk + 1} of{' '}
              {currentChunk.length}
            </span>

            <div className="flex items-center gap-1.5">
              {chunks.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSwitchChunk(idx)}
                  aria-label={`Switch to session ${idx + 1}`}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium min-h-[36px] cursor-pointer ${
                    idx === chunkIndex
                      ? 'bg-[#14283F] text-[#FFFEFA]'
                      : 'bg-[#F7F4ED] text-[#526377] hover:text-[#14283F]'
                  }`}
                >
                  S{idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Main Word Card */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-xs text-[#526377]">
                  {currentWord.partOfSpeech} · Level {currentWord.difficulty}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#14283F] mt-1">
                  {currentWord.term}
                </h2>
                <p className="font-mono text-sm text-[#526377] mt-1">{currentWord.phonetic}</p>
              </div>

              <button
                type="button"
                onClick={() => handlePronounce(currentWord.term, currentWord.audioSource)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F7F4ED] border border-[#14283F]/15 hover:bg-[#EDE7DA] text-sm font-semibold text-[#14283F] min-h-[44px] cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Listen</span>
              </button>
            </div>

            {speechNote && (
              <p className="text-xs text-[#875F17] bg-[#F7F4ED] p-3 rounded-xl">{speechNote}</p>
            )}

            <div className="pt-4 border-t border-[#14283F]/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-[#875F17] mb-1">
                  Indonesian Meaning
                </p>
                <p className="text-lg font-semibold text-[#14283F]">{currentWord.meaningId}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#526377] mb-1">Simple English</p>
                <p className="text-sm text-[#203044] leading-relaxed">
                  {currentWord.simpleDefinition}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10 space-y-1.5">
              <p className="text-xs font-semibold text-[#526377]">Hotel Example</p>
              <p className="text-base font-medium text-[#14283F]">
                “{currentWord.exampleSentence}”
              </p>
              <p className="text-sm text-[#526377]">{currentWord.exampleTranslationId}</p>
            </div>

            <p className="text-sm text-[#203044]">
              <span className="font-semibold text-[#14283F]">Workplace context: </span>
              {currentWord.workplaceContext}
            </p>

            {currentWord.variationNote && (
              <p className="text-xs text-[#526377] flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#203C58]" aria-hidden="true" />
                <span>{currentWord.variationNote}</span>
              </p>
            )}

            {currentWord.policyNote && (
              <p className="text-xs text-[#875F17] flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{currentWord.policyNote}</span>
              </p>
            )}
          </div>

          {/* Learned / Review Toggles */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onToggleLearned(currentWord.id)}
              className={`flex-1 min-w-[180px] min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                progress.learnedWordIds.includes(currentWord.id)
                  ? 'bg-[#14283F] text-[#FFFEFA]'
                  : 'bg-[#F7F4ED] text-[#14283F] border border-[#14283F]/20 hover:bg-[#EDE7DA]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>
                {progress.learnedWordIds.includes(currentWord.id)
                  ? 'Marked as Learned'
                  : 'Mark as Learned'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleReview(currentWord.id)}
              className={`flex-1 min-w-[180px] min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                progress.reviewWordIds.includes(currentWord.id)
                  ? 'bg-[#D7A84B] text-[#14283F]'
                  : 'bg-[#FFFEFA] text-[#203044] border border-[#14283F]/20 hover:bg-[#F7F4ED]'
              }`}
            >
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              <span>
                {progress.reviewWordIds.includes(currentWord.id)
                  ? 'Saved for Review'
                  : 'Save for Review'}
              </span>
            </button>
          </div>

          {/* Previous / Next Controls */}
          <div className="pt-4 border-t border-[#14283F]/10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleMoveWord(wordIndexInChunk - 1)}
              disabled={wordIndexInChunk === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#14283F]/20 text-sm font-medium text-[#14283F] disabled:opacity-40 min-h-[44px] cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            {wordIndexInChunk + 1 < currentChunk.length ? (
              <button
                type="button"
                onClick={() => handleMoveWord(wordIndexInChunk + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold min-h-[44px] cursor-pointer"
              >
                <span>Next Word</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMatchedIds([]);
                  setSelectedEnglishId(null);
                  setPracticeError(null);
                  setStage('mini-practice');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D7A84B] text-[#14283F] hover:bg-[#e3b760] text-sm font-semibold min-h-[44px] cursor-pointer"
              >
                <span>Continue to Mini-Practice</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* STAGE 3: BRIEF MINI-PRACTICE */}
      {stage === 'mini-practice' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#875F17]">Step 3 · Mini-Practice</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#14283F]">
              Match each English word to its Indonesian meaning
            </h2>
            <p className="text-sm text-[#526377]">
              Klik kata bahasa Inggris terlebih dahulu, lalu klik arti bahasa Indonesianya.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#526377]">English Term</p>
              {practiceWords.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                const isSelected = selectedEnglishId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => {
                      setSelectedEnglishId(item.id);
                      setPracticeError(null);
                    }}
                    className={`w-full p-3.5 rounded-xl border text-left font-medium text-sm min-h-[48px] flex items-center justify-between transition-colors cursor-pointer ${
                      isMatched
                        ? 'bg-[#DCFCE7] border-[#166534]/30 text-[#166534]'
                        : isSelected
                          ? 'bg-[#14283F] border-[#14283F] text-[#FFFEFA]'
                          : 'bg-[#FFFEFA] border-[#14283F]/15 text-[#14283F] hover:bg-[#F7F4ED]'
                    }`}
                  >
                    <span>{item.term}</span>
                    {isMatched && <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#526377]">Bahasa Indonesia</p>
              {shuffledMeanings.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleMatchMeaning(item.id)}
                    className={`w-full p-3.5 rounded-xl border text-left text-sm min-h-[48px] flex items-center justify-between transition-colors cursor-pointer ${
                      isMatched
                        ? 'bg-[#DCFCE7] border-[#166534]/30 text-[#166534]'
                        : selectedEnglishId
                          ? 'bg-[#F7F4ED] border-[#D7A84B] text-[#14283F] hover:bg-[#EDE7DA]'
                          : 'bg-[#FFFEFA] border-[#14283F]/15 text-[#203044]'
                    }`}
                  >
                    <span>{item.meaningId}</span>
                    {isMatched && <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          {practiceError && (
            <p className="text-sm text-[#9A3412] bg-[#FEF2F2] border border-[#9A3412]/20 p-3 rounded-xl">
              {practiceError}
            </p>
          )}

          <div className="pt-4 border-t border-[#14283F]/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStage('learn')}
              className="text-sm font-medium text-[#526377] hover:text-[#14283F] min-h-[44px] cursor-pointer"
            >
              Back to Word Cards
            </button>

            <button
              type="button"
              disabled={matchedIds.length < practiceWords.length}
              onClick={handleStartCheck}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] disabled:opacity-40 text-sm font-semibold min-h-[44px] cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Start Quick Knowledge Check</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STAGE 4: SHORT KNOWLEDGE CHECK */}
      {stage === 'check' && currentCheckWord && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#875F17]">
              Step 4 · Quick Check ({checkIndex + 1} of {checkItems.length})
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold text-[#14283F]">
              {buildBlankedSentence(currentCheckWord)}
            </h2>
            <p className="text-sm text-[#526377]">
              Clue (Arti): <span className="font-semibold text-[#203044]">{currentCheckWord.meaningId}</span>
            </p>
          </div>

          <form onSubmit={handleSubmitCheck} className="space-y-4">
            <div>
              <label htmlFor="lesson-check-input" className="block text-xs font-semibold text-[#526377] mb-1.5">
                Type the English hotel word (Ketik kata bahasa Inggrisnya)
              </label>
              <input
                id="lesson-check-input"
                type="text"
                value={checkAnswer}
                onChange={(e) => setCheckAnswer(e.target.value)}
                disabled={checkSubmitted}
                placeholder="Type your answer..."
                className="w-full px-4 py-3 rounded-xl border border-[#14283F]/20 bg-[#FFFEFA] text-[#14283F] text-base focus:outline-none focus:border-[#14283F]"
              />
            </div>

            {!checkSubmitted ? (
              <button
                type="submit"
                disabled={!checkAnswer.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] disabled:opacity-40 text-sm font-semibold min-h-[44px] cursor-pointer disabled:cursor-not-allowed"
              >
                Check Answer
              </button>
            ) : (
              <div
                className={`p-4 rounded-xl border space-y-1.5 ${
                  isCheckRight
                    ? 'bg-[#DCFCE7] border-[#166534]/30 text-[#14283F]'
                    : 'bg-[#FEF2F2] border-[#9A3412]/30 text-[#14283F]'
                }`}
              >
                <p className="text-sm font-bold">
                  {isCheckRight ? 'Correct! Jawaban benar.' : `Answer: "${currentCheckWord.term}"`}
                </p>
                <p className="text-sm">{currentCheckWord.simpleDefinition}</p>
                <p className="text-xs text-[#526377]">{currentCheckWord.exampleTranslationId}</p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleNextCheck}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] text-sm font-semibold min-h-[44px] cursor-pointer"
                  >
                    <span>
                      {checkIndex + 1 < checkItems.length ? 'Next Question' : 'Finish Lesson'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </form>
        </section>
      )}

      {/* STAGE 5: LESSON SUMMARY */}
      {stage === 'summary' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#166534]">Lesson Complete · Pelajaran Selesai</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14283F]">
              Well done on {department.name}!
            </h2>
            <p className="text-sm text-[#526377]">
              You scored {checkCorrectCount} of {checkItems.length} on the quick check and earned
              lesson completion XP.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10">
              <p className="text-xs text-[#526377]">Learned in {department.name}</p>
              <p className="font-display text-2xl font-bold text-[#14283F] tabular-nums">
                {deptLearnedCount} / {words.length} words
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10">
              <p className="text-xs text-[#526377]">Saved for Review</p>
              <p className="font-display text-2xl font-bold text-[#875F17] tabular-nums">
                {deptReviewWords.length} words
              </p>
            </div>
          </div>

          {deptReviewWords.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FFFEFA] border border-[#14283F]/15 space-y-2">
              <p className="text-xs font-semibold text-[#875F17] inline-flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Suggested Review Words
              </p>
              <p className="text-sm text-[#203044]">
                {deptReviewWords.map((w) => w.term).join(' · ')}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenPractice(department.id)}
              className="px-5 py-3 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold min-h-[44px] cursor-pointer"
            >
              Practice {department.name} Words
            </button>
            {chunkIndex + 1 < chunks.length && (
              <button
                type="button"
                onClick={() => {
                  handleSwitchChunk(chunkIndex + 1);
                  setStage('learn');
                }}
                className="px-5 py-3 rounded-xl bg-[#D7A84B] text-[#14283F] hover:bg-[#e3b760] text-sm font-semibold min-h-[44px] cursor-pointer"
              >
                Continue to Session {chunkIndex + 2}
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="px-5 py-3 rounded-xl border border-[#14283F]/20 text-[#14283F] hover:bg-[#F7F4ED] text-sm font-medium min-h-[44px] cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
