import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeftRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  Dna,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, optionalAuthFetch, signInWithGoogle } from './lib/firebase';
import { MEDICAL_DISCLAIMER } from './lib/url';
import type {
  CollectionResolveResult,
  DrugRecord,
  DrugSummary,
  ExplanationLevel,
  FavoriteRecord,
  ResolveResponse,
  SearchHistoryRecord,
} from './types/pharmacology';
import { MoaStudio } from './components/moa/MoaStudio';
import { DrugDashboard } from './components/dashboard/DrugDashboard';
import { TutorPanel } from './components/tutor/TutorPanel';
import { SearchBar } from './components/SearchBar';
import { GeneratingState } from './components/GeneratingState';
import { ExploreView } from './components/views/ExploreView';
import { CollectionView } from './components/views/CollectionView';
import { CompareView } from './components/views/CompareView';
import { LibraryView } from './components/views/LibraryView';

type AppView = 'explore' | 'studio' | 'compare' | 'library' | 'tutor';

const THEME_STORAGE_KEY = 'pharmamotion_theme';
const GUEST_HISTORY_KEY = 'pharmamotion_guest_history';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'explore', label: 'Explore' },
  { id: 'studio', label: 'Studio' },
  { id: 'compare', label: 'Compare' },
  { id: 'library', label: 'Library' },
  { id: 'tutor', label: 'Tutor' },
];

export default function App() {
  const [view, setView] = useState<AppView>('explore');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return true;
  });

  // Auth
  const [user, setUser] = useState<User | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  // Atlas catalog
  const [featuredDrugs, setFeaturedDrugs] = useState<DrugSummary[]>([]);
  const [atlasDrugs, setAtlasDrugs] = useState<DrugSummary[]>([]);
  const [loadingAtlas, setLoadingAtlas] = useState(true);
  const [atlasError, setAtlasError] = useState<string | null>(null);

  // Active resolution state (Studio / Collection)
  const [activeDrug, setActiveDrug] = useState<DrugRecord | null>(null);
  const [correctedFrom, setCorrectedFrom] = useState<string | undefined>(undefined);
  const [collectionResult, setCollectionResult] = useState<CollectionResolveResult | null>(null);
  const [unknownResult, setUnknownResult] = useState<{
    query: string;
    message: string;
    suggestions: string[];
  } | null>(null);
  const [resolvingQuery, setResolvingQuery] = useState<string | null>(null);
  const [requestedSceneId, setRequestedSceneId] = useState<string | null>(null);
  const [level, setLevel] = useState<ExplanationLevel>('bpharm');

  // Compare
  const [compareSeedDrug, setCompareSeedDrug] = useState<string>('');

  // Library
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [cloudHistory, setCloudHistory] = useState<SearchHistoryRecord[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [guestHistory, setGuestHistory] = useState<string[]>(() => {
    try {
      const raw = window.sessionStorage.getItem(GUEST_HISTORY_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  // Tutor
  const [tutorDrawerOpen, setTutorDrawerOpen] = useState(false);
  const [tutorDrugSlug, setTutorDrugSlug] = useState<string>('general');
  const [pendingTutorPrompt, setPendingTutorPrompt] = useState<string | null>(null);

  // Global banner message
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Sync theme with <html> and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  // Close account menu on outside click & drawer on Escape
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
        setTutorDrawerOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Load atlas
  const loadAtlas = useCallback(async () => {
    setLoadingAtlas(true);
    setAtlasError(null);
    try {
      const res = await fetch('/api/drugs/atlas');
      const data = (await res.json()) as {
        featured?: DrugSummary[];
        recent?: DrugSummary[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Unable to load the pharmacology atlas.');
      setFeaturedDrugs(Array.isArray(data.featured) ? data.featured : []);
      setAtlasDrugs(Array.isArray(data.recent) ? data.recent : []);
    } catch (err) {
      setAtlasError(err instanceof Error ? err.message : 'Unable to load the pharmacology atlas.');
    } finally {
      setLoadingAtlas(false);
    }
  }, []);

  useEffect(() => {
    void loadAtlas();
  }, [loadAtlas]);

  // Load signed-in user library
  const loadLibrary = useCallback(async () => {
    setLoadingLibrary(true);
    try {
      const res = await authFetch('/api/library');
      if (!res.ok) return;
      const data = (await res.json()) as {
        favorites?: FavoriteRecord[];
        history?: SearchHistoryRecord[];
      };
      setFavorites(Array.isArray(data.favorites) ? data.favorites : []);
      setCloudHistory(Array.isArray(data.history) ? data.history : []);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingLibrary(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        void loadLibrary();
      } else {
        setFavorites([]);
        setCloudHistory([]);
      }
    });
    return () => unsub();
  }, [loadLibrary]);

  const cachedSlugs = useMemo(() => {
    const s = new Set<string>();
    for (const d of atlasDrugs) s.add(d.slug);
    for (const d of featuredDrugs) s.add(d.slug);
    return s;
  }, [atlasDrugs, featuredDrugs]);

  const favoriteSlugSet = useMemo(() => new Set(favorites.map((f) => f.drugSlug)), [favorites]);

  const pushGuestHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setGuestHistory((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        12,
      );
      try {
        window.sessionStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  // Resolve any query (drug, brand, typo, class, target, disease, mechanism)
  const resolveQuery = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim();
      if (!query) return;

      setBannerError(null);
      setMobileMenuOpen(false);
      setTutorDrawerOpen(false);
      setView('studio');
      setResolvingQuery(query);
      setCollectionResult(null);
      setUnknownResult(null);
      setCorrectedFrom(undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      try {
        const res = await optionalAuthFetch('/api/drugs/resolve', {
          method: 'POST',
          body: JSON.stringify({ query }),
        });
        const data = (await res.json()) as ResolveResponse & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Could not resolve that query right now.');
        }

        if (data.kind === 'drug') {
          setActiveDrug(data.drug);
          setCorrectedFrom(data.correctedFrom);
          setTutorDrugSlug(data.drug.slug);
          pushGuestHistory(data.drug.genericName);
          if (!data.cached) {
            void loadAtlas();
          }
          if (auth.currentUser) {
            void loadLibrary();
          }
        } else if (data.kind === 'collection') {
          setActiveDrug(null);
          setCollectionResult(data);
          pushGuestHistory(query);
          if (auth.currentUser) {
            void loadLibrary();
          }
        } else {
          setActiveDrug(null);
          setUnknownResult({
            query: data.query,
            message: data.message,
            suggestions: data.suggestions,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to process your search.';
        setBannerError(msg);
      } finally {
        setResolvingQuery(null);
      }
    },
    [loadAtlas, loadLibrary, pushGuestHistory],
  );

  // Fast-open a known cached drug slug
  const openDrugBySlug = useCallback(
    async (slug: string) => {
      setBannerError(null);
      setMobileMenuOpen(false);
      setTutorDrawerOpen(false);
      setView('studio');
      setCollectionResult(null);
      setUnknownResult(null);
      setCorrectedFrom(undefined);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (activeDrug?.slug === slug) return;

      setResolvingQuery(slug);
      try {
        const res = await fetch(`/api/drugs/${encodeURIComponent(slug)}`);
        if (!res.ok) {
          await resolveQuery(slug);
          return;
        }
        const data = (await res.json()) as { drug?: DrugRecord };
        if (data.drug) {
          setActiveDrug(data.drug);
          setTutorDrugSlug(data.drug.slug);
          pushGuestHistory(data.drug.genericName);
        } else {
          await resolveQuery(slug);
        }
      } catch {
        await resolveQuery(slug);
      } finally {
        setResolvingQuery(null);
      }
    },
    [activeDrug?.slug, pushGuestHistory, resolveQuery],
  );

  const handleNavigate = (next: AppView) => {
    setMobileMenuOpen(false);
    setBannerError(null);
    setView(next);
    if (next === 'tutor') {
      setTutorDrawerOpen(false);
      if (activeDrug) setTutorDrugSlug(activeDrug.slug);
    }
    if (next === 'studio' && !activeDrug && !collectionResult && !unknownResult && !resolvingQuery) {
      const defaultSlug = featuredDrugs[0]?.slug || atlasDrugs[0]?.slug || 'furosemide';
      void openDrugBySlug(defaultSlug);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignIn = async () => {
    setBannerError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setBannerError('Google sign-in could not be completed. Please try again.');
      }
    }
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    await logOut();
  };

  const handleToggleFavorite = async (drug: DrugRecord) => {
    if (!user) {
      await handleSignIn();
      return;
    }
    setBannerError(null);
    const isSaved = favoriteSlugSet.has(drug.slug);
    try {
      if (isSaved) {
        const res = await authFetch(`/api/library/favorites/${encodeURIComponent(drug.slug)}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error('Could not remove bookmark.');
        setFavorites((prev) => prev.filter((f) => f.drugSlug !== drug.slug));
      } else {
        const res = await authFetch('/api/library/favorites', {
          method: 'POST',
          body: JSON.stringify({ drugSlug: drug.slug, personalNote: '' }),
        });
        if (!res.ok) throw new Error('Could not save bookmark.');
        await loadLibrary();
      }
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to update bookmark.');
    }
  };

  const handleSaveFavoriteNote = async (drugSlug: string, personalNote: string) => {
    const res = await authFetch('/api/library/favorites', {
      method: 'POST',
      body: JSON.stringify({ drugSlug, personalNote }),
    });
    if (!res.ok) {
      setBannerError('Could not save your note. Please try again.');
      throw new Error('Save failed');
    }
    setFavorites((prev) =>
      prev.map((f) => (f.drugSlug === drugSlug ? { ...f, personalNote } : f)),
    );
  };

  const handleRemoveFavorite = async (drugSlug: string) => {
    const res = await authFetch(`/api/library/favorites/${encodeURIComponent(drugSlug)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      setBannerError('Could not remove saved drug.');
      return;
    }
    setFavorites((prev) => prev.filter((f) => f.drugSlug !== drugSlug));
  };

  const handleClearHistory = async () => {
    if (user) {
      try {
        await authFetch('/api/library/history', { method: 'DELETE' });
        setCloudHistory([]);
      } catch {
        setBannerError('Could not clear search history.');
      }
    } else {
      setGuestHistory([]);
      try {
        window.sessionStorage.removeItem(GUEST_HISTORY_KEY);
      } catch {
        // Ignore
      }
    }
  };

  const scrollToStudioStage = () => {
    window.setTimeout(() => {
      document.getElementById('moa-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleWatchAdr = (sceneOrAdrId: string) => {
    setRequestedSceneId(sceneOrAdrId);
    scrollToStudioStage();
  };

  const handleJumpToScene = (sceneNumber: number) => {
    if (!activeDrug) return;
    const match = activeDrug.storyboardData.scenes.find((s) => s.sceneNumber === sceneNumber);
    if (match) {
      setRequestedSceneId(match.id);
      scrollToStudioStage();
    }
  };

  const handleAskTutorFromExplore = (prompt: string) => {
    setTutorDrugSlug('general');
    setPendingTutorPrompt(prompt);
    setView('tutor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskTutorFromStudio = (prompt: string) => {
    if (activeDrug) setTutorDrugSlug(activeDrug.slug);
    setPendingTutorPrompt(prompt);
    setTutorDrawerOpen(true);
  };

  const breadcrumbText = useMemo(() => {
    if (view === 'explore') return 'Explore Atlas';
    if (view === 'compare') return 'Drug Comparison';
    if (view === 'library') return 'Personal Library';
    if (view === 'tutor') return 'AI Pharmacology Tutor';
    if (resolvingQuery) return `Studio / ${resolvingQuery}`;
    if (activeDrug) return `Studio / ${activeDrug.genericName} · ${activeDrug.drugClass}`;
    if (collectionResult) return `Studio / ${collectionResult.title}`;
    return 'MOA Studio';
  }, [view, resolvingQuery, activeDrug, collectionResult]);

  const userInitial = (user?.displayName || user?.email || 'U').charAt(0).toUpperCase();
  const isActiveSaved = Boolean(activeDrug && favoriteSlugSet.has(activeDrug.slug));

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#070c17] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#070c17]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('explore')}
            className="inline-flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-500 rounded"
          >
            <Dna className="w-5 h-5 text-blue-700 dark:text-cyan-400 shrink-0" aria-hidden="true" />
            <span>PharmaMotion AI</span>
          </button>

          {/* Zone 2: Primary Navigation */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500 rounded py-1 ${
                    active
                      ? 'text-blue-700 dark:text-cyan-400'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  aria-expanded={accountMenuOpen}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1424] text-sm font-medium text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 whitespace-nowrap shrink-0 transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-blue-700 dark:bg-cyan-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {userInitial}
                  </span>
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {user.displayName?.split(' ')[0] || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1424] shadow-xl shadow-slate-900/10 dark:shadow-black/40 overflow-hidden z-40">
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {user.displayName || 'Student'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </p>
                    </div>
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          handleNavigate('library');
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                      >
                        <Bookmark className="w-4 h-4 text-slate-400" />
                        Saved library
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="w-full px-4 py-2 text-left text-sm text-rose-700 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070c17] px-4 py-3 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`px-3 py-2 rounded-lg text-left text-sm font-medium ${
                    active
                      ? 'bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-cyan-400'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Slim Sub-Utility Strip (Breadcrumb + Theme Toggle) */}
      <div className="border-b border-slate-200/70 dark:border-slate-800/70 bg-slate-50/75 dark:bg-[#090f1d]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4 text-xs">
          <p className="text-slate-500 dark:text-slate-400 truncate">{breadcrumbText}</p>
          <button
            type="button"
            onClick={() => setIsDark((v) => !v)}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 transition-colors"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </div>
      </div>

      {/* Global Dismissible Error Banner */}
      {bannerError && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="flex items-start justify-between gap-3 px-4 py-3 rounded-lg border border-rose-300/70 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/25 text-sm text-rose-800 dark:text-rose-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss error"
              className="text-rose-600 dark:text-rose-300 hover:opacity-75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {view === 'explore' && (
          <ExploreView
            featured={featuredDrugs}
            recentAtlas={atlasDrugs}
            cachedSlugs={cachedSlugs}
            loadingAtlas={loadingAtlas}
            atlasError={atlasError}
            onRetryAtlas={() => void loadAtlas()}
            cloudHistory={cloudHistory}
            guestHistory={guestHistory}
            onSearch={(q) => void resolveQuery(q)}
            onOpenDrugSlug={(slug) => void openDrugBySlug(slug)}
            onOpenTutorWithPrompt={handleAskTutorFromExplore}
            onOpenStudio={() => handleNavigate('studio')}
          />
        )}

        {view === 'studio' && (
          <>
            {resolvingQuery ? (
              <GeneratingState query={resolvingQuery} />
            ) : activeDrug ? (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7">
                {/* Active Drug Header Bar */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                  <div className="min-w-0 space-y-1.5">
                    {correctedFrom && (
                      <p className="text-xs font-mono text-cyan-700 dark:text-cyan-400">
                        Matched from “{correctedFrom}”
                      </p>
                    )}
                    <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                      {activeDrug.genericName}
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {activeDrug.drugClass} · {activeDrug.primaryTarget} · {activeDrug.targetOrgan}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:max-w-2xl w-full lg:w-auto">
                    <div className="w-full sm:w-72">
                      <SearchBar
                        size="compact"
                        cachedSlugs={cachedSlugs}
                        placeholder="Switch drug, class, or target…"
                        onSelectQuery={(q) => void resolveQuery(q)}
                      />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(activeDrug)}
                        aria-pressed={isActiveSaved}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                          isActiveSaved
                            ? 'border-blue-600 dark:border-cyan-500 bg-blue-50/80 dark:bg-cyan-950/30 text-blue-700 dark:text-cyan-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1424] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isActiveSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                        <span>{isActiveSaved ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCompareSeedDrug(activeDrug.genericName);
                          handleNavigate('compare');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1424] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>Compare</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTutorDrugSlug(activeDrug.slug);
                          setTutorDrawerOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white whitespace-nowrap transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Ask Tutor</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Interactive MOA Stage */}
                <MoaStudio
                  drug={activeDrug}
                  level={level}
                  onLevelChange={setLevel}
                  isDark={isDark}
                  requestedSceneId={requestedSceneId}
                  onConsumeRequestedScene={() => setRequestedSceneId(null)}
                />

                {/* Comprehensive Drug Dashboard */}
                <DrugDashboard
                  drug={activeDrug}
                  level={level}
                  onWatchAdr={handleWatchAdr}
                  onJumpToScene={handleJumpToScene}
                  onAskTutor={handleAskTutorFromStudio}
                />
              </div>
            ) : collectionResult || unknownResult ? (
              <CollectionView
                collection={collectionResult}
                unknown={unknownResult}
                cachedSlugs={cachedSlugs}
                onSearch={(q) => void resolveQuery(q)}
                onOpenDrug={(name) => void resolveQuery(name)}
                onBackHome={() => handleNavigate('explore')}
              />
            ) : (
              <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
                <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  Choose a drug to launch the MOA Studio
                </h1>
                <SearchBar
                  size="hero"
                  cachedSlugs={cachedSlugs}
                  onSelectQuery={(q) => void resolveQuery(q)}
                />
              </div>
            )}
          </>
        )}

        {view === 'compare' && (
          <CompareView
            atlasDrugs={atlasDrugs}
            initialDrugA={compareSeedDrug}
            onOpenDrug={(name) => void resolveQuery(name)}
          />
        )}

        {view === 'library' && (
          <LibraryView
            isSignedIn={Boolean(user)}
            userEmail={user?.email ?? null}
            onSignIn={() => void handleSignIn()}
            favorites={favorites}
            history={cloudHistory}
            guestHistory={guestHistory}
            atlasDrugs={atlasDrugs}
            loading={loadingLibrary}
            onOpenDrugSlug={(slug) => void openDrugBySlug(slug)}
            onSearch={(q) => void resolveQuery(q)}
            onSaveNote={handleSaveFavoriteNote}
            onRemoveFavorite={handleRemoveFavorite}
            onClearHistory={handleClearHistory}
          />
        )}

        {view === 'tutor' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <TutorPanel
              atlasDrugs={atlasDrugs}
              activeDrug={activeDrug}
              selectedDrugSlug={tutorDrugSlug}
              onSelectDrugSlug={setTutorDrugSlug}
              level={level}
              onLevelChange={setLevel}
              isSignedIn={Boolean(user)}
              pendingPrompt={pendingTutorPrompt}
              onConsumePendingPrompt={() => setPendingTutorPrompt(null)}
            />
          </div>
        )}
      </main>

      {/* Studio Slide-Over Tutor Drawer */}
      {tutorDrawerOpen && view === 'studio' && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            aria-hidden="true"
            onClick={() => setTutorDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/55"
          />
          <aside
            aria-label="AI Pharmacology Tutor drawer"
            className="relative z-10 w-full max-w-lg h-full border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] shadow-2xl"
          >
            <TutorPanel
              compact
              atlasDrugs={atlasDrugs}
              activeDrug={activeDrug}
              selectedDrugSlug={tutorDrugSlug}
              onSelectDrugSlug={setTutorDrugSlug}
              level={level}
              onLevelChange={setLevel}
              isSignedIn={Boolean(user)}
              pendingPrompt={pendingTutorPrompt}
              onConsumePendingPrompt={() => setPendingTutorPrompt(null)}
              onClose={() => setTutorDrawerOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#070c17]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 font-display text-sm font-semibold text-slate-800 dark:text-slate-200 shrink-0">
            <Dna className="w-4 h-4 text-blue-700 dark:text-cyan-400" aria-hidden="true" />
            <span>PharmaMotion AI</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-3xl sm:text-right">
            {MEDICAL_DISCLAIMER}
          </p>
        </div>
      </footer>
    </div>
  );
}
