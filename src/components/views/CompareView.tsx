import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeftRight, Loader2, Play } from 'lucide-react';
import { COMPARE_PRESETS, QUICK_CATALOG } from '../../data/catalog';
import type { DrugComparisonPayload, DrugSummary } from '../../types/pharmacology';
import { MEDICAL_DISCLAIMER } from '../../lib/url';

interface CompareViewProps {
  atlasDrugs: DrugSummary[];
  initialDrugA?: string;
  onOpenDrug: (drugName: string) => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  atlasDrugs,
  initialDrugA = '',
  onOpenDrug,
}) => {
  const [drugA, setDrugA] = useState(initialDrugA || 'Furosemide');
  const [drugB, setDrugB] = useState(
    initialDrugA && initialDrugA.toLowerCase() === 'hydrochlorothiazide'
      ? 'Furosemide'
      : 'Hydrochlorothiazide',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DrugComparisonPayload | null>(null);
  const [wasCached, setWasCached] = useState(false);

  useEffect(() => {
    if (initialDrugA) {
      setDrugA(initialDrugA);
      if (initialDrugA.toLowerCase() === drugB.toLowerCase()) {
        setDrugB(initialDrugA.toLowerCase() === 'furosemide' ? 'Hydrochlorothiazide' : 'Furosemide');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDrugA]);

  const drugSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const d of atlasDrugs) set.add(d.genericName);
    for (const q of QUICK_CATALOG) {
      if (q.kind === 'Drug') set.add(q.term);
    }
    return Array.from(set).sort();
  }, [atlasDrugs]);

  const runCompare = async (a: string, b: string) => {
    const cleanA = a.trim();
    const cleanB = b.trim();
    if (!cleanA || !cleanB) {
      setError('Please enter both drug names to compare.');
      return;
    }
    if (cleanA.toLowerCase() === cleanB.toLowerCase()) {
      setError('Please choose two different drugs to compare.');
      return;
    }
    setDrugA(cleanA);
    setDrugB(cleanB);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ drugA: cleanA, drugB: cleanB }),
      });
      const data = (await res.json()) as {
        comparison?: DrugComparisonPayload;
        cached?: boolean;
        error?: string;
      };
      if (!res.ok || !data.comparison) {
        throw new Error(data.error || 'Failed to generate drug comparison.');
      }
      setResult(data.comparison);
      setWasCached(Boolean(data.cached));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compare these drugs right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
          Side-by-Side Comparison
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Compare any two drugs
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Contrast receptor selectivity, mechanism of action, pharmacokinetics, adverse effects, and exam-high-yield distinctions.
        </p>
      </div>

      {/* Selector Form */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] p-5 sm:p-6 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runCompare(drugA, drugB);
          }}
          className="flex flex-col md:flex-row items-stretch md:items-end gap-3"
        >
          <label className="flex-1 min-w-0">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              First drug
            </span>
            <input
              type="text"
              list="pm-compare-drug-list"
              value={drugA}
              onChange={(e) => setDrugA(e.target.value)}
              placeholder="e.g. Metoprolol"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0b1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-cyan-500"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setDrugA(drugB);
              setDrugB(drugA);
            }}
            aria-label="Swap drugs"
            className="self-center md:self-end p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <label className="flex-1 min-w-0">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Second drug
            </span>
            <input
              type="text"
              list="pm-compare-drug-list"
              value={drugB}
              onChange={(e) => setDrugB(e.target.value)}
              placeholder="e.g. Propranolol"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0b1220] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-cyan-500"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-blue-700 hover:bg-blue-600 disabled:bg-slate-400 dark:bg-blue-600 dark:hover:bg-blue-500 text-white whitespace-nowrap shrink-0 transition-colors"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Comparing…' : 'Compare'}</span>
          </button>
        </form>

        <datalist id="pm-compare-drug-list">
          {drugSuggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Classic pairs:</span>
          {COMPARE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={loading}
              onClick={() => void runCompare(p.a, p.b)}
              className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-600/60 dark:hover:border-cyan-500/60 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg border border-rose-300/70 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/20 text-xs text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1424] flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-6 h-6 text-cyan-600 dark:text-cyan-400 animate-spin" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Comparing {drugA} and {drugB}…
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Completed comparisons are saved so future lookups open immediately.
          </p>
        </div>
      )}

      {/* Results */}
      {!loading && result && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] p-5 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
            <div className="max-w-3xl space-y-2">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {wasCached ? '✓ Loaded from saved comparisons' : 'Synthesized comparison'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
                {result.drugA} vs {result.drugB}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {result.overview}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenDrug(result.drugA)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Play className="w-3 h-3" />
                Animate {result.drugA}
              </button>
              <button
                type="button"
                onClick={() => onOpenDrug(result.drugB)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Play className="w-3 h-3" />
                Animate {result.drugB}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto pm-scroll">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4 w-[18%]">Criterion</th>
                  <th className="py-3 pr-4 w-[28%] text-blue-700 dark:text-cyan-400">
                    {result.drugA}
                  </th>
                  <th className="py-3 pr-4 w-[28%] text-slate-900 dark:text-slate-100">
                    {result.drugB}
                  </th>
                  <th className="py-3 w-[26%]">Clinical note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
                {(result.rows ?? []).map((row, i) => (
                  <tr key={i} className="align-top">
                    <td className="py-3.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {row.criterion}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-700 dark:text-slate-300 leading-relaxed">
                      {row.drugAValue}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-700 dark:text-slate-300 leading-relaxed">
                      {row.drugBValue}
                    </td>
                    <td className="py-3.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      {row.clinicalNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                Key Differences
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {(result.keyDifferences ?? []).map((d, i) => (
                  <li key={i}>• {d}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                High-Yield Exam Takeaways
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {(result.examTakeaways ?? []).map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-semibold text-blue-700 dark:text-cyan-400 mb-2">
                When {result.drugA} is typically preferred
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {(result.whenPreferred?.drugA ?? []).map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                When {result.drugB} is typically preferred
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {(result.whenPreferred?.drugB ?? []).map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-4 border-t border-slate-200 dark:border-slate-800">
            {result.disclaimer || MEDICAL_DISCLAIMER}
          </p>
        </div>
      )}
    </div>
  );
};
