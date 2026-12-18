import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  MessageSquare,
  Play,
} from 'lucide-react';
import type { DrugRecord, ExplanationLevel } from '../../types/pharmacology';
import { MEDICAL_DISCLAIMER, sanitizeExternalUrl } from '../../lib/url';
import { PathwayFlowchart } from '../moa/PathwayFlowchart';
import { PkCurveChart } from './PkCurveChart';
import { ExamKit } from './ExamKit';

interface DrugDashboardProps {
  drug: DrugRecord;
  level: ExplanationLevel;
  onWatchAdr: (sceneOrAdrId: string) => void;
  onJumpToScene: (sceneNumber: number) => void;
  onAskTutor: (prompt: string) => void;
}

type DashboardTab =
  | 'overview'
  | 'uses'
  | 'adrs'
  | 'safety'
  | 'pk'
  | 'exam'
  | 'references';

const ACTION_LABELS: Record<DrugRecord['actionType'], string> = {
  antagonist: 'Receptor antagonist',
  agonist: 'Receptor agonist',
  enzyme_inhibitor: 'Enzyme inhibitor',
  transporter_inhibitor: 'Transporter inhibitor',
  ion_channel_blocker: 'Ion channel blocker',
  dna_protein_inhibitor: 'DNA / protein synthesis inhibitor',
  modulator: 'Allosteric / pathway modulator',
};

const EVIDENCE_LABEL: Record<DrugRecord['evidenceStatus'], { glyph: string; text: string; tone: string }> = {
  established: {
    glyph: '●',
    text: 'Established mechanism',
    tone: 'text-emerald-700 dark:text-emerald-400',
  },
  partially_established: {
    glyph: '◐',
    text: 'Partially established',
    tone: 'text-amber-700 dark:text-amber-400',
  },
  proposed: {
    glyph: '○',
    text: 'Proposed / still studied',
    tone: 'text-slate-600 dark:text-slate-400',
  },
};

const ADR_SEVERITY_META = {
  'High Alert': { glyph: '▲', tone: 'text-rose-700 dark:text-rose-400' },
  Moderate: { glyph: '◆', tone: 'text-amber-700 dark:text-amber-400' },
  Common: { glyph: '○', tone: 'text-slate-600 dark:text-slate-400' },
} as const;

const INTERACTION_SEVERITY_META = {
  Major: { glyph: '▲', tone: 'text-rose-700 dark:text-rose-400' },
  Moderate: { glyph: '◆', tone: 'text-amber-700 dark:text-amber-400' },
  Minor: { glyph: '○', tone: 'text-slate-600 dark:text-slate-400' },
} as const;

const TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: 'overview', label: 'Overview & MOA' },
  { id: 'uses', label: 'Therapeutic Uses' },
  { id: 'adrs', label: 'Adverse Effects' },
  { id: 'safety', label: 'Safety & Interactions' },
  { id: 'pk', label: 'Pharmacokinetics' },
  { id: 'exam', label: 'Exam & Study Kit' },
  { id: 'references', label: 'References' },
];

export const DrugDashboard: React.FC<DrugDashboardProps> = ({
  drug,
  level,
  onWatchAdr,
  onJumpToScene,
  onAskTutor,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  useEffect(() => {
    setActiveTab('overview');
  }, [drug.slug]);

  const profile = drug.profileData;
  const evidence = EVIDENCE_LABEL[drug.evidenceStatus] ?? EVIDENCE_LABEL.established;

  const dedicatedAdrIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of drug.storyboardData.adrScenes ?? []) {
      if (s.relatedAdrId) set.add(s.relatedAdrId);
      set.add(s.id);
    }
    return set;
  }, [drug.storyboardData.adrScenes]);

  const adrOverviewSceneId = useMemo(() => {
    const found = (drug.storyboardData.scenes ?? []).find((s) => s.key === 'adr_overview');
    return found?.id ?? drug.storyboardData.scenes?.[6]?.id ?? '';
  }, [drug.storyboardData.scenes]);

  return (
    <section
      aria-label="Comprehensive Drug Information Dashboard"
      className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] overflow-hidden"
    >
      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Drug information sections"
        className="flex items-center gap-6 px-5 sm:px-6 border-b border-slate-200 dark:border-slate-800 overflow-x-auto pm-scroll bg-slate-50/60 dark:bg-[#0b1220]"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500 ${
                active
                  ? 'border-blue-700 dark:border-cyan-400 text-slate-900 dark:text-slate-100'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
              {tab.id === 'adrs' && (profile.adverseReactions?.length ?? 0) > 0 && (
                <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  {profile.adverseReactions.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-5 sm:p-8">
        {/* 1. Overview & MOA */}
        {activeTab === 'overview' && (
          <div className="space-y-10">
            {/* Drug Profile Grid */}
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Drug Profile
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 border-t border-b border-slate-200 dark:border-slate-800 py-5">
                {[
                  { label: 'Generic name', value: drug.genericName },
                  {
                    label: 'Brand names',
                    value: drug.brandNames?.length ? drug.brandNames.join(', ') : 'Generic / multiple',
                  },
                  { label: 'Drug class', value: drug.drugClass },
                  {
                    label: 'Pharmacological classification',
                    value: drug.pharmacologicalClassification,
                  },
                  { label: 'Chemical class', value: drug.chemicalClass || 'Not specified' },
                  { label: 'Primary molecular target', value: drug.primaryTarget },
                  { label: 'Target organ / tissue', value: drug.targetOrgan },
                  {
                    label: 'Pharmacological action',
                    value: ACTION_LABELS[drug.actionType] ?? drug.actionType,
                  },
                  { label: 'Binding mechanism', value: profile.bindingType },
                ].map((row) => (
                  <div key={row.label}>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">{row.label}</dt>
                    <dd className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className={`font-medium ${evidence.tone}`}>
                  {evidence.glyph} {evidence.text}
                </span>
                {drug.synonyms?.length > 0 && (
                  <span>Also known as: {drug.synonyms.join(', ')}</span>
                )}
              </div>
            </div>

            {/* Mechanism of Action */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Mechanism of Action
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Showing{' '}
                    {level === 'simple'
                      ? 'Simple student'
                      : level === 'bpharm'
                        ? 'B.Pharm exam'
                        : 'Advanced molecular'}{' '}
                    depth
                  </span>
                </div>
                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {profile.moaSummary?.[level] || drug.summary}
                </p>
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div>
                    <h4 className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Molecular target detail
                    </h4>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {profile.molecularTargetDetail}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Final therapeutic effect
                    </h4>
                    <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                      {profile.finalTherapeuticEffect}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Sequential Physiological Changes
                </h3>
                <ol className="divide-y divide-slate-200 dark:divide-slate-800">
                  {(profile.physiologicalChanges ?? []).map((change, i) => (
                    <li key={i} className="py-3 flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                      <span className="font-mono text-xs tabular-nums text-cyan-700 dark:text-cyan-400 mt-0.5 shrink-0">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span>{change}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Interactive Flowchart */}
            {(profile.flowchart?.length ?? 0) > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Mechanistic Pathway Flowchart
                </h3>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <PathwayFlowchart
                    nodes={profile.flowchart}
                    activeSceneNumber={0}
                    onJumpToScene={onJumpToScene}
                  />
                </div>
              </div>
            )}

            {/* Established vs Proposed */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                  ● Established pharmacology
                </h4>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {(profile.establishedVsProposed?.established ?? []).map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-400 mb-2">
                  ◐ Proposed or uncertain mechanisms
                </h4>
                {(profile.establishedVsProposed?.proposedOrUncertain?.length ?? 0) > 0 ? (
                  <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {profile.establishedVsProposed.proposedOrUncertain.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    The core therapeutic mechanism is well established with no major unresolved secondary pathways highlighted.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. Therapeutic Uses */}
        {activeTab === 'uses' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Therapeutic Uses &amp; Mechanistic Rationale
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                How {drug.genericName}&apos;s molecular action reverses the underlying pathophysiology of each indication.
              </p>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {(profile.therapeuticUses ?? []).map((use, i) => (
                <div key={i} className="py-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-4">
                    <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {use.indication}
                    </h4>
                    <p className="mt-1 text-xs font-medium text-cyan-700 dark:text-cyan-400">
                      ● {use.status}
                    </p>
                  </div>
                  <div className="lg:col-span-5">
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Why it works (mechanism link)
                    </p>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {use.mechanismLink}
                    </p>
                  </div>
                  <div className="lg:col-span-3">
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Clinical outcome
                    </p>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {use.clinicalOutcome}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. Adverse Drug Reactions */}
        {activeTab === 'adrs' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Adverse Drug Reactions (Mechanistic Breakdown)
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Why the same pharmacological target or off-target pathway produces unwanted effects in other organs.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {(profile.adverseReactions ?? []).map((adr) => {
                const sev = ADR_SEVERITY_META[adr.severity] ?? ADR_SEVERITY_META.Common;
                const hasDedicated = Boolean(adr.hasDedicatedAnimation || dedicatedAdrIds.has(adr.id));
                const targetSceneId = hasDedicated ? adr.id : adrOverviewSceneId;
                return (
                  <div key={adr.id} className="py-6 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {adr.name}
                        </h4>
                        <p className="mt-1 text-xs flex flex-wrap items-center gap-x-2 text-slate-500 dark:text-slate-400">
                          <span className={`font-medium ${sev.tone}`}>
                            {sev.glyph} {adr.severity}
                          </span>
                          <span>·</span>
                          <span>{adr.organSystem}</span>
                          {adr.frequency && (
                            <>
                              <span>·</span>
                              <span className="font-mono tabular-nums">{adr.frequency}</span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {targetSceneId && (
                          <button
                            type="button"
                            onClick={() => onWatchAdr(targetSceneId)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              hasDedicated
                                ? 'bg-blue-700 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
                                : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Play className="w-3 h-3" />
                            {hasDedicated ? 'Watch ADR Animation' : 'View ADR Overview'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onAskTutor(
                              `Explain clearly why ${drug.genericName} causes ${adr.name}, including the exact step-by-step physiological mechanism.`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          <MessageSquare className="w-3 h-3" />
                          Ask tutor
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Why it occurs
                        </p>
                        <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                          {adr.whyItOccurs}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Responsible mechanism
                        </p>
                        <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                          {adr.mechanism}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Clinical warning
                        </p>
                        <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                          {adr.warning}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. Contraindications, Precautions & Interactions */}
        {activeTab === 'safety' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <h3 className="text-base font-semibold text-rose-700 dark:text-rose-400 mb-3">
                  ▲ Contraindications
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {(profile.contraindications ?? []).map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-base font-semibold text-amber-700 dark:text-amber-400 mb-3">
                  ◆ Major Precautions
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {(profile.precautions ?? []).map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-base font-semibold text-cyan-700 dark:text-cyan-400 mb-3">
                  ● Monitoring Requirements
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {(profile.monitoring ?? []).map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Clinically Relevant Drug Interactions
              </h3>
              <div className="overflow-x-auto pm-scroll">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3 pr-4">Interacting drug / class</th>
                      <th className="py-3 pr-4">Severity</th>
                      <th className="py-3 pr-4">Mechanism</th>
                      <th className="py-3 pr-4">Clinical effect</th>
                      <th className="py-3">Management</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
                    {(profile.interactions ?? []).map((ix, i) => {
                      const meta =
                        INTERACTION_SEVERITY_META[ix.severity] ?? INTERACTION_SEVERITY_META.Moderate;
                      return (
                        <tr key={i} className="align-top">
                          <td className="py-3.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                            {ix.interactingDrug}
                          </td>
                          <td className={`py-3.5 pr-4 text-xs font-medium whitespace-nowrap ${meta.tone}`}>
                            {meta.glyph} {ix.severity}
                          </td>
                          <td className="py-3.5 pr-4 text-slate-700 dark:text-slate-300">
                            {ix.mechanism}
                          </td>
                          <td className="py-3.5 pr-4 text-slate-700 dark:text-slate-300">
                            {ix.effect}
                          </td>
                          <td className="py-3.5 text-slate-700 dark:text-slate-300">
                            {ix.management}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 5. Pharmacokinetics */}
        {activeTab === 'pk' && (
          <div className="space-y-8">
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
              {[
                { label: 'Routes', value: (profile.pharmacokinetics?.routes ?? []).join(', ') || '—' },
                { label: 'Bioavailability', value: profile.pharmacokinetics?.bioavailability || '—' },
                { label: 'Onset', value: profile.pharmacokinetics?.onset || '—' },
                { label: 'Peak (Tmax)', value: profile.pharmacokinetics?.peak || '—' },
                { label: 'Protein binding', value: profile.pharmacokinetics?.proteinBinding || '—' },
                { label: 'Half-life (t½)', value: profile.pharmacokinetics?.halfLife || '—' },
                { label: 'Duration', value: profile.pharmacokinetics?.duration || '—' },
              ].map((stat) => (
                <div key={stat.label}>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</dt>
                  <dd className="mt-1 text-sm font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            {profile.pharmacokinetics && (
              <PkCurveChart pk={profile.pharmacokinetics} drugName={drug.genericName} />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[
                { label: 'Absorption', value: profile.pharmacokinetics?.absorption },
                { label: 'Distribution', value: profile.pharmacokinetics?.distribution },
                { label: 'Metabolism', value: profile.pharmacokinetics?.metabolism },
                { label: 'Excretion', value: profile.pharmacokinetics?.excretion },
              ].map((block) => (
                <div key={block.label} className="space-y-1.5">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {block.label}
                  </h4>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {block.value}
                  </p>
                </div>
              ))}
            </div>

            {profile.pharmacokinetics?.clinicalNote && (
              <p className="text-sm text-slate-600 dark:text-slate-300 pt-4 border-t border-slate-200 dark:border-slate-800">
                <span className="font-semibold text-slate-900 dark:text-slate-100 mr-1.5">
                  Clinical pharmacokinetic note:
                </span>
                {profile.pharmacokinetics.clinicalNote}
              </p>
            )}
          </div>
        )}

        {/* 6. Exam & Study Kit */}
        {activeTab === 'exam' && (
          <ExamKit examKit={profile.examKit} drugName={drug.genericName} />
        )}

        {/* 7. References & Evidence */}
        {activeTab === 'references' && (
          <div className="space-y-8">
            {(profile.uncertaintyFlags?.length ?? 0) > 0 && (
              <div className="p-4 rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Notes on evidence &amp; uncertainty</span>
                </div>
                <ul className="space-y-1 text-sm text-amber-900/90 dark:text-amber-200/90">
                  {profile.uncertaintyFlags.map((flag, i) => (
                    <li key={i}>• {flag}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Reference Sources
              </h3>
              <ol className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                {(profile.references ?? []).map((ref, i) => {
                  const safeUrl = sanitizeExternalUrl(ref.url);
                  return (
                    <li key={i} className="py-4 flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex items-start gap-3">
                        <span className="font-mono text-xs tabular-nums text-slate-400 mt-0.5 shrink-0">
                          [{i + 1}]
                        </span>
                        <div className="min-w-0">
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-blue-700 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                            >
                              <span>{ref.title}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            </a>
                          ) : (
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {ref.title}
                            </p>
                          )}
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {ref.source} · {ref.type}
                          </p>
                          {ref.note && (
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                              {ref.note}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {profile.disclaimer || MEDICAL_DISCLAIMER}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
