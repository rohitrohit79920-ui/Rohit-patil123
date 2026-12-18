import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Subtitles,
  Tag,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  Maximize2,
  AlertTriangle,
  Box,
  GitBranch,
  Layers,
} from 'lucide-react';
import type { DrugRecord, ExplanationLevel, SceneNode, StoryboardScene } from '../../types/pharmacology';
import { MoaStage2D } from './MoaStage2D';
import { PathwayFlowchart } from './PathwayFlowchart';
import { MolecularViewer3D } from './MolecularViewer3D';

type StageMode = '2d' | 'flowchart' | '3d';

interface MoaStudioProps {
  drug: DrugRecord;
  level: ExplanationLevel;
  onLevelChange: (level: ExplanationLevel) => void;
  isDark: boolean;
  requestedSceneId?: string | null;
  onConsumeRequestedScene?: () => void;
}

const SPEEDS = [0.25, 0.5, 1, 1.5, 2];

const STATE_LABEL: Record<SceneNode['state'], { glyph: string; text: string; tone: string }> = {
  normal: { glyph: '●', text: 'Normal', tone: 'text-slate-600 dark:text-slate-300' },
  hyperactive: { glyph: '▲', text: 'Hyperactive', tone: 'text-amber-600 dark:text-amber-400' },
  blocked: { glyph: '×', text: 'Blocked', tone: 'text-rose-600 dark:text-rose-400' },
  activated: { glyph: '●', text: 'Activated', tone: 'text-emerald-600 dark:text-emerald-400' },
  inhibited: { glyph: '×', text: 'Inhibited', tone: 'text-rose-600 dark:text-rose-400' },
  damaged: { glyph: '▲', text: 'Injured / Risk', tone: 'text-rose-600 dark:text-rose-400' },
  restored: { glyph: '✓', text: 'Restored', tone: 'text-emerald-600 dark:text-emerald-400' },
  entering: { glyph: '→', text: 'Entering', tone: 'text-cyan-700 dark:text-cyan-400' },
  elevated: { glyph: '▲', text: 'Elevated', tone: 'text-amber-600 dark:text-amber-400' },
  reduced: { glyph: '▼', text: 'Reduced', tone: 'text-cyan-700 dark:text-cyan-400' },
};

export const MoaStudio: React.FC<MoaStudioProps> = ({
  drug,
  level,
  onLevelChange,
  isDark,
  requestedSceneId,
  onConsumeRequestedScene,
}) => {
  const allScenes = useMemo<StoryboardScene[]>(
    () => [...drug.storyboardData.scenes, ...drug.storyboardData.adrScenes],
    [drug.storyboardData],
  );
  const coreScenes = drug.storyboardData.scenes;
  const adrScenes = drug.storyboardData.adrScenes;

  const [activeIndex, setActiveIndex] = useState(0);
  const [stageMode, setStageMode] = useState<StageMode>('3d');
  const [isPlaying, setIsPlaying] = useState(true);
  const [stepMode, setStepMode] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [showLabels, setShowLabels] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [narrationOn, setNarrationOn] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [elapsedInScene, setElapsedInScene] = useState(0);
  const [selectedNode, setSelectedNode] = useState<SceneNode | null>(null);
  const [inspected3d, setInspected3d] = useState<{ title: string; subtitle: string; detail: string } | null>(null);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const activeScene = allScenes[activeIndex] ?? coreScenes[0];
  const stepCount = Math.max(1, activeScene?.keySteps?.length || 1);

  // Reset when drug changes
  useEffect(() => {
    setActiveIndex(0);
    setActiveStepIndex(0);
    setElapsedInScene(0);
    setSelectedNode(null);
    setInspected3d(null);
    setZoom(1);
    setIsPlaying(true);
    if (speechSupported) window.speechSynthesis.cancel();
  }, [drug.slug, speechSupported]);

  // Honor external request (e.g. "Watch ADR Animation" button from ADR tab)
  useEffect(() => {
    if (!requestedSceneId) return;
    const idx = allScenes.findIndex((s) => s.id === requestedSceneId || s.relatedAdrId === requestedSceneId);
    if (idx >= 0) {
      setActiveIndex(idx);
      setActiveStepIndex(0);
      setElapsedInScene(0);
      setStageMode((m) => (m === 'flowchart' ? '3d' : m));
      setSelectedNode(null);
      setIsPlaying(true);
    }
    onConsumeRequestedScene?.();
  }, [requestedSceneId, allScenes, onConsumeRequestedScene]);

  const selectSceneIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(allScenes.length - 1, idx));
      setActiveIndex(clamped);
      setActiveStepIndex(0);
      setElapsedInScene(0);
      setSelectedNode(null);
      setInspected3d(null);
    },
    [allScenes.length],
  );

  // Playback timer driving step-beats and scene progression
  const durationRef = useRef(activeScene?.durationSec || 6.5);
  durationRef.current = activeScene?.durationSec || 6.5;

  useEffect(() => {
    if (!isPlaying || !activeScene) return;
    const intervalMs = 100;
    const id = window.setInterval(() => {
      setElapsedInScene((prev) => {
        const next = prev + (intervalMs / 1000) * speed;
        const dur = durationRef.current;
        const ratio = Math.min(1, next / dur);
        const computedStep = Math.min(stepCount - 1, Math.floor(ratio * stepCount));
        setActiveStepIndex(computedStep);

        if (next >= dur) {
          if (stepMode) {
            setIsPlaying(false);
            return dur;
          }
          if (activeIndex < allScenes.length - 1) {
            setActiveIndex((cur) => cur + 1);
            setActiveStepIndex(0);
            setSelectedNode(null);
            return 0;
          }
          setIsPlaying(false);
          return dur;
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, speed, stepMode, activeIndex, allScenes.length, stepCount, activeScene]);

  // Web Speech API narration synced with scene, depth level, and speed
  useEffect(() => {
    if (!speechSupported || !activeScene) return;
    window.speechSynthesis.cancel();
    if (!narrationOn) return;
    const script = activeScene.narration?.[level] || activeScene.subtitle;
    if (!script) return;
    const utterance = new SpeechSynthesisUtterance(`${activeScene.title}. ${script}`);
    utterance.rate = Math.max(0.55, Math.min(1.85, speed));
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [narrationOn, activeScene?.id, level, speed, speechSupported]);

  if (!activeScene) return null;

  const progressPct = Math.min(100, (elapsedInScene / Math.max(1, activeScene.durationSec)) * 100);
  const currentNarration = activeScene.narration?.[level] || activeScene.subtitle;

  const handleReplay = () => {
    setElapsedInScene(0);
    setActiveStepIndex(0);
    setIsPlaying(true);
    if (narrationOn && speechSupported) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(`${activeScene.title}. ${currentNarration}`);
      u.rate = Math.max(0.55, Math.min(1.85, speed));
      window.speechSynthesis.speak(u);
    }
  };

  return (
    <section id="moa-studio" aria-label="Interactive Mechanism of Action Animation Studio" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left / Main Interactive Stage (8 cols) */}
        <div className="lg:col-span-8 flex flex-col border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-[#0d1424]">
          {/* Stage Top Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0b1220]">
            {/* View Mode Segmented Control */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/75 dark:bg-slate-900">
              {(
                [
                  { id: '3d', label: '3D CGI Stage', icon: Box },
                  { id: '2d', label: '2D Cellular Stage', icon: Layers },
                  { id: 'flowchart', label: 'Flowchart', icon: GitBranch },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = stageMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStageMode(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-500 ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Stage Utility Controls */}
            <div className="flex items-center gap-1.5">
              {stageMode !== 'flowchart' && (
                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  aria-pressed={showLabels}
                  title="Toggle molecular labels"
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    showLabels
                      ? 'border-cyan-500/50 text-cyan-800 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/30'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Labels</span>
                </button>
              )}
              {stageMode === '2d' && (
                <div className="flex items-center border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                    aria-label="Zoom out"
                    className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                    aria-label="Zoom in"
                    className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  {zoom !== 1 && (
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      aria-label="Reset zoom"
                      className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-l border-slate-200 dark:border-slate-800"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
              <span className="ml-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {String(activeIndex + 1).padStart(2, '0')} / {String(allScenes.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          {/* Active Stage Viewport */}
          <div className="flex-1">
            {stageMode === '2d' && (
              <MoaStage2D
                scene={activeScene}
                isPlaying={isPlaying}
                speed={speed}
                zoom={zoom}
                showLabels={showLabels}
                showSubtitles={showSubtitles}
                subtitleText={activeScene.subtitle}
                activeStepIndex={activeStepIndex}
                selectedNodeId={selectedNode?.id ?? null}
                isDark={isDark}
                onSelectNode={(n) => {
                  setSelectedNode(n);
                  setInspected3d(null);
                }}
                onZoomChange={setZoom}
              />
            )}
            {stageMode === 'flowchart' && (
              <PathwayFlowchart
                nodes={drug.profileData.flowchart}
                activeSceneNumber={activeScene.sceneNumber}
                onJumpToScene={(num) => {
                  const idx = coreScenes.findIndex((s) => s.sceneNumber === num);
                  selectSceneIndex(idx >= 0 ? idx : 0);
                  setStageMode('3d');
                }}
              />
            )}
            {stageMode === '3d' && (
              <MolecularViewer3D
                config={drug.storyboardData.threeD}
                scene={activeScene}
                drugName={drug.genericName}
                drugClass={drug.drugClass}
                isPlaying={isPlaying}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                speed={speed}
                onSpeedChange={setSpeed}
                showLabels={showLabels}
                onToggleLabels={() => setShowLabels((v) => !v)}
                showSubtitles={showSubtitles}
                subtitleText={activeScene.subtitle}
                isDark={isDark}
                onInspect={(info) => {
                  setInspected3d(info);
                  setSelectedNode(null);
                }}
              />
            )}
          </div>

          {/* Slim progress rule */}
          <div className="h-1 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
            <div
              className="h-full bg-cyan-500 transition-[width] duration-100 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Playback Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0b1220]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectSceneIndex(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Previous scene"
                className="p-2 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-blue-700 hover:bg-blue-600 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={handleReplay}
                aria-label="Replay scene"
                title="Replay scene"
                className="p-2 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => selectSceneIndex(activeIndex + 1)}
                disabled={activeIndex >= allScenes.length - 1}
                aria-label="Next scene"
                className="p-2 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setStepMode((s) => !s)}
                aria-pressed={stepMode}
                title="Step-by-step mode pauses at the end of each scene"
                className={`ml-1 flex items-center gap-1 px-2.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  stepMode
                    ? 'border-blue-500/60 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <StepForward className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Step mode</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Speed Selector */}
              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/75 dark:bg-slate-900" role="group" aria-label="Animation speed">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded transition-colors whitespace-nowrap ${
                      speed === s
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowSubtitles((v) => !v)}
                aria-pressed={showSubtitles}
                aria-label="Toggle subtitles"
                title="Subtitles"
                className={`p-2 rounded-md border transition-colors ${
                  showSubtitles
                    ? 'border-cyan-500/50 text-cyan-800 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/30'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Subtitles className="w-4 h-4" />
              </button>

              {speechSupported && (
                <button
                  type="button"
                  onClick={() => setNarrationOn((v) => !v)}
                  aria-pressed={narrationOn}
                  title={narrationOn ? 'Mute voice narration' : 'Enable voice narration'}
                  className={`flex items-center gap-1 px-2.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    narrationOn
                      ? 'border-cyan-500/60 text-cyan-800 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/30'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {narrationOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{narrationOn ? 'Narrating' : 'Narrate'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Synchronized Concept & Inspector Deck (4 cols) */}
        <aside className="lg:col-span-4 flex flex-col border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1424] overflow-hidden">
          {/* Explanation Depth Selector */}
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0b1220] flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">Depth</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/75 dark:bg-slate-900">
              {(
                [
                  { id: 'simple', label: 'Simple' },
                  { id: 'bpharm', label: 'B.Pharm' },
                  { id: 'advanced', label: 'Advanced' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onLevelChange(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    level === opt.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pm-scroll p-5 space-y-5 max-h-[600px]">
            {/* Scene Explanation */}
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span className="font-mono tabular-nums text-cyan-700 dark:text-cyan-400">
                  {activeScene.key === 'adr_detail' ? 'ADR Animation' : `Scene ${String(activeScene.sceneNumber).padStart(2, '0')}`}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{activeScene.location}</span>
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug mb-2.5">
                {activeScene.title}
              </h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {currentNarration}
              </p>
            </div>

            {/* Step-by-Step Beats */}
            {activeScene.keySteps.length > 0 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                  Step-by-step sequence
                </h3>
                <ol className="space-y-1.5">
                  {activeScene.keySteps.map((step, i) => {
                    const isCurrent = i === activeStepIndex;
                    return (
                      <li key={i}>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveStepIndex(i);
                            setElapsedInScene((i / stepCount) * activeScene.durationSec);
                          }}
                          className={`w-full text-left flex items-start gap-2.5 px-2.5 py-1.5 rounded-md text-xs leading-relaxed transition-colors ${
                            isCurrent
                              ? 'bg-blue-50 dark:bg-blue-950/40 text-slate-900 dark:text-slate-100 font-medium'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span
                            className={`font-mono tabular-nums shrink-0 mt-0.5 ${
                              isCurrent ? 'text-blue-700 dark:text-cyan-400 font-semibold' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span>{step}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {/* Selected Molecule Inspector */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Molecule inspector
                </h3>
                {(selectedNode || inspected3d) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNode(null);
                      setInspected3d(null);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Clear
                  </button>
                )}
              </div>

              {selectedNode ? (
                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {selectedNode.label}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className={`font-medium ${STATE_LABEL[selectedNode.state].tone}`}>
                      {STATE_LABEL[selectedNode.state].glyph} {STATE_LABEL[selectedNode.state].text}
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">
                    {selectedNode.role}
                    {selectedNode.compartment ? ` · ${selectedNode.compartment}` : ''}
                    {selectedNode.valueText ? ` · ${selectedNode.valueText}` : ''}
                  </p>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                    {selectedNode.mechanismDetail}
                  </p>
                </div>
              ) : inspected3d ? (
                <div className="space-y-1.5 text-xs">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{inspected3d.title}</div>
                  <p className="text-cyan-700 dark:text-cyan-400 font-medium">{inspected3d.subtitle}</p>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{inspected3d.detail}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Click any receptor, enzyme, ion, or drug molecule on the stage to inspect its role and pharmacological state.
                </p>
              )}
            </div>

            {/* Evidence Note */}
            <p className="pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {activeScene.evidenceNote}
            </p>
          </div>
        </aside>
      </div>

      {/* 7-Scene Chapter Timeline + Dedicated ADR Animation Selector */}
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2" role="tablist" aria-label="MOA animation scenes">
          {coreScenes.map((s, idx) => {
            const active = activeIndex === idx;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectSceneIndex(idx)}
                className={`text-left px-3 py-2.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-cyan-500 ${
                  active
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white dark:bg-[#0d1424] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-cyan-500/60'
                }`}
              >
                <div className={`text-[11px] font-mono tabular-nums ${active ? 'text-cyan-200' : 'text-slate-400 dark:text-slate-500'}`}>
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <div className="text-xs font-semibold truncate">{s.shortLabel}</div>
              </button>
            );
          })}
        </div>

        {adrScenes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 mr-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Dedicated ADR animations
            </span>
            {adrScenes.map((adrScene, offset) => {
              const idx = coreScenes.length + offset;
              const active = activeIndex === idx;
              return (
                <button
                  key={adrScene.id}
                  type="button"
                  onClick={() => {
                    selectSceneIndex(idx);
                    setStageMode((m) => (m === 'flowchart' ? '3d' : m));
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white dark:bg-[#0d1424] text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:border-rose-500'
                  }`}
                >
                  {adrScene.shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
