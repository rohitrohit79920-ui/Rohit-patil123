import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Loader2, Search, Sparkles, X } from 'lucide-react';
import { QUICK_CATALOG } from '../data/catalog';
import type { DrugSummary } from '../types/pharmacology';

interface SearchBarProps {
  onSelectQuery: (query: string) => void;
  cachedSlugs?: Set<string>;
  size?: 'hero' | 'compact';
  initialValue?: string;
  placeholder?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

interface DropdownOption {
  id: string;
  query: string;
  title: string;
  subtitle: string;
  kind: 'Drug' | 'Class' | 'Target' | 'Disease' | 'Mechanism' | 'Suggestion' | 'Generate';
  isCached: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  onSelectQuery,
  cachedSlugs,
  size = 'hero',
  initialValue = '',
  placeholder = 'Search any drug, brand, class, receptor, disease, or mechanism…',
  disabled = false,
  autoFocus = false,
}) => {
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [remoteResults, setRemoteResults] = useState<DrugSummary[]>([]);
  const [remoteSuggestions, setRemoteSuggestions] = useState<string[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  // Close dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Debounced server autocomplete + AI spelling suggestions
  useEffect(() => {
    const q = value.trim();
    if (!open || q.length < 2) {
      setRemoteResults([]);
      setRemoteSuggestions([]);
      setLoadingRemote(false);
      return;
    }

    const lower = q.toLowerCase();
    const hasLocalMatch = QUICK_CATALOG.some(
      (entry) =>
        entry.term.toLowerCase().includes(lower) ||
        entry.subtitle.toLowerCase().includes(lower) ||
        entry.aliases?.some((a) => a.toLowerCase().includes(lower)),
    );

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingRemote(true);
      try {
        const wantSuggest = !hasLocalMatch && q.length >= 4 ? '&suggest=1' : '';
        const res = await fetch(
          `/api/drugs/search?q=${encodeURIComponent(q)}${wantSuggest}`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          results?: DrugSummary[];
          suggestions?: string[];
        };
        setRemoteResults(Array.isArray(data.results) ? data.results : []);
        setRemoteSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setRemoteResults([]);
          setRemoteSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRemote(false);
        }
      }
    }, hasLocalMatch ? 240 : 420);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  const options = useMemo<DropdownOption[]>(() => {
    const q = value.trim();
    const lower = q.toLowerCase();
    const seen = new Set<string>();
    const list: DropdownOption[] = [];

    // 1. Remote cached DB hits
    for (const d of remoteResults) {
      const key = d.genericName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const brands = d.brandNames?.length ? ` (${d.brandNames.slice(0, 2).join(', ')})` : '';
      list.push({
        id: `db-${d.slug}`,
        query: d.genericName,
        title: `${d.genericName}${brands}`,
        subtitle: `${d.drugClass} · ${d.primaryTarget}`,
        kind: 'Drug',
        isCached: true,
      });
    }

    // 2. Local quick catalog matches
    if (lower.length > 0) {
      const matched = QUICK_CATALOG.filter((entry) => {
        if (entry.term.toLowerCase().includes(lower)) return true;
        if (entry.subtitle.toLowerCase().includes(lower)) return true;
        if (entry.aliases?.some((a) => a.toLowerCase().includes(lower))) return true;
        return false;
      })
        .sort((a, b) => {
          const aStarts = a.term.toLowerCase().startsWith(lower) ? 0 : 1;
          const bStarts = b.term.toLowerCase().startsWith(lower) ? 0 : 1;
          return aStarts - bStarts;
        })
        .slice(0, 8);

      for (const entry of matched) {
        const key = entry.term.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const matchedAlias = entry.aliases?.find((a) => a.toLowerCase().includes(lower));
        list.push({
          id: `cat-${entry.kind}-${entry.term}`,
          query: entry.term,
          title: matchedAlias ? `${entry.term} (${matchedAlias})` : entry.term,
          subtitle: entry.subtitle,
          kind: entry.kind,
          isCached: Boolean(entry.slug && cachedSlugs?.has(entry.slug)),
        });
      }
    } else {
      // Quick default browse options on focus
      for (const entry of QUICK_CATALOG.slice(0, 6)) {
        list.push({
          id: `def-${entry.term}`,
          query: entry.term,
          title: entry.term,
          subtitle: entry.subtitle,
          kind: entry.kind,
          isCached: Boolean(entry.slug && cachedSlugs?.has(entry.slug)),
        });
      }
    }

    // 3. AI spelling / synonym suggestions
    for (const s of remoteSuggestions) {
      const clean = s.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        id: `sug-${key}`,
        query: clean,
        title: clean,
        subtitle: 'Did you mean this pharmacology term?',
        kind: 'Suggestion',
        isCached: false,
      });
    }

    // 4. Always offer universal AI generation row when user typed something
    if (q.length >= 2) {
      list.push({
        id: 'generate-any',
        query: q,
        title: `Analyze & animate “${q}”`,
        subtitle: 'Resolve any drug, brand, class, receptor, disease, or mechanism with verified AI grounding',
        kind: 'Generate',
        isCached: false,
      });
    }

    return list;
  }, [value, remoteResults, remoteSuggestions, cachedSlugs]);

  useEffect(() => {
    setActiveIdx(-1);
  }, [value, options.length]);

  const submitQuery = (raw: string) => {
    const clean = raw.trim();
    if (!clean || disabled) return;
    setValue(clean);
    setOpen(false);
    inputRef.current?.blur();
    onSelectQuery(clean);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIdx((prev) => (prev + 1) % Math.max(1, options.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      setActiveIdx((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIdx(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && activeIdx >= 0 && options[activeIdx]) {
        submitQuery(options[activeIdx].query);
      } else {
        submitQuery(value);
      }
    }
  };

  const isHero = size === 'hero';

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuery(value);
        }}
        role="search"
        aria-label="Search pharmacology database"
        className={`flex items-center w-full border transition-colors bg-white dark:bg-[#0d1424] ${
          open
            ? 'border-blue-600 dark:border-cyan-500'
            : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
        } ${isHero ? 'rounded-xl p-1.5 pl-4' : 'rounded-lg p-1 pl-3'}`}
      >
        <Search
          className={`shrink-0 text-slate-400 dark:text-slate-500 ${
            isHero ? 'w-5 h-5 mr-3' : 'w-4 h-4 mr-2.5'
          }`}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={value}
          autoFocus={autoFocus}
          disabled={disabled}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="pharmamotion-search-listbox"
          className={`w-full min-w-0 bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none ${
            isHero ? 'text-base py-2.5' : 'text-sm py-1.5'
          }`}
        />
        {loadingRemote && (
          <Loader2
            className="w-4 h-4 shrink-0 mr-2 text-cyan-600 dark:text-cyan-400 animate-spin"
            aria-label="Searching"
          />
        )}
        {value.length > 0 && !disabled && (
          <button
            type="button"
            onClick={() => {
              setValue('');
              setRemoteResults([]);
              setRemoteSuggestions([]);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="p-1.5 mr-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          disabled={disabled || value.trim().length === 0}
          className={`inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap shrink-0 transition-colors bg-blue-700 hover:bg-blue-600 disabled:bg-slate-300 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 text-white disabled:text-slate-500 focus-visible:outline-2 focus-visible:outline-cyan-500 ${
            isHero ? 'px-5 py-2.5 rounded-lg text-sm' : 'px-3.5 py-1.5 rounded-md text-xs'
          }`}
        >
          <span>{isHero ? 'Explore MOA' : 'Search'}</span>
          <ArrowRight className={isHero ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
        </button>
      </form>

      {isHero && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Supports generic &amp; brand names · drug classes · receptors &amp; enzymes · diseases · mechanisms · typo correction
        </p>
      )}

      {open && options.length > 0 && (
        <div
          id="pharmamotion-search-listbox"
          role="listbox"
          className="absolute left-0 right-0 mt-2 z-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1424] shadow-xl shadow-slate-900/10 dark:shadow-black/40 overflow-hidden"
        >
          <div className="max-h-80 overflow-y-auto pm-scroll divide-y divide-slate-100 dark:divide-slate-800/80">
            {value.trim().length === 0 && (
              <div className="px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-[#0b1220]">
                Ready-to-play atlas modules
              </div>
            )}
            {options.map((opt, idx) => {
              const isActive = idx === activeIdx;
              const isGenerate = opt.kind === 'Generate';
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => submitQuery(opt.query)}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-4 transition-colors ${
                    isActive
                      ? 'bg-blue-50/80 dark:bg-slate-800/90'
                      : isGenerate
                        ? 'bg-slate-50/70 dark:bg-[#0b1220] hover:bg-blue-50/60 dark:hover:bg-slate-800/70'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="min-w-0 flex items-start gap-2.5">
                    {isGenerate && (
                      <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-cyan-600 dark:text-cyan-400" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {opt.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {opt.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2 text-xs whitespace-nowrap">
                    {!isGenerate && (
                      <span className="text-slate-500 dark:text-slate-400">{opt.kind}</span>
                    )}
                    {opt.isCached ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3 h-3" />
                        Instant
                      </span>
                    ) : isGenerate ? (
                      <span className="font-medium text-blue-700 dark:text-cyan-400">
                        Generate →
                      </span>
                    ) : (
                      <span className="text-cyan-700 dark:text-cyan-400">AI</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
