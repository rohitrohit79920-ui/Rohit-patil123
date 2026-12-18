import React, { useEffect, useState } from 'react';
import { ArrowRight, Bookmark, Check, Clock, Loader2, LogIn, Trash2 } from 'lucide-react';
import type {
  DrugSummary,
  FavoriteRecord,
  SearchHistoryRecord,
} from '../../types/pharmacology';

interface LibraryViewProps {
  isSignedIn: boolean;
  userEmail: string | null;
  onSignIn: () => void;
  favorites: FavoriteRecord[];
  history: SearchHistoryRecord[];
  guestHistory: string[];
  atlasDrugs: DrugSummary[];
  loading: boolean;
  onOpenDrugSlug: (slug: string) => void;
  onSearch: (query: string) => void;
  onSaveNote: (drugSlug: string, note: string) => Promise<void>;
  onRemoveFavorite: (drugSlug: string) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  isSignedIn,
  userEmail,
  onSignIn,
  favorites,
  history,
  guestHistory,
  atlasDrugs,
  loading,
  onOpenDrugSlug,
  onSearch,
  onSaveNote,
  onRemoveFavorite,
  onClearHistory,
}) => {
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingSlug, setSavingSlug] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const f of favorites) next[f.drugSlug] = f.personalNote ?? '';
    setNoteDrafts(next);
  }, [favorites]);

  const handleSave = async (slug: string) => {
    setSavingSlug(slug);
    setSavedSlug(null);
    try {
      await onSaveNote(slug, noteDrafts[slug] ?? '');
      setSavedSlug(slug);
      window.setTimeout(() => setSavedSlug((cur) => (cur === slug ? null : cur)), 2000);
    } finally {
      setSavingSlug(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
          Personal Pharmacology Library
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Saved drugs, study notes &amp; history
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          {isSignedIn
            ? `Synced to ${userEmail || 'your account'}. Bookmark high-yield drugs and keep personal exam notes across sessions.`
            : 'Sign in with Google to save favorite drugs, personal study notes, search history, and AI tutor conversations.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Saved Favorites */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Bookmarked Drugs
            </h2>
            {isSignedIn && (
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {favorites.length} saved
              </span>
            )}
          </div>

          {!isSignedIn ? (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] p-8 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Keep your study deck synced
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                You can freely search, animate any drug, compare medications, and practice with the AI tutor without an account. Sign in whenever you want to bookmark drugs with custom exam notes and preserve your study history.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google
              </button>
            </div>
          ) : loading ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading your library…
            </div>
          ) : favorites.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No bookmarked drugs yet
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Open any drug in the Studio and click <span className="font-medium text-slate-700 dark:text-slate-200">Save</span> to add it here with personal notes.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {favorites.map((fav) => {
                const draft = noteDrafts[fav.drugSlug] ?? '';
                const dirty = draft !== (fav.personalNote ?? '');
                const isSaving = savingSlug === fav.drugSlug;
                const justSaved = savedSlug === fav.drugSlug;
                return (
                  <div
                    key={fav.drugSlug}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenDrugSlug(fav.drugSlug)}
                          className="text-lg font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-cyan-400 transition-colors"
                        >
                          {fav.genericName}
                        </button>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {fav.drugClass} · {fav.primaryTarget} · {fav.targetOrgan}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenDrugSlug(fav.drugSlug)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white"
                        >
                          Open studio
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onRemoveFavorite(fav.drugSlug)}
                          aria-label={`Remove ${fav.genericName} from saved drugs`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                        Personal exam notes
                      </label>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={draft}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [fav.drugSlug]: e.target.value }))
                        }
                        placeholder="Add mnemonics, viva tips, or dose reminders from your lectures…"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0b1220] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-cyan-500"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          {draft.length} / 1000
                        </span>
                        <div className="flex items-center gap-2">
                          {justSaved && (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                              <Check className="w-3.5 h-3.5" />
                              Saved
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={!dirty || isSaving}
                            onClick={() => void handleSave(fav.drugSlug)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                          >
                            {isSaving && <Loader2 className="w-3 h-3 animate-spin" />}
                            Save note
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recently Searched */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Recent Searches
            </h2>
            {((isSignedIn && history.length > 0) || (!isSignedIn && guestHistory.length > 0)) && (
              <button
                type="button"
                onClick={() => void onClearHistory()}
                className="text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {isSignedIn ? (
              history.length === 0 ? (
                <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                  Your recent searches will appear here.
                </p>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      item.drugSlug ? onOpenDrugSlug(item.drugSlug) : onSearch(item.query)
                    }
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.genericName || item.query}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.drugClass || `Searched “${item.query}”`}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </button>
                ))
              )
            ) : guestHistory.length === 0 ? (
              <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
                Drugs you look up in this browser session appear here.
              </p>
            ) : (
              guestHistory.map((q, i) => (
                <button
                  key={`${q}-${i}`}
                  type="button"
                  onClick={() => onSearch(q)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
                >
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {q}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                </button>
              ))
            )}
          </div>
        </aside>
      </div>

      {/* Full Cached Atlas */}
      <section className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            All Cached Atlas Modules
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {atlasDrugs.length} drugs ready
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 border-t border-b border-slate-200 dark:border-slate-800">
          {atlasDrugs.map((d) => (
            <button
              key={d.slug}
              type="button"
              onClick={() => onOpenDrugSlug(d.slug)}
              className="py-3 text-left flex items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800/70 hover:text-blue-700 dark:hover:text-cyan-400 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {d.genericName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {d.category} · {d.drugClass}
                </p>
              </div>
              <span className="text-xs text-blue-700 dark:text-cyan-400 shrink-0">Open →</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
