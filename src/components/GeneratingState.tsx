import React, { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

interface GeneratingStateProps {
  query: string;
}

const STAGES = [
  {
    title: 'Checking pharmacology atlas cache',
    detail: 'Matching generic name, brand names, synonyms, and pharmacological classes.',
    afterMs: 0,
  },
  {
    title: 'Gathering grounded medical references',
    detail: 'Retrieving established mechanisms, indications, and safety data from FDA, WHO, and literature sources.',
    afterMs: 1400,
  },
  {
    title: 'Synthesizing drug profile & exam kit',
    detail: 'Structuring ADME parameters, adverse reactions, interactions, flashcards, MCQs, and 2/5/10-mark answers.',
    afterMs: 5500,
  },
  {
    title: 'Building 7-scene MOA & ADR animation storyboard',
    detail: 'Mapping cellular compartments, receptor interactions, signaling cascades, and dedicated ADR sequences.',
    afterMs: 11000,
  },
];

export const GeneratingState: React.FC<GeneratingStateProps> = ({ query }) => {
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    setActiveStage(0);
    const timers = STAGES.slice(1).map((stage, i) =>
      window.setTimeout(() => setActiveStage(i + 1), stage.afterMs),
    );
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [query]);

  return (
    <div className="max-w-2xl mx-auto py-16 px-4">
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] p-8 sm:p-10">
        <div className="flex items-center gap-3 mb-4">
          <Loader2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400 animate-spin shrink-0" />
          <p className="text-xs font-mono uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
            Synthesizing interactive module
          </p>
        </div>

        <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          Preparing “{query}”
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Cached modules open immediately. First-time generation for a new drug builds the full profile, references, and animated storyboard in about 15–30 seconds and saves it for instant future playback.
        </p>

        <ol className="mt-8 divide-y divide-slate-200/80 dark:divide-slate-800">
          {STAGES.map((stage, idx) => {
            const done = idx < activeStage;
            const current = idx === activeStage;
            return (
              <li key={stage.title} className="py-4 flex items-start gap-3.5">
                <span
                  className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-mono tabular-nums ${
                    done
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400'
                      : current
                        ? 'bg-blue-600/15 text-blue-700 dark:text-cyan-400'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {done ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : current ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      done || current
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {stage.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {stage.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};
