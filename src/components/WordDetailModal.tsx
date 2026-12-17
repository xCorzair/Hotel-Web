import { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Info, Volume2, X } from 'lucide-react';
import { DepartmentCategory, VocabularyItem } from '../types/hoteltalk';
import { speakEnglishTerm, stopSpeaking } from '../utils/speech';

interface WordDetailModalProps {
  word: VocabularyItem | null;
  department?: DepartmentCategory;
  isLearned: boolean;
  isSavedForReview: boolean;
  onToggleLearned: (wordId: string) => void;
  onToggleReview: (wordId: string) => void;
  onClose: () => void;
}

export function WordDetailModal({
  word,
  department,
  isLearned,
  isSavedForReview,
  onToggleLearned,
  onToggleReview,
  onClose,
}: WordDetailModalProps) {
  const [speaking, setSpeaking] = useState(false);
  const [speechNote, setSpeechNote] = useState<string | null>(null);

  useEffect(() => {
    setSpeaking(false);
    setSpeechNote(null);
    return () => {
      stopSpeaking();
    };
  }, [word?.id]);

  useEffect(() => {
    if (!word) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [word, onClose]);

  if (!word) return null;

  const handlePronounce = () => {
    setSpeaking(true);
    setSpeechNote(null);
    const res = speakEnglishTerm(word.term, word.audioSource, () => {
      setSpeaking(false);
    });
    if (!res.ok) {
      setSpeaking(false);
      setSpeechNote(res.message ?? 'Audio is unavailable in this browser.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14283F]/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[#FFFEFA] rounded-t-3xl sm:rounded-2xl border border-[#14283F]/15 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-7 space-y-5">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#526377]">
                <span>{department ? department.name : word.categoryId}</span>
                <span aria-hidden="true">·</span>
                <span>{word.partOfSpeech}</span>
                <span aria-hidden="true">·</span>
                <span>Level {word.difficulty}</span>
              </div>
              <h2
                id="word-detail-title"
                className="font-display text-2xl sm:text-3xl font-bold text-[#14283F] tracking-tight"
              >
                {word.term}
              </h2>
              <p className="font-mono text-sm text-[#526377]">{word.phonetic}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close word details"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#526377] hover:text-[#14283F] hover:bg-[#F7F4ED] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Pronunciation Control */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePronounce}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-medium transition-colors min-h-[44px] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>{speaking ? 'Playing pronunciation...' : 'Listen to pronunciation'}</span>
            </button>
            <span className="text-xs text-[#526377]">
              Dengarkan pengucapan atau baca panduan fonetik
            </span>
          </div>

          {speechNote && (
            <p className="text-xs text-[#875F17] bg-[#F7F4ED] p-3 rounded-xl border border-[#D7A84B]/40">
              {speechNote}
            </p>
          )}

          {/* Meanings */}
          <div className="pt-4 border-t border-[#14283F]/10 space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#875F17] mb-1">
                Bahasa Indonesia Meaning
              </p>
              <p className="text-lg font-semibold text-[#14283F]">{word.meaningId}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#526377] mb-1">Simple English Definition</p>
              <p className="text-base text-[#203044] leading-relaxed">{word.simpleDefinition}</p>
            </div>
          </div>

          {/* Example Sentence */}
          <div className="p-4 rounded-xl bg-[#F7F4ED] border border-[#14283F]/10 space-y-2">
            <p className="text-xs font-semibold text-[#526377]">
              Workplace Example (Contoh Kalimat)
            </p>
            <p className="text-base font-medium text-[#14283F] leading-relaxed">
              “{word.exampleSentence}”
            </p>
            <p className="text-sm text-[#526377] leading-relaxed">{word.exampleTranslationId}</p>
          </div>

          {/* Hotel-work Context & Notes */}
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-[#526377] mb-1">
                Hotel-Work Context (Konteks Kerja)
              </p>
              <p className="text-sm text-[#203044] leading-relaxed">{word.workplaceContext}</p>
            </div>

            {word.variationNote && (
              <div className="flex items-start gap-2.5 text-xs text-[#203044] bg-[#F7F4ED] p-3 rounded-xl">
                <Info className="w-4 h-4 text-[#203C58] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{word.variationNote}</span>
              </div>
            )}

            {word.policyNote && (
              <div className="flex items-start gap-2.5 text-xs text-[#875F17] bg-[#D7A84B]/10 p-3 rounded-xl border border-[#D7A84B]/30">
                <Info className="w-4 h-4 text-[#875F17] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Policy reminder: {word.policyNote}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[#14283F]/10 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onToggleLearned(word.id)}
              className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isLearned
                  ? 'bg-[#14283F] text-[#FFFEFA]'
                  : 'bg-[#F7F4ED] text-[#14283F] border border-[#14283F]/20 hover:bg-[#EDE7DA]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{isLearned ? 'Learned (Sudah Dipelajari)' : 'Mark as Learned'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleReview(word.id)}
              className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isSavedForReview
                  ? 'bg-[#D7A84B] text-[#14283F]'
                  : 'bg-[#FFFEFA] text-[#203044] border border-[#14283F]/20 hover:bg-[#F7F4ED]'
              }`}
            >
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              <span>{isSavedForReview ? 'Saved for Review' : 'Save for Review'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
