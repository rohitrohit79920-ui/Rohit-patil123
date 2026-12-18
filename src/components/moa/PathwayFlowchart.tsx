import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import type { FlowchartNode } from '../../types/pharmacology';

interface PathwayFlowchartProps {
  nodes: FlowchartNode[];
  activeSceneNumber: number;
  onJumpToScene: (sceneNumber: number) => void;
}

const STAGE_ORDER: Array<{ key: FlowchartNode['stage']; label: string }> = [
  { key: 'input', label: '01. Delivery' },
  { key: 'target', label: '02. Target' },
  { key: 'signaling', label: '03. Signaling' },
  { key: 'physiology', label: '04. Physiology' },
  { key: 'effect', label: '05. Outcome' },
  { key: 'adr', label: 'ADR Branch' },
];

export const PathwayFlowchart: React.FC<PathwayFlowchartProps> = ({
  nodes,
  activeSceneNumber,
  onJumpToScene,
}) => {
  const columns = useMemo(() => {
    const grouped = new Map<FlowchartNode['stage'], FlowchartNode[]>();
    for (const s of STAGE_ORDER) grouped.set(s.key, []);
    for (const n of nodes) {
      const list = grouped.get(n.stage) ?? grouped.get('signaling')!;
      list.push(n);
    }
    return STAGE_ORDER.map((s) => ({ ...s, items: grouped.get(s.key) ?? [] })).filter(
      (c) => c.items.length > 0,
    );
  }, [nodes]);

  const titleById = useMemo(() => {
    const m = new Map<string, string>();
    for (const n of nodes) m.set(n.id, n.title);
    return m;
  }, [nodes]);

  if (nodes.length === 0) {
    return (
      <div className="min-h-[420px] flex items-center justify-center p-8 text-sm text-slate-500 dark:text-slate-400">
        No pathway flowchart data is available for this drug yet.
      </div>
    );
  }

  return (
    <div className="min-h-[420px] lg:min-h-[465px] p-5 sm:p-6 bg-slate-100/70 dark:bg-[#080e1a] overflow-x-auto pm-scroll flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Click any pathway node to jump directly to its animated scene.
          </p>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {nodes.length} mechanistic steps
          </span>
        </div>

        <div className="grid grid-flow-col auto-cols-[minmax(195px,1fr)] gap-4 items-start">
          {columns.map((col, colIdx) => {
            const isAdr = col.key === 'adr';
            return (
              <div key={col.key} className="flex items-start gap-3">
                <div className="flex-1 space-y-3">
                  <div
                    className={`text-xs font-mono font-medium pb-1.5 border-b ${
                      isAdr
                        ? 'text-rose-600 dark:text-rose-400 border-rose-500/30'
                        : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {col.label}
                  </div>
                  {col.items.map((node) => {
                    const isActive =
                      node.sceneNumber === activeSceneNumber ||
                      (activeSceneNumber >= 7 && node.stage === 'adr');
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => onJumpToScene(node.sceneNumber)}
                        className={`w-full text-left p-3.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500 ${
                          isActive
                            ? isAdr
                              ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-500 text-slate-900 dark:text-slate-100'
                              : 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-slate-900 dark:text-slate-100'
                            : 'bg-white dark:bg-[#0d1424] border-slate-200 dark:border-slate-800 hover:border-cyan-500/60 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                          <span>Scene 0{Math.min(7, Math.max(1, node.sceneNumber))}</span>
                          <span className={isAdr ? 'text-rose-600 dark:text-rose-400' : 'text-cyan-700 dark:text-cyan-400'}>
                            {isAdr ? '▲ ADR' : '● MOA'}
                          </span>
                        </div>
                        <div className="text-sm font-semibold leading-snug mb-1.5">{node.title}</div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {node.detail}
                        </p>
                        {node.nextIds.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800/80 space-y-1">
                            {node.nextIds.map((nid) => (
                              <div
                                key={nid}
                                className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate"
                              >
                                <ArrowRight className="w-3 h-3 shrink-0 text-cyan-600 dark:text-cyan-400" />
                                <span className="truncate">
                                  {node.edgeLabels?.[nid] ? `${node.edgeLabels[nid]}: ` : ''}
                                  {titleById.get(nid) ?? nid}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {colIdx < columns.length - 1 && (
                  <div className="pt-12 text-slate-400 dark:text-slate-600 shrink-0" aria-hidden="true">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span><strong className="font-medium text-cyan-700 dark:text-cyan-400">● MOA</strong> Therapeutic mechanism pathway</span>
        <span aria-hidden="true">·</span>
        <span><strong className="font-medium text-rose-600 dark:text-rose-400">▲ ADR</strong> Mechanism-linked adverse effect branch</span>
      </div>
    </div>
  );
};
