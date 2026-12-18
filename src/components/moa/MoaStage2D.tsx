import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { SceneEdge, SceneNode, StoryboardScene } from '../../types/pharmacology';
import { StageBackdrop } from './StageBackdrop';
import { MoleculeNode } from './MoleculeNode';

interface MoaStage2DProps {
  scene: StoryboardScene;
  isPlaying: boolean;
  speed: number;
  zoom: number;
  showLabels: boolean;
  showSubtitles: boolean;
  subtitleText: string;
  activeStepIndex: number;
  selectedNodeId: string | null;
  isDark: boolean;
  onSelectNode: (node: SceneNode | null) => void;
  onZoomChange: (next: number) => void;
}

const VIEW_W = 1000;
const VIEW_H = 540;

interface EdgeGeom {
  edge: SceneEdge;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  d: string;
  midX: number;
  midY: number;
  color: string;
  particleCount: number;
}

function edgeColor(kind: SceneEdge['kind'], isDark: boolean): string {
  switch (kind) {
    case 'inhibit':
    case 'adr_branch':
      return isDark ? '#fb7185' : '#e11d48';
    case 'bind':
    case 'transport':
      return isDark ? '#22d3ee' : '#0891b2';
    case 'activate':
    case 'convert':
      return isDark ? '#60a5fa' : '#2563eb';
    case 'release':
    case 'diffusion':
      return isDark ? '#34d399' : '#059669';
    case 'feedback':
    default:
      return isDark ? '#fbbf24' : '#d97706';
  }
}

export const MoaStage2D: React.FC<MoaStage2DProps> = ({
  scene,
  isPlaying,
  speed,
  zoom,
  showLabels,
  showSubtitles,
  subtitleText,
  activeStepIndex,
  selectedNodeId,
  isDark,
  onSelectNode,
  onZoomChange,
}) => {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; origX: number; origY: number }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Reset pan when scene changes or zoom resets to 1
  useEffect(() => {
    setPan({ x: 0, y: 0 });
  }, [scene.id]);

  useEffect(() => {
    if (zoom <= 1) setPan({ x: 0, y: 0 });
  }, [zoom]);

  const nodePositions = useMemo(() => {
    const map = new Map<string, { x: number; y: number; node: SceneNode }>();
    for (const node of scene.nodes) {
      map.set(node.id, {
        x: (node.x / 100) * VIEW_W,
        y: (node.y / 100) * VIEW_H,
        node,
      });
    }
    return map;
  }, [scene.nodes]);

  const edgeGeoms = useMemo<EdgeGeom[]>(() => {
    const out: EdgeGeom[] = [];
    for (const edge of scene.edges) {
      const a = nodePositions.get(edge.from);
      const b = nodePositions.get(edge.to);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const startPad = 36;
      const endPad = 38;
      const x1 = a.x + ux * startPad;
      const y1 = a.y + uy * startPad;
      const x2 = b.x - ux * endPad;
      const y2 = b.y - uy * endPad;
      const curveFactor = edge.curve ?? (Math.abs(dy) < 40 ? -0.14 : 0.08);
      const nx = -uy;
      const ny = ux;
      const offset = dist * curveFactor;
      const cx = (x1 + x2) / 2 + nx * offset;
      const cy = (y1 + y2) / 2 + ny * offset;
      const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
      const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
      const particleCount = !edge.active
        ? 0
        : edge.intensity === 'high'
          ? 3
          : edge.intensity === 'low'
            ? 1
            : 2;
      out.push({
        edge,
        x1,
        y1,
        cx,
        cy,
        x2,
        y2,
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        midX,
        midY,
        color: edgeColor(edge.kind, isDark),
        particleCount,
      });
    }
    return out;
  }, [scene.edges, nodePositions, isDark]);

  // Smooth rAF particle animation along quadratic Beziers (zero React re-renders per frame)
  const particleRefs = useRef<Map<string, SVGCircleElement>>(new Map());
  const progressRef = useRef(0);
  const playingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const geomsRef = useRef(edgeGeoms);
  playingRef.current = isPlaying;
  speedRef.current = speed;
  geomsRef.current = edgeGeoms;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.06, (ts - lastTs) / 1000);
      lastTs = ts;
      if (playingRef.current) {
        progressRef.current = (progressRef.current + dt * 0.42 * speedRef.current) % 1000;
      }
      const baseT = progressRef.current;
      for (const g of geomsRef.current) {
        if (g.particleCount === 0) continue;
        const rate = g.edge.intensity === 'high' ? 1.35 : g.edge.intensity === 'low' ? 0.65 : 1;
        for (let k = 0; k < g.particleCount; k++) {
          const el = particleRefs.current.get(`${g.edge.id}:${k}`);
          if (!el) continue;
          const t = (baseT * rate + k / g.particleCount) % 1;
          const omt = 1 - t;
          const px = omt * omt * g.x1 + 2 * omt * t * g.cx + t * t * g.x2;
          const py = omt * omt * g.y1 + 2 * omt * t * g.cy + t * t * g.y2;
          el.setAttribute('cx', px.toFixed(1));
          el.setAttribute('cy', py.toFixed(1));
          const fade = Math.sin(t * Math.PI);
          el.setAttribute('opacity', (0.35 + 0.65 * fade).toFixed(2));
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if ((e.target as HTMLElement).closest('[role="button"]')) return;
    dragRef.current = { dragging: true, startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const limit = 260 * (zoom - 1);
    setPan({
      x: Math.max(-limit, Math.min(limit, dragRef.current.origX + dx)),
      y: Math.max(-limit * 0.6, Math.min(limit * 0.6, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.dragging) {
      dragRef.current.dragging = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.15 : 0.15;
    onZoomChange(Math.max(0.65, Math.min(2.2, Number((zoom + delta).toFixed(2)))));
  };

  const flowDur = `${Math.max(0.35, 1.5 / Math.max(0.25, speed)).toFixed(2)}s`;

  return (
    <div
      className={`relative w-full overflow-hidden select-none bg-slate-100 dark:bg-[#080e1a] ${
        zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      onClick={() => onSelectNode(null)}
    >
      <div
        className="w-full aspect-[1000/540] min-h-[340px] sm:min-h-[420px] lg:min-h-[465px] transition-transform duration-150 ease-out"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.svg
            key={scene.id}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="w-full h-full block"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="img"
            aria-label={`Animated mechanism of action diagram: ${scene.title}`}
          >
            <defs>
              {['cobalt', 'cyan', 'emerald', 'amber', 'rose'].map((k) => {
                const c =
                  k === 'cobalt'
                    ? isDark ? '#60a5fa' : '#2563eb'
                    : k === 'cyan'
                      ? isDark ? '#22d3ee' : '#0891b2'
                      : k === 'emerald'
                        ? isDark ? '#34d399' : '#059669'
                        : k === 'amber'
                          ? isDark ? '#fbbf24' : '#d97706'
                          : isDark ? '#fb7185' : '#e11d48';
                return (
                  <React.Fragment key={k}>
                    <marker id={`pm-arrow-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={c} />
                    </marker>
                    <marker id={`pm-tbar-${k}`} viewBox="0 0 10 12" refX="6" refY="6" markerWidth="7" markerHeight="8" orient="auto">
                      <line x1="6" y1="1" x2="6" y2="11" stroke={c} strokeWidth="2.8" strokeLinecap="round" />
                    </marker>
                  </React.Fragment>
                );
              })}
            </defs>

            <StageBackdrop template={scene.stageTemplate} compartments={scene.compartments} isDark={isDark} />

            {/* Pathway edges */}
            <g>
              {edgeGeoms.map((g) => {
                const markerKey =
                  g.edge.kind === 'inhibit' || g.edge.kind === 'adr_branch'
                    ? 'rose'
                    : g.edge.kind === 'bind' || g.edge.kind === 'transport'
                      ? 'cyan'
                      : g.edge.kind === 'release' || g.edge.kind === 'diffusion'
                        ? 'emerald'
                        : g.edge.kind === 'feedback'
                          ? 'amber'
                          : 'cobalt';
                const isEmphasized =
                  g.edge.stepIndex === undefined || g.edge.stepIndex <= activeStepIndex;
                const opacity = !g.edge.active ? 0.35 : isEmphasized ? 0.92 : 0.42;
                const markerEnd =
                  g.edge.kind === 'inhibit'
                    ? `url(#pm-tbar-${markerKey})`
                    : `url(#pm-arrow-${markerKey})`;

                return (
                  <g key={g.edge.id} opacity={opacity} className="transition-opacity duration-200">
                    {/* Soft backing track */}
                    <path d={g.d} fill="none" stroke={g.color} strokeOpacity={0.2} strokeWidth="5.5" strokeLinecap="round" />
                    {/* Primary pathway stroke */}
                    <path
                      d={g.d}
                      fill="none"
                      stroke={g.color}
                      strokeWidth={g.edge.intensity === 'high' ? 2.6 : 2}
                      strokeDasharray={g.edge.active && g.edge.kind !== 'inhibit' ? '10 8' : g.edge.kind === 'inhibit' ? '5 4' : undefined}
                      className={isPlaying && g.edge.active && g.edge.kind !== 'inhibit' ? 'pm-edge-flow' : ''}
                      style={{ ['--pm-flow-dur' as string]: flowDur }}
                      markerEnd={markerEnd}
                    />
                    {/* Animated flowing signal particles */}
                    {Array.from({ length: g.particleCount }, (_, k) => (
                      <circle
                        key={k}
                        ref={(el) => {
                          const key = `${g.edge.id}:${k}`;
                          if (el) particleRefs.current.set(key, el);
                          else particleRefs.current.delete(key);
                        }}
                        cx={g.midX}
                        cy={g.midY}
                        r={g.edge.kind === 'transport' ? 4 : 3.4}
                        fill={g.color}
                        stroke={isDark ? '#070b14' : '#ffffff'}
                        strokeWidth="1"
                      />
                    ))}
                    {/* Clean edge label */}
                    {showLabels && g.edge.label && (
                      <g transform={`translate(${g.midX}, ${g.midY - 8})`} pointerEvents="none">
                        <rect
                          x={-Math.max(28, g.edge.label.length * 3.5 + 8)}
                          y="-9"
                          width={Math.max(56, g.edge.label.length * 7 + 16)}
                          height="16"
                          rx="3"
                          fill={isDark ? 'rgba(7, 11, 20, 0.88)' : 'rgba(255, 255, 255, 0.94)'}
                          stroke={g.color}
                          strokeOpacity={0.35}
                          strokeWidth="0.7"
                        />
                        <text
                          x="0"
                          y="2"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="500"
                          fontFamily="IBM Plex Mono, monospace"
                          fill={g.color}
                        >
                          {g.edge.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Interactive molecular nodes */}
            <g>
              {scene.nodes.map((node) => {
                const pos = nodePositions.get(node.id);
                if (!pos) return null;
                return (
                  <MoleculeNode
                    key={node.id}
                    node={node}
                    cx={pos.x}
                    cy={pos.y}
                    selected={selectedNodeId === node.id}
                    showLabels={showLabels}
                    isDark={isDark}
                    isPlaying={isPlaying}
                    onSelect={(n) => onSelectNode(n)}
                  />
                );
              })}
            </g>
          </motion.svg>
        </AnimatePresence>
      </div>

      {/* Live subtitle overlay strip pinned at bottom */}
      {showSubtitles && subtitleText && (
        <div
          className="absolute inset-x-3 bottom-3 pointer-events-none flex justify-center"
          aria-live="polite"
        >
          <div className="max-w-2xl px-4 py-2 rounded-md bg-slate-950/88 text-slate-100 border border-slate-700/70 text-xs sm:text-sm leading-snug text-center">
            {subtitleText}
          </div>
        </div>
      )}
    </div>
  );
};
