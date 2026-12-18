import React from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import type { CollectionResolveResult } from '../../types/pharmacology';
import { SearchBar } from '../SearchBar';

interface CollectionViewProps {
  collection?: CollectionResolveResult | null;
  unknown?: { query: string; message: string; suggestions: string[] } | null;
  cachedSlugs: Set<string>;
  onSearch: (query: string) => void;
  onOpenDrug: (genericName: string) => void;
  onBackHome: () => void;
}

const QUERY_TYPE_LABELS: Record<CollectionResolveResult['queryType'], string> = {
  drug_class: 'Drug class',
  receptor_enzyme: 'Receptor or enzyme target',
  disease: 'Clinical condition / disease',
  mechanism: 'Pharmacological mechanism',
};

export const CollectionView: React.FC<CollectionViewProps> = ({
  collection,
  unknown,
  cachedSlugs,
  onSearch,
  onOpenDrug,
  onBackHome,
}) => {
  if (unknown) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Explore
        </button>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Clarification needed
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              We couldn&apos;t match “{unknown.query}” to a verified pharmacology entry
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {unknown.message}
            </p>
          </div>

          {unknown.suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Did you mean one of these?
              </p>
              <div className="flex flex-wrap gap-2">
                {unknown.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSearch(s)}
                    className="px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1220] text-slate-800 dark:text-slate-200 hover:border-blue-600 dark:hover:border-cyan-500 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2">
            <SearchBar
              size="compact"
              cachedSlugs={cachedSlugs}
              initialValue={unknown.query}
              onSelectQuery={onSearch}
            />
          </div>
        </div>
      </div>
    );
  }

  if (!collection) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Explore
        </button>
        <div className="w-full sm:w-96">
          <SearchBar
            size="compact"
            cachedSlugs={cachedSlugs}
            initialValue={collection.query}
            onSelectQuery={onSearch}
          />
        </div>
      </div>

      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
          {QUERY_TYPE_LABELS[collection.queryType] ?? 'Pharmacology collection'} ·{' '}
          {collection.matchedDrugs.length} representative drugs
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {collection.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
          {collection.explanation}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {collection.matchedDrugs.map((drug) => (
          <button
            key={drug.slug}
            type="button"
            onClick={() => onOpenDrug(drug.genericName)}
            className="group text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] hover:border-blue-600/60 dark:hover:border-cyan-500/60 flex flex-col justify-between transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-cyan-400 transition-colors">
                  {drug.genericName}
                </h2>
                {drug.isCached || cachedSlugs.has(drug.slug) ? (
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-700 dark:text-emerald-400 shrink-0">
                    <Check className="w-3 h-3" />
                    Instant
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-cyan-700 dark:text-cyan-400 shrink-0">
                    <Sparkles className="w-3 h-3" />
                    AI Generate
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {drug.drugClass} · {drug.primaryTarget}
              </p>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {drug.roleSummary}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-medium text-blue-700 dark:text-cyan-400">
              <span>
                {drug.isCached || cachedSlugs.has(drug.slug)
                  ? 'Open MOA animation'
                  : 'Generate & animate MOA'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
