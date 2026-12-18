import React, { useState } from 'react';
import { ArrowRight, Check, Clock, MessageSquare, Play } from 'lucide-react';
import {
  FEATURED_DRUG_IMAGES,
  HERO_IMAGE_URL,
  HERO_SAMPLE_QUERIES,
  PHARMACOLOGY_CATEGORIES,
  POPULAR_DRUG_CLASSES,
} from '../../data/catalog';
import type { DrugSummary, SearchHistoryRecord } from '../../types/pharmacology';
import { SearchBar } from '../SearchBar';

interface ExploreViewProps {
  featured: DrugSummary[];
  recentAtlas: DrugSummary[];
  cachedSlugs: Set<string>;
  loadingAtlas: boolean;
  atlasError: string | null;
  onRetryAtlas: () => void;
  cloudHistory: SearchHistoryRecord[];
  guestHistory: string[];
  onSearch: (query: string) => void;
  onOpenDrugSlug: (slug: string) => void;
  onOpenTutorWithPrompt: (prompt: string) => void;
  onOpenStudio: () => void;
}

const TUTOR_PREVIEW_PROMPTS = [
  'Why does Furosemide cause hypokalemia?',
  'Explain how Aspirin irreversibly inhibits COX-1 as a 5-mark answer.',
  'Compare Metoprolol and Propranolol in asthma patients.',
  'Give me a simple analogy for how Omeprazole blocks gastric acid.',
];

const FeaturedCardImage: React.FC<{ slug: string; genericName: string; drugClass: string }> = ({
  slug,
  genericName,
  drugClass,
}) => {
  const [failed, setFailed] = useState(false);
  const src = FEATURED_DRUG_IMAGES[slug];

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0b1936] via-[#0d274d] to-[#083344] flex flex-col justify-end p-4">
        <svg
          viewBox="0 0 120 48"
          aria-hidden="true"
          className="w-24 h-10 mb-auto text-cyan-400/50"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="18" cy="24" r="9" />
          <circle cx="58" cy="14" r="6" />
          <circle cx="62" cy="36" r="5" />
          <circle cx="98" cy="24" r="10" />
          <path d="M27 21 L52 15 M26 28 L57 35 M64 16 L88 22 M67 35 L89 28" />
        </svg>
        <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-300/90">
          {drugClass}
        </span>
        <span className="font-display text-lg font-semibold text-white">{genericName}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Scientific molecular illustration of ${genericName} (${drugClass})`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
    />
  );
};

export const ExploreView: React.FC<ExploreViewProps> = ({
  featured,
  recentAtlas,
  cachedSlugs,
  loadingAtlas,
  atlasError,
  onRetryAtlas,
  cloudHistory,
  guestHistory,
  onSearch,
  onOpenDrugSlug,
  onOpenTutorWithPrompt,
  onOpenStudio,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [tutorInput, setTutorInput] = useState('');

  const recentQueries: Array<{ label: string; slug?: string | null; sub?: string | null }> =
    cloudHistory.length > 0
      ? cloudHistory.slice(0, 6).map((h) => ({
          label: h.genericName || h.query,
          slug: h.drugSlug,
          sub: h.drugClass,
        }))
      : guestHistory.slice(0, 6).map((q) => ({ label: q }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      {/* Hero */}
      <section className="pt-8 pb-12 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-400">
              Interactive Pharmacology Atlas
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.08]">
              See how any drug works, molecule by molecule.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Search any generic or brand-name drug, receptor, class, or disease to animate its 7-scene mechanism of action, adverse reaction pathways, and B.Pharm exam kit.
            </p>

            <div className="mt-7">
              <SearchBar size="hero" cachedSlugs={cachedSlugs} onSelectQuery={onSearch} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">Try:</span>
              {HERO_SAMPLE_QUERIES.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSearch(item.label)}
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-cyan-400 underline decoration-slate-300 dark:decoration-slate-700 underline-offset-4 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <div className="relative w-full min-h-[290px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#071124]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="3D visualization of a drug ligand binding inside a transmembrane protein receptor embedded in a phospholipid bilayer"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#07142b] via-[#0c2548] to-[#083344]" />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#050a14]/95 via-[#050a14]/35 to-transparent"
              />
              <div className="relative z-10 h-full flex flex-col justify-end p-6 text-white">
                <p className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                  Featured Interactive Module
                </p>
                <p className="mt-1 font-display text-xl font-semibold">
                  Furosemide · NKCC2 Cotransporter
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  7 core scenes · 2D cellular stage, pathway flowchart &amp; 3D binding view · 2 ADR animations
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onOpenDrugSlug('furosemide')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-white text-slate-950 hover:bg-cyan-50 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Launch Furosemide MOA
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured MOA Animations */}
      <section className="py-10 border-t border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Featured MOA Animations
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Complete step-by-step molecular simulations with narration, dedicated ADR sequences, and exam notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenStudio}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
          >
            Open studio
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {atlasError && featured.length === 0 ? (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">{atlasError}</p>
            <button
              type="button"
              onClick={onRetryAtlas}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-blue-700 text-white hover:bg-blue-600"
            >
              Retry loading atlas
            </button>
          </div>
        ) : loadingAtlas && featured.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] overflow-hidden animate-pulse"
              >
                <div className="aspect-[16/10] bg-slate-200 dark:bg-slate-800" />
                <div className="p-4 space-y-2.5">
                  <div className="h-5 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
                  <div className="h-3.5 w-4/5 bg-slate-100 dark:bg-slate-800/70 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((drug) => (
              <button
                key={drug.slug}
                type="button"
                onClick={() => onOpenDrugSlug(drug.slug)}
                className="group text-left flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] hover:border-blue-600/60 dark:hover:border-cyan-500/60 overflow-hidden transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-900">
                  <FeaturedCardImage
                    slug={drug.slug}
                    genericName={drug.genericName}
                    drugClass={drug.drugClass}
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-cyan-400 transition-colors">
                      {drug.genericName}
                    </h3>
                    <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 shrink-0">
                      ✓ Instant
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                    {drug.drugClass} · {drug.targetOrgan}
                  </p>
                  <p className="mt-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {drug.summary}
                  </p>
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs border-t border-slate-100 dark:border-slate-800/80">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      7 scenes{drug.adrCount ? ` · ${drug.adrCount} ADRs` : ''}
                    </span>
                    <span className="font-medium text-blue-700 dark:text-cyan-400 inline-flex items-center gap-1">
                      Animate
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Recently Searched + Ready Atlas Index */}
      <section className="py-10 border-t border-slate-200 dark:border-slate-800/80 space-y-8">
        {recentQueries.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              <Clock className="w-3.5 h-3.5" />
              <span>Recently Searched</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentQueries.map((item, i) => (
                <button
                  key={`${item.label}-${i}`}
                  type="button"
                  onClick={() => (item.slug ? onOpenDrugSlug(item.slug) : onSearch(item.label))}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] text-slate-700 dark:text-slate-200 hover:border-blue-600/60 dark:hover:border-cyan-500/60 transition-colors"
                >
                  {item.label}
                  {item.sub && (
                    <span className="ml-1.5 text-slate-400 dark:text-slate-500 font-normal">
                      · {item.sub}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Instant Atlas Library
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {recentAtlas.length} cached drug modules · any new drug you search is added here automatically
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 gap-x-6 gap-y-0 border-t border-b border-slate-200 dark:border-slate-800">
            {recentAtlas.slice(0, 12).map((d) => (
              <button
                key={d.slug}
                type="button"
                onClick={() => onOpenDrugSlug(d.slug)}
                className="group py-3.5 text-left flex items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800/70 last:border-b-0 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 px-2 -mx-2 rounded transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-cyan-400 truncate">
                    {d.genericName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {d.drugClass} · {d.primaryTarget}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400 shrink-0">
                  <Check className="w-3 h-3" />
                  Ready
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Pharmacology Categories & Popular Drug Classes */}
      <section className="py-10 border-t border-slate-200 dark:border-slate-800/80 space-y-10">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Pharmacology Categories
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse by physiological system to discover matched classes, receptors, and prototype drugs.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PHARMACOLOGY_CATEGORIES.map((cat) => (
              <div
                key={cat.name}
                className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => onSearch(cat.exampleQuery)}
                    className="font-medium text-blue-700 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                  >
                    Explore {cat.exampleQuery}
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Popular Drug Classes
          </h3>
          <div className="flex flex-wrap gap-2">
            {POPULAR_DRUG_CLASSES.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => onSearch(cls)}
                className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] text-slate-700 dark:text-slate-200 hover:border-blue-600/60 dark:hover:border-cyan-500/60 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors"
              >
                {cls}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* AI Pharmacology Tutor Preview */}
      <section className="py-10 border-t border-slate-200 dark:border-slate-800/80">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
              <MessageSquare className="w-3.5 h-3.5" />
              AI Pharmacology Tutor
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Ask why a drug works — or drill for your exam.
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Get step-by-step explanations tailored to beginner, B.Pharm exam, or advanced molecular depth, complete with 10-mark structures, analogies, flowcharts, and practice viva questions.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = tutorInput.trim();
                if (!q) return;
                setTutorInput('');
                onOpenTutorWithPrompt(q);
              }}
              className="pt-2 flex items-center gap-2"
            >
              <input
                type="text"
                value={tutorInput}
                onChange={(e) => setTutorInput(e.target.value)}
                placeholder="Ask a pharmacology question…"
                className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0b1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={tutorInput.trim().length === 0}
                className="px-4 py-2.5 rounded-lg text-sm font-medium bg-blue-700 hover:bg-blue-600 disabled:bg-slate-300 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 text-white disabled:text-slate-500 whitespace-nowrap shrink-0 transition-colors"
              >
                Ask tutor
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
            {TUTOR_PREVIEW_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onOpenTutorWithPrompt(prompt)}
                className="w-full py-3 px-2 text-left flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-cyan-400 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
              >
                <span>{prompt}</span>
                <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
