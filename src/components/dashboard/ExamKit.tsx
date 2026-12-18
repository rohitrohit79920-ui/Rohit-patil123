import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import type { DrugProfilePayload, ExamAnswerItem } from '../../types/pharmacology';

interface ExamKitProps {
  examKit: DrugProfilePayload['examKit'];
  drugName: string;
}

type ExamSection = 'notes' | 'answers' | 'flashcards' | 'mcqs' | 'viva';
type MarkFilter = 'all' | '2' | '5' | '10';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export const ExamKit: React.FC<ExamKitProps> = ({ examKit, drugName }) => {
  const [section, setSection] = useState<ExamSection>('notes');
  const [markFilter, setMarkFilter] = useState<MarkFilter>('all');
  const [openAnswers, setOpenAnswers] = useState<Record<string, boolean>>({});
  const [openViva, setOpenViva] = useState<Record<number, boolean>>({});

  // Flashcard state
  const [cardOrder, setCardOrder] = useState<string[]>([]);
  const [mastered, setMastered] = useState<Record<string, boolean>>({});
  const [revisionOnly, setRevisionOnly] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // MCQ state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    setCardOrder((examKit.flashcards ?? []).map((c) => c.id));
    setMastered({});
    setRevisionOnly(false);
    setCardIdx(0);
    setFlipped(false);
    setSelectedAnswers({});
    setOpenAnswers({});
    setOpenViva({});
  }, [drugName, examKit.flashcards]);

  const orderedCards = useMemo(() => {
    const byId = new Map((examKit.flashcards ?? []).map((c) => [c.id, c]));
    const base = cardOrder.length
      ? cardOrder.map((id) => byId.get(id)).filter((c): c is NonNullable<typeof c> => Boolean(c))
      : examKit.flashcards ?? [];
    return revisionOnly ? base.filter((c) => !mastered[c.id]) : base;
  }, [examKit.flashcards, cardOrder, revisionOnly, mastered]);

  const safeCardIdx = orderedCards.length > 0 ? Math.min(cardIdx, orderedCards.length - 1) : 0;
  const currentCard = orderedCards[safeCardIdx];
  const totalCards = (examKit.flashcards ?? []).length;
  const masteredCount = Object.values(mastered).filter(Boolean).length;

  const allAnswerGroups = useMemo<Array<{ id: string; mark: '2' | '5' | '10'; item: ExamAnswerItem }>>(() => {
    const out: Array<{ id: string; mark: '2' | '5' | '10'; item: ExamAnswerItem }> = [];
    (examKit.twoMark ?? []).forEach((item, i) => out.push({ id: `2-${i}`, mark: '2', item }));
    (examKit.fiveMark ?? []).forEach((item, i) => out.push({ id: `5-${i}`, mark: '5', item }));
    (examKit.tenMark ?? []).forEach((item, i) => out.push({ id: `10-${i}`, mark: '10', item }));
    return markFilter === 'all' ? out : out.filter((g) => g.mark === markFilter);
  }, [examKit.twoMark, examKit.fiveMark, examKit.tenMark, markFilter]);

  const mcqs = examKit.mcqs ?? [];
  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = mcqs.filter((m) => selectedAnswers[m.id] === m.correctIndex).length;

  const shuffleCards = () => {
    const ids = (examKit.flashcards ?? []).map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setCardOrder(ids);
    setCardIdx(0);
    setFlipped(false);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 w-fit max-w-full overflow-x-auto">
        {(
          [
            { id: 'notes', label: 'High-Yield & Mnemonics' },
            { id: 'answers', label: '2 / 5 / 10-Mark Answers' },
            { id: 'flashcards', label: `Flashcards (${totalCards})` },
            { id: 'mcqs', label: `Practice MCQs (${mcqs.length})` },
            { id: 'viva', label: `Viva Q&A (${(examKit.viva ?? []).length})` },
          ] as const
        ).map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500 ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* High-Yield Notes & Mnemonics */}
      {section === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              High-Yield Exam Points
            </h3>
            <ol className="divide-y divide-slate-200 dark:divide-slate-800">
              {(examKit.highYieldPoints ?? []).map((pt, i) => (
                <li key={i} className="py-3 flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="font-mono text-xs tabular-nums text-cyan-700 dark:text-cyan-400 mt-0.5 shrink-0 w-5">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Memory Aids &amp; Mnemonics
            </h3>
            <div className="space-y-4">
              {(examKit.mnemonics ?? []).map((m, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0b1220]"
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {m.title}
                  </p>
                  <p className="mt-1 font-mono text-base font-semibold tracking-wide text-blue-700 dark:text-cyan-400">
                    {m.acronym}
                  </p>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {m.breakdown}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2 / 5 / 10-Mark Structured Answers */}
      {section === 'answers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {(['all', '2', '5', '10'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMarkFilter(m)}
                  className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    markFilter === m
                      ? 'border-blue-600 dark:border-cyan-500 text-blue-700 dark:text-cyan-300 bg-blue-50/70 dark:bg-cyan-950/30'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {m === 'all' ? 'All marks' : `${m}-Mark`}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  const next: Record<string, boolean> = {};
                  allAnswerGroups.forEach((g) => {
                    next[g.id] = true;
                  });
                  setOpenAnswers(next);
                }}
                className="text-blue-700 dark:text-cyan-400 hover:underline"
              >
                Expand all
              </button>
              <button
                type="button"
                onClick={() => setOpenAnswers({})}
                className="text-slate-500 dark:text-slate-400 hover:underline"
              >
                Collapse all
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
            {allAnswerGroups.map(({ id, mark, item }) => {
              const isOpen = Boolean(openAnswers[id]);
              return (
                <div key={id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenAnswers((prev) => ({ ...prev, [id]: !prev[id] }))}
                    className="w-full py-4 text-left flex items-start justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-900/40 px-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-medium text-cyan-700 dark:text-cyan-400">
                        {mark} Marks
                      </span>
                      <p className="mt-1 text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100">
                        {item.question}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 shrink-0 mt-1 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0 mt-1 text-slate-400" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-2 pb-5 space-y-3">
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {item.answer}
                      </p>
                      {item.keyPoints && item.keyPoints.length > 0 && (
                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                            Examiner scoring keywords
                          </p>
                          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                            {item.keyPoints.map((kp, i) => (
                              <li key={i}>• {kp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Flashcards & Revision Mode */}
      {section === 'flashcards' && (
        <div className="max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              {masteredCount} / {totalCards} mastered
              {revisionOnly ? ` · ${orderedCards.length} left in revision` : ''}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={revisionOnly}
                onClick={() => {
                  setRevisionOnly((v) => !v);
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  revisionOnly
                    ? 'border-blue-600 dark:border-cyan-500 bg-blue-50/70 dark:bg-cyan-950/30 text-blue-700 dark:text-cyan-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                Revision Mode {revisionOnly ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={shuffleCards}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Shuffle
              </button>
            </div>
          </div>

          {currentCard ? (
            <>
              <button
                type="button"
                onClick={() => setFlipped((v) => !v)}
                className="w-full min-h-[240px] p-6 sm:p-8 text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#0b1220] hover:border-blue-500/60 dark:hover:border-cyan-500/60 transition-colors flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-cyan-500"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {currentCard.topic} · {flipped ? 'Answer' : 'Prompt'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {safeCardIdx + 1} / {orderedCards.length}
                  </span>
                </div>
                <p
                  className={`my-6 leading-relaxed whitespace-pre-line ${
                    flipped
                      ? 'text-base text-slate-800 dark:text-slate-200'
                      : 'text-lg sm:text-xl font-medium text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {flipped ? currentCard.back : currentCard.front}
                </p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-blue-700 dark:text-cyan-400 font-medium">
                    Click card to flip to {flipped ? 'prompt' : 'answer'}
                  </span>
                  {mastered[currentCard.id] && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      ✓ Mastered
                    </span>
                  )}
                </div>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={orderedCards.length <= 1}
                    onClick={() => {
                      setCardIdx((prev) => (prev - 1 + orderedCards.length) % orderedCards.length);
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={orderedCards.length <= 1}
                    onClick={() => {
                      setCardIdx((prev) => (prev + 1) % orderedCards.length);
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const id = currentCard.id;
                    setMastered((prev) => ({ ...prev, [id]: !prev[id] }));
                    setFlipped(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    mastered[currentCard.id]
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/40'
                      : 'bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {mastered[currentCard.id] ? 'Mastered' : 'Mark mastered'}
                </button>
              </div>
            </>
          ) : (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0b1220] text-center space-y-3">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {totalCards === 0
                  ? 'No flashcards are available for this module.'
                  : 'All flashcards for this drug are marked mastered.'}
              </p>
              {totalCards > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMastered({});
                    setRevisionOnly(false);
                    setCardIdx(0);
                    setFlipped(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-blue-700 text-white hover:bg-blue-600"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset mastery &amp; review all
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Practice MCQs */}
      {section === 'mcqs' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Score: {correctCount} / {answeredCount} answered ({mcqs.length} total)
            </p>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setSelectedAnswers({})}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-cyan-400 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset quiz
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {mcqs.map((q, qIdx) => {
              const chosen = selectedAnswers[q.id];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;
              return (
                <div key={q.id} className="py-5 first:pt-0 space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono text-xs text-cyan-700 dark:text-cyan-400 mr-2">
                        Q{qIdx + 1}.
                      </span>
                      {q.question}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                      {q.difficulty}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const picked = chosen === oIdx;
                      const right = oIdx === q.correctIndex;
                      let cls =
                        'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-500/60 dark:hover:border-cyan-500/60 bg-white dark:bg-[#0b1220]';
                      if (isAnswered) {
                        if (right) {
                          cls =
                            'border-emerald-500/70 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200';
                        } else if (picked) {
                          cls =
                            'border-rose-500/70 bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200';
                        } else {
                          cls =
                            'border-slate-200/70 dark:border-slate-800/70 text-slate-500 dark:text-slate-500 opacity-75';
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-start gap-2.5 transition-colors ${cls}`}
                        >
                          <span className="font-mono text-xs font-semibold mt-0.5 shrink-0">
                            {OPTION_LETTERS[oIdx] ?? oIdx + 1}.
                          </span>
                          <span className="min-w-0 flex-1">{opt}</span>
                          {isAnswered && right && (
                            <Check className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                          )}
                          {isAnswered && picked && !right && (
                            <X className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      <span
                        className={`font-semibold mr-1.5 ${
                          isCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {isCorrect ? '✓ Correct.' : '× Incorrect.'}
                      </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Viva Q&A */}
      {section === 'viva' && (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
          {(examKit.viva ?? []).map((v, i) => {
            const isOpen = Boolean(openViva[i]);
            return (
              <div key={i}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenViva((prev) => ({ ...prev, [i]: !prev[i] }))}
                  className="w-full py-4 px-2 text-left flex items-start justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors"
                >
                  <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100">
                    <span className="font-mono text-xs text-cyan-700 dark:text-cyan-400 mr-2">
                      V{i + 1}.
                    </span>
                    {v.question}
                  </p>
                  <span className="text-xs font-medium text-blue-700 dark:text-cyan-400 shrink-0 whitespace-nowrap">
                    {isOpen ? 'Hide' : 'Reveal answer'}
                  </span>
                </button>
                {isOpen && (
                  <p className="px-2 pb-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {v.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
