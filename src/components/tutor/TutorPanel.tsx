import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  Loader2,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DrugRecord,
  DrugSummary,
  ExplanationLevel,
  TutorMessage,
} from '../../types/pharmacology';
import { authFetch, optionalAuthFetch } from '../../lib/firebase';
import { sanitizeExternalUrl } from '../../lib/url';

interface TutorPanelProps {
  atlasDrugs: DrugSummary[];
  activeDrug: DrugRecord | null;
  selectedDrugSlug: string;
  onSelectDrugSlug: (slug: string) => void;
  level: ExplanationLevel;
  onLevelChange: (level: ExplanationLevel) => void;
  isSignedIn: boolean;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  compact?: boolean;
  onClose?: () => void;
}

const LEVELS: Array<{ id: ExplanationLevel; label: string }> = [
  { id: 'simple', label: 'Simple' },
  { id: 'bpharm', label: 'B.Pharm' },
  { id: 'advanced', label: 'Advanced' },
];

function buildQuickPrompts(drugName: string | null): Array<{ label: string; prompt: string }> {
  const subject = drugName || 'Furosemide';
  return [
    { label: 'Why this effect?', prompt: `Why does ${subject} produce its main therapeutic effect? Trace the molecular steps.` },
    { label: 'Why this ADR?', prompt: `Explain why the most important adverse drug reaction of ${subject} occurs physiologically.` },
    { label: 'Beginner view', prompt: `Explain ${subject}'s mechanism of action like I am a complete beginner.` },
    { label: '10-mark answer', prompt: `Write a structured 10-mark university exam answer on the pharmacology and MOA of ${subject}.` },
    { label: 'Flowchart', prompt: `Summarize the mechanism of action of ${subject} as a concise step-by-step text flowchart.` },
    { label: 'Compare drugs', prompt: `Compare ${subject} with its closest classic comparator drug across target, kinetics, and side effects.` },
    { label: 'Receptor binding', prompt: `Explain the exact receptor or target interaction and binding nature of ${subject}.` },
    { label: 'If blocked?', prompt: `What happens physiologically when ${subject}'s target receptor or enzyme is inhibited or blocked?` },
    { label: 'Simple analogy', prompt: `Give me an accurate, memorable everyday analogy for how ${subject} works.` },
    { label: 'MCQs & viva', prompt: `Generate 3 exam-style MCQs (with answers and rationales) and 2 viva questions on ${subject}.` },
  ];
}

export const TutorPanel: React.FC<TutorPanelProps> = ({
  atlasDrugs,
  activeDrug,
  selectedDrugSlug,
  onSelectDrugSlug,
  level,
  onLevelChange,
  isSignedIn,
  pendingPrompt,
  onConsumePendingPrompt,
  compact = false,
  onClose,
}) => {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [guestCache, setGuestCache] = useState<Record<string, TutorMessage[]>>({});
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPrompts, setShowPrompts] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<TutorMessage[]>([]);
  messagesRef.current = messages;

  const selectableDrugs = useMemo(() => {
    const map = new Map<string, { slug: string; genericName: string; drugClass: string }>();
    if (activeDrug) {
      map.set(activeDrug.slug, {
        slug: activeDrug.slug,
        genericName: activeDrug.genericName,
        drugClass: activeDrug.drugClass,
      });
    }
    for (const d of atlasDrugs) {
      if (!map.has(d.slug)) {
        map.set(d.slug, { slug: d.slug, genericName: d.genericName, drugClass: d.drugClass });
      }
    }
    return Array.from(map.values());
  }, [atlasDrugs, activeDrug]);

  const selectedDrugName = useMemo(() => {
    if (selectedDrugSlug === 'general') return null;
    return selectableDrugs.find((d) => d.slug === selectedDrugSlug)?.genericName ?? activeDrug?.genericName ?? null;
  }, [selectedDrugSlug, selectableDrugs, activeDrug]);

  const quickPrompts = useMemo(() => buildQuickPrompts(selectedDrugName), [selectedDrugName]);

  // Load persisted history for signed-in users, or guest session history
  useEffect(() => {
    abortRef.current?.abort();
    setStreaming(false);
    setError(null);

    if (!isSignedIn) {
      setMessages(guestCache[selectedDrugSlug] ?? []);
      setLoadingHistory(false);
      return;
    }

    let cancelled = false;
    setLoadingHistory(true);
    authFetch(`/api/tutor/history?drugSlug=${encodeURIComponent(selectedDrugSlug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load previous tutor messages.');
        const data = (await res.json()) as { messages?: TutorMessage[] };
        if (!cancelled) {
          setMessages(Array.isArray(data.messages) ? data.messages : []);
        }
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDrugSlug, isSignedIn]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, streaming]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || streaming) return;

      setError(null);
      setInput('');
      setShowPrompts(false);

      const priorHistory = messagesRef.current.map((m) => ({ role: m.role, content: m.content }));
      const now = new Date().toISOString();
      const userMsg: TutorMessage = { id: `u-${Date.now()}`, role: 'user', content: text, timestamp: now };
      const assistantId = `a-${Date.now() + 1}`;
      const placeholderAssistant: TutorMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: now,
      };

      const nextList = [...messagesRef.current, userMsg, placeholderAssistant];
      setMessages(nextList);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;
      let accumulated = '';

      try {
        const res = await optionalAuthFetch('/api/tutor/chat', {
          method: 'POST',
          signal: controller.signal,
          body: JSON.stringify({
            drugSlug: selectedDrugSlug,
            message: text,
            level,
            history: isSignedIn ? [] : priorHistory.slice(-16),
          }),
        });

        if (!res.ok || !res.body) {
          let errMsg = 'Unable to reach the AI Pharmacology Tutor right now.';
          try {
            const payload = (await res.json()) as { error?: string };
            if (payload.error) errMsg = payload.error;
          } catch {
            // Keep generic message
          }
          throw new Error(errMsg);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const processBlock = (block: string) => {
          if (!block.trim()) return;
          let eventType = 'message';
          const dataLines: string[] = [];
          for (const line of block.split('\n')) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          const rawData = dataLines.join('\n');
          if (!rawData) return;
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(rawData) as Record<string, unknown>;
          } catch {
            return;
          }
          if (eventType === 'delta' && typeof parsed['text'] === 'string') {
            accumulated += parsed['text'];
            const snapshot = accumulated;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m)),
            );
          } else if (eventType === 'error' && typeof parsed['message'] === 'string') {
            throw new Error(parsed['message']);
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';
          for (const part of parts) {
            processBlock(part);
          }
        }
        if (buffer.trim()) {
          processBlock(buffer);
        }

        if (!accumulated.trim()) {
          setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        } else if (!isSignedIn) {
          setGuestCache((prev) => ({
            ...prev,
            [selectedDrugSlug]: [
              ...messagesRef.current.filter((m) => m.id !== assistantId),
              { ...placeholderAssistant, content: accumulated },
            ],
          }));
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId && !m.content.trim()
                ? { ...m, content: 'Response stopped.' }
                : m,
            ),
          );
        } else {
          const msg = err instanceof Error ? err.message : 'Something went wrong.';
          setError(msg);
          setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        }
      } finally {
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [streaming, selectedDrugSlug, level, isSignedIn],
  );

  // Trigger incoming prompt (e.g., from Explore strip or ADR "Ask tutor")
  useEffect(() => {
    if (!pendingPrompt || streaming || loadingHistory) return;
    const prompt = pendingPrompt;
    onConsumePendingPrompt?.();
    void sendMessage(prompt);
  }, [pendingPrompt, streaming, loadingHistory, onConsumePendingPrompt, sendMessage]);

  const handleClear = async () => {
    abortRef.current?.abort();
    setStreaming(false);
    setError(null);
    setMessages([]);
    if (!isSignedIn) {
      setGuestCache((prev) => ({ ...prev, [selectedDrugSlug]: [] }));
      return;
    }
    try {
      await authFetch(`/api/tutor/history?drugSlug=${encodeURIComponent(selectedDrugSlug)}`, {
        method: 'DELETE',
      });
    } catch {
      // UI already cleared locally
    }
  };

  return (
    <div
      className={`flex flex-col bg-white dark:bg-[#0d1424] ${
        compact
          ? 'h-full'
          : 'border border-slate-200 dark:border-slate-800 rounded-xl h-[calc(100vh-220px)] min-h-[540px] max-h-[820px]'
      }`}
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0b1220] space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              AI Pharmacology Tutor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {selectedDrugName ? `Focused on ${selectedDrugName}` : 'General pharmacology'} ·{' '}
              {isSignedIn ? 'History saved' : 'Guest session'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                title="Clear conversation"
                className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close tutor drawer"
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 min-w-0">
            <span className="shrink-0">Context:</span>
            <select
              value={selectedDrugSlug}
              onChange={(e) => onSelectDrugSlug(e.target.value)}
              className="max-w-[200px] truncate rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-cyan-500"
            >
              <option value="general">General pharmacology</option>
              {selectableDrugs.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.genericName}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/80 dark:bg-slate-900">
            {LEVELS.map((lv) => (
              <button
                key={lv.id}
                type="button"
                onClick={() => onLevelChange(lv.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap transition-colors ${
                  level === lv.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {lv.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto pm-scroll px-4 sm:px-5 py-5 space-y-5">
        {loadingHistory ? (
          <div className="flex items-center justify-center py-12 text-xs text-slate-500 dark:text-slate-400 gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading conversation…
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Ask any question about mechanisms of action, receptor pathways, adverse reactions, exam answers, or drug comparisons
              {selectedDrugName ? ` for ${selectedDrugName}` : ''}. Pick a starter prompt or type below.
            </p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => void sendMessage(qp.prompt)}
                  className="px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-blue-600/60 dark:hover:border-cyan-500/60 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] sm:max-w-[84%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-blue-700 dark:bg-blue-600 text-white'
                      : 'bg-slate-100/90 dark:bg-[#0b1220] border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  ) : m.content ? (
                    <div className="space-y-2.5 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_code]:font-mono [&_code]:text-xs [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-slate-200/80 dark:[&_code]:bg-slate-800 [&_pre]:overflow-x-auto [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:bg-slate-900 [&_pre]:text-slate-100 [&_pre]:text-xs [&_table]:w-full [&_table]:text-xs [&_table]:border-collapse [&_th]:text-left [&_th]:py-1.5 [&_th]:pr-3 [&_th]:border-b [&_th]:border-slate-300 dark:[&_th]:border-slate-700 [&_td]:py-1.5 [&_td]:pr-3 [&_td]:border-b [&_td]:border-slate-200/70 dark:[&_td]:border-slate-800">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a: ({ href, children }) => {
                            const safe = sanitizeExternalUrl(href);
                            if (!safe) return <span>{children}</span>;
                            return (
                              <a
                                href={safe}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-700 dark:text-cyan-400 underline underline-offset-2"
                              >
                                {children}
                              </a>
                            );
                          },
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Thinking…
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg border border-rose-300/70 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/20 text-xs text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0b1220] space-y-2 shrink-0">
        {messages.length > 0 && showPrompts && (
          <div className="flex flex-wrap gap-1.5 pb-1">
            {quickPrompts.map((qp) => (
              <button
                key={qp.label}
                type="button"
                disabled={streaming}
                onClick={() => void sendMessage(qp.prompt)}
                className="px-2.5 py-1 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-blue-600/60 dark:hover:border-cyan-500/60"
              >
                {qp.label}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder={
              selectedDrugName
                ? `Ask about ${selectedDrugName}…`
                : 'Ask any pharmacology question…'
            }
            className="flex-1 min-w-0 resize-none rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0d1424] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-cyan-500 max-h-28"
          />
          {streaming ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              aria-label="Stop response"
              className="p-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white shrink-0 transition-colors"
            >
              <Square className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={input.trim().length === 0}
              aria-label="Send question"
              className="p-2.5 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:bg-slate-300 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 text-white disabled:text-slate-500 shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </form>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Educational guidance only — not for personal dosing or treatment.</span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPrompts((v) => !v)}
              className="text-blue-700 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
            >
              {showPrompts ? 'Hide prompts' : 'Quick prompts'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
