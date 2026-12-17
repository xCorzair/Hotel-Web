import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Layers,
  RotateCcw,
  Shuffle,
  Type,
  Volume2,
} from 'lucide-react';
import {
  DepartmentCategory,
  DepartmentId,
  UserProgressState,
  VocabularyItem,
} from '../types/hoteltalk';
import {
  buildBlankedSentence,
  isAnswerCorrect,
  shuffleDeterministically,
} from '../utils/learningEngine';
import { speakEnglishTerm } from '../utils/speech';

interface PracticeViewProps {
  departments: DepartmentCategory[];
  vocabulary: VocabularyItem[];
  progress: UserProgressState;
  initialScope?: DepartmentId | 'all' | 'review';
  onCompletePracticeSession: (activityType: string, scope: string, wordIds: string[]) => void;
  onMarkFlashcardKnown: (wordId: string) => void;
  onMarkFlashcardReview: (wordId: string) => void;
}

type PracticeMode = 'matching' | 'flashcards' | 'spelling';

export function PracticeView({
  departments,
  vocabulary,
  progress,
  initialScope = 'all',
  onCompletePracticeSession,
  onMarkFlashcardKnown,
  onMarkFlashcardReview,
}: PracticeViewProps) {
  const [mode, setMode] = useState<PracticeMode>('matching');
  const [scope, setScope] = useState<DepartmentId | 'all' | 'review'>(initialScope);
  const [sessionSeed, setSessionSeed] = useState<number>(1);

  const scopedPool = useMemo(() => {
    if (scope === 'review') {
      const reviewItems = vocabulary.filter((w) => progress.reviewWordIds.includes(w.id));
      return reviewItems.length > 0 ? reviewItems : vocabulary.slice(0, 6);
    }
    if (scope === 'all') return vocabulary;
    return vocabulary.filter((w) => w.categoryId === scope);
  }, [scope, vocabulary, progress.reviewWordIds]);

  const sessionWords = useMemo(
    () => shuffleDeterministically(scopedPool, sessionSeed).slice(0, Math.min(6, scopedPool.length)),
    [scopedPool, sessionSeed]
  );

  // =====================================
  // A. MATCHING STATE
  // =====================================
  const shuffledRightColumn = useMemo(
    () =>
      shuffleDeterministically(
        sessionWords.map((w) => ({ id: w.id, meaningId: w.meaningId })),
        sessionSeed + 77
      ),
    [sessionWords, sessionSeed]
  );
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchFeedback, setMatchFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [matchingFinished, setMatchingFinished] = useState(false);

  // =====================================
  // B. FLASHCARD STATE
  // =====================================
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flashcardSummary, setFlashcardSummary] = useState<{
    known: number;
    review: number;
  }>({ known: 0, review: 0 });
  const [flashcardsDone, setFlashcardsDone] = useState(false);
  const [speechNote, setSpeechNote] = useState<string | null>(null);

  // =====================================
  // C. SPELLING / COMPLETION STATE
  // =====================================
  const [spellIndex, setSpellIndex] = useState(0);
  const [spellInput, setSpellInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [spellResult, setSpellResult] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [spellCorrectCount, setSpellCorrectCount] = useState(0);
  const [spellingDone, setSpellingDone] = useState(false);

  const resetAllActivityStates = (newSeed: number) => {
    setSessionSeed(newSeed);
    setSelectedLeftId(null);
    setMatchedIds([]);
    setMatchFeedback(null);
    setMatchingFinished(false);

    setCardIndex(0);
    setIsFlipped(false);
    setFlashcardSummary({ known: 0, review: 0 });
    setFlashcardsDone(false);
    setSpeechNote(null);

    setSpellIndex(0);
    setSpellInput('');
    setShowHint(false);
    setSpellResult('idle');
    setSpellCorrectCount(0);
    setSpellingDone(false);
  };

  const handleScopeChange = (nextScope: DepartmentId | 'all' | 'review') => {
    setScope(nextScope);
    resetAllActivityStates(sessionSeed + 1);
  };

  const handleModeChange = (nextMode: PracticeMode) => {
    setMode(nextMode);
    resetAllActivityStates(sessionSeed + 1);
  };

  // Matching handlers
  const handleSelectMeaning = (meaningWordId: string) => {
    if (!selectedLeftId || matchedIds.includes(meaningWordId)) return;
    const leftWord = sessionWords.find((w) => w.id === selectedLeftId);
    if (selectedLeftId === meaningWordId) {
      const nextMatched = [...matchedIds, meaningWordId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      setMatchFeedback({
        ok: true,
        text: `Matched! "${leftWord?.term}" = ${leftWord?.meaningId}.`,
      });
      if (nextMatched.length === sessionWords.length) {
        setMatchingFinished(true);
        onCompletePracticeSession(
          'matching',
          scope,
          sessionWords.map((w) => w.id)
        );
      }
    } else {
      setMatchFeedback({
        ok: false,
        text: `Not a match for "${leftWord?.term}". Try another Indonesian meaning.`,
      });
      setSelectedLeftId(null);
    }
  };

  // Flashcard handlers
  const activeFlashcard = sessionWords[cardIndex];
  const handleFlashcardDecision = (decision: 'known' | 'review') => {
    if (!activeFlashcard) return;
    if (decision === 'known') {
      onMarkFlashcardKnown(activeFlashcard.id);
      setFlashcardSummary((s) => ({ ...s, known: s.known + 1 }));
    } else {
      onMarkFlashcardReview(activeFlashcard.id);
      setFlashcardSummary((s) => ({ ...s, review: s.review + 1 }));
    }

    if (cardIndex + 1 < sessionWords.length) {
      setCardIndex((i) => i + 1);
      setIsFlipped(false);
      setSpeechNote(null);
    } else {
      setFlashcardsDone(true);
      onCompletePracticeSession(
        'flashcards',
        scope,
        sessionWords.map((w) => w.id)
      );
    }
  };

  // Spelling handlers
  const activeSpellWord = sessionWords[spellIndex];
  const handleCheckSpelling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSpellWord) return;
    const right = isAnswerCorrect(
      spellInput,
      activeSpellWord.term,
      activeSpellWord.acceptedAnswers
    );
    if (right) {
      if (spellResult !== 'correct') {
        setSpellCorrectCount((c) => c + 1);
      }
      setSpellResult('correct');
    } else {
      setSpellResult('incorrect');
    }
  };

  const handleNextSpelling = () => {
    if (spellIndex + 1 < sessionWords.length) {
      setSpellIndex((i) => i + 1);
      setSpellInput('');
      setShowHint(false);
      setSpellResult('idle');
    } else {
      setSpellingDone(true);
      onCompletePracticeSession(
        'spelling',
        scope,
        sessionWords.map((w) => w.id)
      );
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14283F]">
            Interactive Practice
          </h1>
          <p className="text-sm text-[#526377]">
            Latihan interaktif untuk mengingat kosakata hotel melalui pencocokan, flashcard, dan
            penulisan kata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => resetAllActivityStates(sessionSeed + 5)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#14283F]/20 bg-[#FFFEFA] hover:bg-[#F7F4ED] text-sm font-medium text-[#14283F] min-h-[44px] self-start sm:self-auto cursor-pointer"
        >
          <Shuffle className="w-4 h-4" aria-hidden="true" />
          <span>New Word Set</span>
        </button>
      </div>

      {/* Mode Selector + Scope Selector */}
      <div className="hotel-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="tablist" aria-label="Practice modes">
          {[
            {
              id: 'matching' as PracticeMode,
              label: 'A. Matching',
              sub: 'Cocokkan Inggris & Indonesia',
              icon: Layers,
            },
            {
              id: 'flashcards' as PracticeMode,
              label: 'B. Flashcards',
              sub: 'Balik kartu & tandai review',
              icon: RotateCcw,
            },
            {
              id: 'spelling' as PracticeMode,
              label: 'C. Spelling & Scenarios',
              sub: 'Lengkapi kata & kalimat hotel',
              icon: Type,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleModeChange(tab.id)}
                className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-colors min-h-[56px] cursor-pointer ${
                  active
                    ? 'bg-[#14283F] border-[#14283F] text-[#FFFEFA]'
                    : 'bg-[#F7F4ED] border-[#14283F]/10 text-[#14283F] hover:bg-[#EDE7DA]'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 mt-0.5 ${active ? 'text-[#D7A84B]' : 'text-[#203C58]'}`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold">{tab.label}</p>
                  <p className={`text-xs ${active ? 'text-[#F7F4ED]/80' : 'text-[#526377]'}`}>
                    {tab.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#14283F]/10">
          <label htmlFor="practice-scope" className="text-xs font-semibold text-[#526377]">
            Practice topic (Pilih topik latihan):
          </label>
          <select
            id="practice-scope"
            value={scope}
            onChange={(e) => handleScopeChange(e.target.value as DepartmentId | 'all' | 'review')}
            className="px-3.5 py-2.5 rounded-xl border border-[#14283F]/20 bg-[#FFFEFA] text-sm font-medium text-[#14283F] min-h-[44px] sm:min-w-[280px]"
          >
            <option value="all">All Hotel Departments (Mixed)</option>
            <option value="review">
              Saved for Review ({progress.reviewWordIds.length} words)
            </option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.nameId})
              </option>
            ))}
          </select>
        </div>

        {scope === 'review' && progress.reviewWordIds.length === 0 && (
          <p className="text-xs text-[#875F17] bg-[#F7F4ED] p-3 rounded-xl">
            Your review list is currently empty, so we loaded starter hotel words for you to
            practise.
          </p>
        )}
      </div>

      {/* ========================================= */}
      {/* ACTIVITY A: MATCHING                      */}
      {/* ========================================= */}
      {mode === 'matching' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14283F]">
                Match English Terms with Indonesian Meanings
              </h2>
              <p className="text-sm text-[#526377]">
                Select one English word on the left, then select its matching Indonesian meaning on
                the right.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#14283F] tabular-nums">
              {matchedIds.length} / {sessionWords.length} matched
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#526377]">English Hospitality Terms</p>
              {sessionWords.map((word) => {
                const isMatched = matchedIds.includes(word.id);
                const isSelected = selectedLeftId === word.id;
                return (
                  <button
                    key={word.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => {
                      setSelectedLeftId(word.id);
                      setMatchFeedback(null);
                    }}
                    className={`w-full p-4 rounded-xl border text-left font-semibold text-sm min-h-[52px] flex items-center justify-between transition-colors cursor-pointer ${
                      isMatched
                        ? 'bg-[#DCFCE7] border-[#166534]/30 text-[#166534]'
                        : isSelected
                          ? 'bg-[#14283F] border-[#14283F] text-[#FFFEFA]'
                          : 'bg-[#FFFEFA] border-[#14283F]/15 text-[#14283F] hover:bg-[#F7F4ED]'
                    }`}
                  >
                    <span>{word.term}</span>
                    {isMatched && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#526377]">Arti Bahasa Indonesia</p>
              {shuffledRightColumn.map((item) => {
                const isMatched = matchedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleSelectMeaning(item.id)}
                    className={`w-full p-4 rounded-xl border text-left text-sm min-h-[52px] flex items-center justify-between transition-colors cursor-pointer ${
                      isMatched
                        ? 'bg-[#DCFCE7] border-[#166534]/30 text-[#166534]'
                        : selectedLeftId
                          ? 'bg-[#F7F4ED] border-[#D7A84B] text-[#14283F] hover:bg-[#EDE7DA]'
                          : 'bg-[#FFFEFA] border-[#14283F]/15 text-[#203044]'
                    }`}
                  >
                    <span>{item.meaningId}</span>
                    {isMatched && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          {matchFeedback && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border text-sm font-medium ${
                matchFeedback.ok
                  ? 'bg-[#DCFCE7] border-[#166534]/30 text-[#166534]'
                  : 'bg-[#FEF2F2] border-[#9A3412]/30 text-[#9A3412]'
              }`}
            >
              {matchFeedback.text}
            </div>
          )}

          {matchingFinished && (
            <div className="p-5 rounded-xl bg-[#F7F4ED] border border-[#14283F]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#14283F]">
                  Matching Complete! (+15 XP)
                </h3>
                <p className="text-sm text-[#526377]">
                  Great job pairing all {sessionWords.length} hotel terms accurately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => resetAllActivityStates(sessionSeed + 1)}
                className="px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] text-sm font-semibold min-h-[44px] cursor-pointer"
              >
                Play Another Set
              </button>
            </div>
          )}
        </section>
      )}

      {/* ========================================= */}
      {/* ACTIVITY B: FLASHCARD REVIEW              */}
      {/* ========================================= */}
      {mode === 'flashcards' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          {!flashcardsDone && activeFlashcard ? (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14283F]">
                    Flashcard Review
                  </h2>
                  <p className="text-sm text-[#526377]">
                    Recall the meaning first, then flip the card to check your answer.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#14283F] tabular-nums">
                  Card {cardIndex + 1} of {sessionWords.length}
                </span>
              </div>

              {/* Card Surface */}
              <div className="rounded-2xl border border-[#14283F]/15 bg-[#F7F4ED] p-6 sm:p-8 min-h-[260px] flex flex-col justify-between gap-6">
                {!isFlipped ? (
                  <div className="space-y-4 text-center my-auto">
                    <p className="text-xs text-[#526377]">
                      {activeFlashcard.partOfSpeech} · Level {activeFlashcard.difficulty}
                    </p>
                    <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#14283F]">
                      {activeFlashcard.term}
                    </h3>
                    <p className="font-mono text-sm text-[#526377]">{activeFlashcard.phonetic}</p>
                    <div className="pt-2 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const res = speakEnglishTerm(
                            activeFlashcard.term,
                            activeFlashcard.audioSource
                          );
                          if (!res.ok) setSpeechNote(res.message ?? 'Audio unavailable.');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFEFA] border border-[#14283F]/15 text-sm font-medium text-[#14283F] min-h-[44px] cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                        <span>Listen</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsFlipped(true)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold min-h-[44px] cursor-pointer"
                      >
                        <span>Flip Card (Lihat Arti)</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-[#875F17]">
                          {activeFlashcard.term} ({activeFlashcard.phonetic})
                        </p>
                        <h3 className="font-display text-2xl font-bold text-[#14283F] mt-1">
                          {activeFlashcard.meaningId}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsFlipped(false)}
                        className="text-xs font-semibold text-[#203C58] hover:underline min-h-[36px] cursor-pointer"
                      >
                        Flip Back
                      </button>
                    </div>

                    <p className="text-sm text-[#203044]">{activeFlashcard.simpleDefinition}</p>

                    <div className="p-3.5 rounded-xl bg-[#FFFEFA] border border-[#14283F]/10 space-y-1">
                      <p className="text-sm font-medium text-[#14283F]">
                        “{activeFlashcard.exampleSentence}”
                      </p>
                      <p className="text-xs text-[#526377]">
                        {activeFlashcard.exampleTranslationId}
                      </p>
                    </div>

                    <p className="text-xs text-[#526377]">
                      Context: {activeFlashcard.workplaceContext}
                    </p>
                  </div>
                )}
              </div>

              {speechNote && <p className="text-xs text-[#875F17]">{speechNote}</p>}

              {/* Mark Decision Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => handleFlashcardDecision('review')}
                  className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-[#F7F4ED] border border-[#14283F]/20 text-[#14283F] hover:bg-[#EDE7DA] text-sm font-semibold cursor-pointer"
                >
                  Review Again (Simpan untuk Diulang)
                </button>
                <button
                  type="button"
                  onClick={() => handleFlashcardDecision('known')}
                  className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold cursor-pointer"
                >
                  I Know This (Saya Sudah Paham)
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#14283F]">
                Flashcard Review Complete! (+15 XP)
              </h2>
              <p className="text-sm text-[#526377]">
                You marked {flashcardSummary.known} words as known and{' '}
                {flashcardSummary.review} words for further review.
              </p>
              <button
                type="button"
                onClick={() => resetAllActivityStates(sessionSeed + 1)}
                className="px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] text-sm font-semibold min-h-[44px] cursor-pointer"
              >
                Practice Another Set
              </button>
            </div>
          )}
        </section>
      )}

      {/* ========================================= */}
      {/* ACTIVITY C: SPELLING & MINI-SCENARIOS     */}
      {/* ========================================= */}
      {mode === 'spelling' && (
        <section className="hotel-card rounded-2xl p-6 sm:p-8 space-y-6">
          {!spellingDone && activeSpellWord ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14283F]">
                    Spelling & Workplace Completion
                  </h2>
                  <p className="text-sm text-[#526377]">
                    Type the missing English hotel word. Capital letters and extra spaces are not
                    penalized.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#14283F] tabular-nums">
                  {spellIndex + 1} / {sessionWords.length}
                </span>
              </div>

              <div className="p-5 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10 space-y-3">
                <p className="text-xs font-semibold text-[#875F17]">
                  Hotel Scenario · {activeSpellWord.meaningId}
                </p>
                <p className="text-base sm:text-lg font-medium text-[#14283F] leading-relaxed">
                  {buildBlankedSentence(activeSpellWord)}
                </p>
                <p className="text-xs text-[#526377]">
                  Workplace clue: {activeSpellWord.workplaceContext}
                </p>
              </div>

              <form onSubmit={handleCheckSpelling} className="space-y-4">
                <div>
                  <label
                    htmlFor="spelling-input"
                    className="block text-xs font-semibold text-[#526377] mb-1.5"
                  >
                    Missing English word or phrase
                  </label>
                  <input
                    id="spelling-input"
                    type="text"
                    value={spellInput}
                    onChange={(e) => {
                      setSpellInput(e.target.value);
                      if (spellResult === 'incorrect') setSpellResult('idle');
                    }}
                    disabled={spellResult === 'correct'}
                    placeholder="Type the English term..."
                    className="w-full px-4 py-3 rounded-xl border border-[#14283F]/20 bg-[#FFFEFA] text-[#14283F] text-base focus:outline-none focus:border-[#14283F]"
                  />
                </div>

                {showHint && (
                  <p className="text-xs text-[#203C58] bg-[#F7F4ED] p-3 rounded-xl">
                    Hint: Starts with “<span className="font-bold">{activeSpellWord.term.slice(0, 2)}</span>”,{' '}
                    {activeSpellWord.term.length} characters ({activeSpellWord.partOfSpeech}).
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  {spellResult !== 'correct' && (
                    <button
                      type="submit"
                      disabled={!spellInput.trim()}
                      className="px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] disabled:opacity-40 text-sm font-semibold min-h-[44px] cursor-pointer disabled:cursor-not-allowed"
                    >
                      Check Spelling
                    </button>
                  )}

                  {spellResult !== 'correct' && (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#14283F]/20 text-sm font-medium text-[#203044] hover:bg-[#F7F4ED] min-h-[44px] cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Show Hint</span>
                    </button>
                  )}
                </div>

                {spellResult === 'incorrect' && (
                  <div
                    role="status"
                    className="p-4 rounded-xl bg-[#FEF2F2] border border-[#9A3412]/30 text-sm text-[#9A3412] flex flex-wrap items-center justify-between gap-3"
                  >
                    <span>
                      Not quite right — check the Indonesian meaning “{activeSpellWord.meaningId}”
                      and try again, or skip to continue.
                    </span>
                    <button
                      type="button"
                      onClick={handleNextSpelling}
                      className="px-3.5 py-2 rounded-lg bg-[#FFFEFA] border border-[#9A3412]/30 text-xs font-semibold text-[#9A3412] cursor-pointer"
                    >
                      Skip Word
                    </button>
                  </div>
                )}

                {spellResult === 'correct' && (
                  <div
                    role="status"
                    className="p-4 rounded-xl bg-[#DCFCE7] border border-[#166534]/30 space-y-2"
                  >
                    <p className="text-sm font-bold text-[#166534]">
                      Correct! “{activeSpellWord.term}” — {activeSpellWord.meaningId}
                    </p>
                    <p className="text-xs text-[#203044]">{activeSpellWord.exampleTranslationId}</p>
                    <button
                      type="button"
                      onClick={handleNextSpelling}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14283F] text-[#FFFEFA] text-xs font-semibold min-h-[40px] cursor-pointer"
                    >
                      <span>
                        {spellIndex + 1 < sessionWords.length ? 'Next Sentence' : 'Finish Activity'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </form>
            </>
          ) : (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#14283F]">
                Spelling Practice Complete! (+15 XP)
              </h2>
              <p className="text-sm text-[#526377]">
                You completed {spellCorrectCount} of {sessionWords.length} hotel terms correctly.
              </p>
              <button
                type="button"
                onClick={() => resetAllActivityStates(sessionSeed + 1)}
                className="px-5 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] text-sm font-semibold min-h-[44px] cursor-pointer"
              >
                Practice Another Set
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
