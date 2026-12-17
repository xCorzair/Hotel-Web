import { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, Search, Volume2, X } from 'lucide-react';
import {
  DepartmentCategory,
  DepartmentId,
  UserProgressState,
  VocabularyItem,
} from '../types/hoteltalk';
import { speakEnglishTerm } from '../utils/speech';

interface VocabularyViewProps {
  departments: DepartmentCategory[];
  vocabulary: VocabularyItem[];
  progress: UserProgressState;
  initialDepartmentFilter?: DepartmentId | 'all';
  onSelectWord: (word: VocabularyItem) => void;
  onToggleLearned: (wordId: string) => void;
  onToggleReview: (wordId: string) => void;
  onStartLesson: (deptId: DepartmentId) => void;
}

type StatusFilter = 'all' | 'unlearned' | 'learned' | 'review';

export function VocabularyView({
  departments,
  vocabulary,
  progress,
  initialDepartmentFilter = 'all',
  onSelectWord,
  onToggleLearned,
  onToggleReview,
  onStartLesson,
}: VocabularyViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentId | 'all'>(
    initialDepartmentFilter
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const deptById = useMemo(
    () => new Map(departments.map((d) => [d.id, d])),
    [departments]
  );

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vocabulary.filter((item) => {
      if (selectedDepartment !== 'all' && item.categoryId !== selectedDepartment) {
        return false;
      }
      const isLearned = progress.learnedWordIds.includes(item.id);
      const isReview = progress.reviewWordIds.includes(item.id);
      if (statusFilter === 'learned' && !isLearned) return false;
      if (statusFilter === 'unlearned' && isLearned) return false;
      if (statusFilter === 'review' && !isReview) return false;

      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.meaningId.toLowerCase().includes(q) ||
        item.simpleDefinition.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [
    vocabulary,
    searchQuery,
    selectedDepartment,
    statusFilter,
    progress.learnedWordIds,
    progress.reviewWordIds,
  ]);

  const handleQuickSpeak = (e: React.MouseEvent, word: VocabularyItem) => {
    e.stopPropagation();
    setSpeechNotice(null);
    const res = speakEnglishTerm(word.term, word.audioSource);
    if (!res.ok) {
      setSpeechNotice(res.message ?? 'Audio pronunciation is unavailable in this browser.');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14283F]">
            Hotel Vocabulary Library
          </h1>
          <p className="text-sm text-[#526377]">
            Browse all {vocabulary.length} words across 8 hotel departments. Click any word card to
            open its full lesson card.
          </p>
        </div>

        {selectedDepartment !== 'all' && (
          <button
            type="button"
            onClick={() => onStartLesson(selectedDepartment)}
            className="px-4 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] hover:bg-[#203C58] text-sm font-semibold whitespace-nowrap min-h-[44px] self-start sm:self-auto cursor-pointer"
          >
            Open {deptById.get(selectedDepartment)?.name} Lesson
          </button>
        )}
      </div>

      {/* Search + Status Filter Row */}
      <div className="hotel-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="vocab-search" className="sr-only">
              Search English or Indonesian hotel vocabulary
            </label>
            <Search
              className="w-4 h-4 text-[#526377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="vocab-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search English or Indonesian (e.g., passport, towel, tagihan)..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#14283F]/15 bg-[#F7F4ED] text-[#14283F] text-sm min-h-[44px] focus:bg-[#FFFEFA] focus:outline-none focus:border-[#14283F]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#526377] hover:text-[#14283F] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter by learning status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {[
              { id: 'all' as StatusFilter, label: 'All' },
              { id: 'unlearned' as StatusFilter, label: 'To Learn' },
              { id: 'learned' as StatusFilter, label: 'Learned' },
              { id: 'review' as StatusFilter, label: 'Saved for Review' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[44px] whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#14283F] text-[#FFFEFA]'
                    : 'bg-[#F7F4ED] text-[#526377] hover:text-[#14283F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Department Filter Tabs */}
        <div
          role="group"
          aria-label="Filter by hotel department"
          className="flex flex-wrap gap-2 pt-2 border-t border-[#14283F]/10"
        >
          <button
            type="button"
            onClick={() => setSelectedDepartment('all')}
            className={`px-3 py-2 rounded-xl text-xs font-medium min-h-[40px] whitespace-nowrap transition-colors cursor-pointer ${
              selectedDepartment === 'all'
                ? 'bg-[#203C58] text-[#FFFEFA] font-semibold'
                : 'bg-[#F7F4ED] text-[#203044] hover:bg-[#EDE7DA]'
            }`}
          >
            All Departments ({vocabulary.length})
          </button>
          {departments.map((dept) => (
            <button
              key={dept.id}
              type="button"
              onClick={() => setSelectedDepartment(dept.id)}
              className={`px-3 py-2 rounded-xl text-xs font-medium min-h-[40px] whitespace-nowrap transition-colors cursor-pointer ${
                selectedDepartment === dept.id
                  ? 'bg-[#203C58] text-[#FFFEFA] font-semibold'
                  : 'bg-[#F7F4ED] text-[#203044] hover:bg-[#EDE7DA]'
              }`}
            >
              {dept.name}
            </button>
          ))}
        </div>
      </div>

      {speechNotice && (
        <p className="text-xs text-[#875F17] bg-[#FFFEFA] border border-[#D7A84B]/40 p-3 rounded-xl">
          {speechNotice}
        </p>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#526377] tabular-nums">
        <span>
          Showing {filteredWords.length} {filteredWords.length === 1 ? 'word' : 'words'}
        </span>
      </div>

      {/* Empty State */}
      {filteredWords.length === 0 ? (
        <div className="hotel-card rounded-2xl p-8 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-[#14283F]">
            No matching words found
          </h2>
          <p className="text-sm text-[#526377] max-w-md mx-auto">
            Try clearing your search text or switching back to “All Departments” and “All” status.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedDepartment('all');
              setStatusFilter('all');
            }}
            className="px-4 py-2.5 rounded-xl bg-[#14283F] text-[#FFFEFA] text-sm font-semibold min-h-[44px] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWords.map((word) => {
            const dept = deptById.get(word.categoryId);
            const isLearned = progress.learnedWordIds.includes(word.id);
            const isReview = progress.reviewWordIds.includes(word.id);

            return (
              <div
                key={word.id}
                className="hotel-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#14283F]/30 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#526377]">
                    <span className="truncate">
                      {dept?.name ?? word.categoryId} · {word.difficulty}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleQuickSpeak(e, word)}
                      aria-label={`Listen to pronunciation of ${word.term}`}
                      className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-[#F7F4ED] flex items-center justify-center text-[#14283F] shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectWord(word)}
                    className="text-left w-full group cursor-pointer"
                  >
                    <h2 className="font-display text-xl font-bold text-[#14283F] group-hover:underline">
                      {word.term}
                    </h2>
                    <p className="font-mono text-xs text-[#526377] mt-0.5">{word.phonetic}</p>
                    <p className="text-sm font-semibold text-[#875F17] mt-2">{word.meaningId}</p>
                    <p className="text-xs text-[#526377] mt-1 line-clamp-2 leading-relaxed">
                      {word.simpleDefinition}
                    </p>
                  </button>
                </div>

                <div className="pt-3 border-t border-[#14283F]/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleLearned(word.id)}
                      aria-label={
                        isLearned
                          ? `Unmark ${word.term} as learned`
                          : `Mark ${word.term} as learned`
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 min-h-[36px] transition-colors cursor-pointer ${
                        isLearned
                          ? 'bg-[#14283F] text-[#FFFEFA]'
                          : 'bg-[#F7F4ED] text-[#203044] hover:bg-[#EDE7DA]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isLearned ? 'Learned' : 'Mark learned'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleReview(word.id)}
                      aria-label={
                        isReview
                          ? `Remove ${word.term} from review list`
                          : `Save ${word.term} for review`
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 min-h-[36px] transition-colors cursor-pointer ${
                        isReview
                          ? 'bg-[#D7A84B] text-[#14283F]'
                          : 'bg-[#F7F4ED] text-[#526377] hover:text-[#14283F]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isReview ? 'Saved' : 'Review'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectWord(word)}
                    className="text-xs font-semibold text-[#14283F] hover:underline min-h-[36px] px-1 cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
