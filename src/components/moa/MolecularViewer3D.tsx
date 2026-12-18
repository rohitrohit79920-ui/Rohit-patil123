import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, Tag } from 'lucide-react';
import type { StoryboardScene, ThreeDConfig } from '../../types/pharmacology';
import {
  attachBilayerWaveShader,
  createBackdropDomeMaterial,
  createBokehMaterial,
  createBokehTexture,
  createElectricArcMaterial,
  createFresnelGlassMaterial,
  createGlowSpriteTexture,
  createInnerGlassBackMaterial,
  createLigandAuraMaterial,
  createRibbonMaterial,
  createWireframeOverlayMaterial,
  type BilayerShaderUniforms,
} from './three/shaders';
import {
  buildAmbientBokeh,
  buildAntibodyGroup,
  buildCurvedBilayer,
  buildLigandComplex,
  buildProteinAssembly,
  buildSignalingSystem,
  isAntibodyDrug,
  type GeometryTracker,
} from './three/geometry';

export type Viewer3DMode = 'ribbon_glass' | 'ribbon_only' | 'wireframe';
export type ConformationMode = 'auto' | 'unfold' | 'rigid';

interface MolecularViewer3DProps {
  config: ThreeDConfig;
  scene: StoryboardScene;
  drugName?: string;
  drugClass?: string;
  isPlaying: boolean;
  onTogglePlay?: () => void;
  speed: number;
  onSpeedChange?: (speed: number) => void;
  showLabels?: boolean;
  onToggleLabels?: () => void;
  showSubtitles?: boolean;
  subtitleText?: string;
  isDark: boolean;
  onInspect: (info: { title: string; subtitle: string; detail: string }) => void;
}

type CalloutId = 'ligand' | 'pocket' | 'downstream' | 'target' | 'membrane';

interface CalloutMeta {
  id: CalloutId;
  side: 'left' | 'right';
  title: string;
  subtitle: string;
  accent: 'cyan' | 'lime' | 'emerald' | 'amber' | 'rose' | 'sand';
  visible: boolean;
}

// Reusable scratch objects (zero per-frame GC allocations)
const _vAnchor = new THREE.Vector3();
const _vProj = new THREE.Vector3();
const _vPocketWorld = new THREE.Vector3();
const _vTarget = new THREE.Vector3();
const _vTemp = new THREE.Vector3();
const _cTmp = new THREE.Color();

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function resolveEffectiveConformation(
  mode: ConformationMode,
  scene: StoryboardScene,
): 'native' | 'unfold' | 'rigid' {
  if (mode === 'unfold' || mode === 'rigid') return mode;
  const hay = `${scene.title} ${scene.subtitle} ${scene.shortLabel}`;
  if (/unfold|misfold|instabil|denatur/i.test(hay)) return 'unfold';
  if (/mutat|rigid|locked/i.test(hay)) return 'rigid';
  return 'native';
}

function getCameraPose(
  sceneKey: StoryboardScene['key'],
  viewMode: Viewer3DMode,
  conform: 'native' | 'unfold' | 'rigid',
  architecture: ThreeDConfig['architecture'],
  isAntibody: boolean,
): { pos: [number, number, number]; target: [number, number, number] } {
  const archZoom = architecture === 'enzyme_dimer' ? 1.08 : 1.0;

  if (viewMode === 'wireframe') {
    return {
      pos: [2.4 * archZoom, 2.35, 5.45 * archZoom],
      target: [0, 0.55, 0],
    };
  }
  if (conform === 'rigid') {
    return {
      pos: [2.2 * archZoom, 1.35, 6.4 * archZoom],
      target: [0, 0.05, 0],
    };
  }
  if (conform === 'unfold') {
    return {
      pos: [1.9 * archZoom, 1.9, 7.3 * archZoom],
      target: [0, 0.1, 0],
    };
  }
  if (isAntibody && (sceneKey === 'drug_administration' || sceneKey === 'drug_target_interaction')) {
    return {
      pos: [1.9 * archZoom, 3.3, 7.4 * archZoom],
      target: [0, 1.15, 0],
    };
  }

  switch (sceneKey) {
    case 'drug_administration':
      return { pos: [1.65 * archZoom, 3.65, 7.5 * archZoom], target: [0, 0.72, 0] };
    case 'drug_target_interaction':
      return { pos: [2.15 * archZoom, 2.55, 5.4 * archZoom], target: [0, 0.62, 0] };
    case 'molecular_mechanism':
      return { pos: [2.45 * archZoom, -0.85, 7.25 * archZoom], target: [0, -0.68, 0] };
    case 'pharmacological_effect':
      return { pos: [-1.85 * archZoom, 1.65, 7.1 * archZoom], target: [0, -0.15, 0] };
    case 'adr_overview':
    case 'adr_detail':
      return { pos: [-2.35 * archZoom, 2.15, 6.35 * archZoom], target: [0, 0.25, 0] };
    case 'pathophysiology':
      return { pos: [1.55 * archZoom, 1.85, 6.85 * archZoom], target: [0, 0.1, 0] };
    case 'normal_physiology':
    default:
      return { pos: [1.1 * archZoom, 2.15, 7.45 * archZoom], target: [0, 0.12, 0] };
  }
}

const ACCENT_DOT: Record<CalloutMeta['accent'], string> = {
  cyan: 'bg-cyan-300',
  lime: 'bg-lime-300',
  emerald: 'bg-emerald-300',
  amber: 'bg-amber-300',
  rose: 'bg-rose-400',
  sand: 'bg-amber-100',
};

const VIEW_MODES: ReadonlyArray<{ id: Viewer3DMode; label: string; shortLabel: string }> = [
  { id: 'ribbon_glass', label: 'Ribbon + Glass', shortLabel: 'Glass' },
  { id: 'ribbon_only', label: 'Ribbon Only', shortLabel: 'Ribbon' },
  { id: 'wireframe', label: 'Wireframe Mesh', shortLabel: 'Mesh' },
];

const CONFORM_MODES: ReadonlyArray<{ id: ConformationMode; label: string }> = [
  { id: 'auto', label: 'Native' },
  { id: 'unfold', label: 'Unfold' },
  { id: 'rigid', label: 'Rigid' },
];

export const MolecularViewer3D: React.FC<MolecularViewer3DProps> = ({
  config,
  scene,
  drugName,
  drugClass,
  isPlaying,
  onTogglePlay,
  speed,
  onSpeedChange,
  showLabels: showLabelsProp,
  onToggleLabels,
  showSubtitles = false,
  subtitleText,
  isDark,
  onInspect,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [viewMode, setViewMode] = useState<Viewer3DMode>('ribbon_glass');
  const [conformMode, setConformMode] = useState<ConformationMode>('auto');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [localLabels, setLocalLabels] = useState(true);

  const showLabels = showLabelsProp ?? localLabels;
  const isAntibody = useMemo(
    () => isAntibodyDrug(config, drugName, drugClass),
    [config, drugName, drugClass],
  );
  const effectiveConform = resolveEffectiveConformation(conformMode, scene);
  const isApproaching = !scene.ligandDocked && scene.key === 'drug_administration';

  // DOM refs for zero-re-render 3D-projected callouts & SVG leader lines
  const badgeRefs = useRef<Record<CalloutId, HTMLButtonElement | null>>({
    ligand: null,
    pocket: null,
    downstream: null,
    target: null,
    membrane: null,
  });
  const lineRefs = useRef<Record<CalloutId, SVGPolylineElement | null>>({
    ligand: null,
    pocket: null,
    downstream: null,
    target: null,
    membrane: null,
  });
  const dotRefs = useRef<Record<CalloutId, SVGCircleElement | null>>({
    ligand: null,
    pocket: null,
    downstream: null,
    target: null,
    membrane: null,
  });
  const ringRefs = useRef<Record<CalloutId, SVGCircleElement | null>>({
    ligand: null,
    pocket: null,
    downstream: null,
    target: null,
    membrane: null,
  });
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Camera transition state triggered cleanly via effect
  const camTransRef = useRef<{
    active: boolean;
    t: number;
    duration: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
  }>({
    active: false,
    t: 0,
    duration: 1.0,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });
  const requestCameraRef = useRef<
    ((pos: [number, number, number], target: [number, number, number], duration?: number) => void) | null
  >(null);

  const callouts = useMemo<CalloutMeta[]>(() => {
    const docked = Boolean(scene.ligandDocked);
    const rs = scene.receptorState3d || 'resting';
    const isOffTarget = rs === 'off_target';
    const isBlocked = rs === 'blocked' || rs === 'inhibited';

    const downstreamTitle =
      effectiveConform === 'rigid'
        ? 'Point-Mutation Anchor'
        : effectiveConform === 'unfold'
          ? 'Unfolded Helices'
          : isOffTarget
            ? 'Off-Target Cascade'
            : 'Downstream Signaling';

    const downstreamSub =
      effectiveConform === 'rigid'
        ? 'Locked Conformation'
        : effectiveConform === 'unfold'
          ? 'Structural Instability'
          : isBlocked
            ? 'Pathway Attenuated'
            : rs === 'activated' || rs === 'hyperactive'
              ? 'Active G-Protein Pulse'
              : 'Intracellular Effector';

    return [
      {
        id: 'ligand',
        side: 'left',
        title: config.ligandLabel,
        subtitle: isAntibody
          ? docked
            ? 'IgG Bound to Loop'
            : 'IgG Monoclonal Antibody'
          : docked
            ? 'Docked Ligand'
            : isApproaching
              ? 'Approaching Drug'
              : 'Free Drug Molecule',
        accent: isAntibody ? 'lime' : 'cyan',
        visible: true,
      },
      {
        id: 'pocket',
        side: 'left',
        title: config.bindingSiteLabel,
        subtitle:
          viewMode === 'wireframe'
            ? docked
              ? 'In-Silico Fit · Bound'
              : 'Active Docking Cavity'
            : docked
              ? isOffTarget
                ? 'Off-Target Pocket'
                : 'Active Pocket · Bound'
              : 'Binding Pocket',
        accent: isOffTarget ? 'rose' : docked || viewMode === 'wireframe' ? 'emerald' : 'amber',
        visible: true,
      },
      {
        id: 'downstream',
        side: 'left',
        title: downstreamTitle,
        subtitle: downstreamSub,
        accent:
          effectiveConform === 'rigid' || isOffTarget
            ? 'rose'
            : effectiveConform === 'unfold'
              ? 'amber'
              : 'cyan',
        visible:
          effectiveConform !== 'native' ||
          config.membranePresent ||
          config.architecture === 'gpcr_7tm' ||
          rs === 'activated' ||
          rs === 'hyperactive' ||
          isOffTarget,
      },
      {
        id: 'target',
        side: 'right',
        title: config.targetLabel,
        subtitle:
          viewMode === 'ribbon_only'
            ? 'α-Helix Ribbon Bundle'
            : viewMode === 'wireframe'
              ? 'Molecular Surface Mesh'
              : 'α-Helix + Glass Surface',
        accent: 'amber',
        visible: true,
      },
      {
        id: 'membrane',
        side: 'right',
        title: 'Phospholipid Bilayer',
        subtitle: 'Hydrophilic / Hydrophobic',
        accent: 'sand',
        visible: config.membranePresent,
      },
    ];
  }, [config, scene.ligandDocked, scene.receptorState3d, isAntibody, isApproaching, viewMode, effectiveConform]);

  const calloutVisibleRef = useRef<Record<CalloutId, boolean>>({
    ligand: true,
    pocket: true,
    downstream: true,
    target: true,
    membrane: true,
  });
  for (const c of callouts) {
    calloutVisibleRef.current[c.id] = c.visible;
  }

  const stateRef = useRef({
    docked: Boolean(scene.ligandDocked),
    approaching: isApproaching,
    sceneKey: scene.key,
    receptorState: scene.receptorState3d || 'resting',
    isPlaying,
    speed,
    isDark,
    viewMode,
    effectiveConform,
    showLabels,
    isAntibody,
    config,
    onInspect,
  });

  stateRef.current = {
    docked: Boolean(scene.ligandDocked),
    approaching: isApproaching,
    sceneKey: scene.key,
    receptorState: scene.receptorState3d || 'resting',
    isPlaying,
    speed,
    isDark,
    viewMode,
    effectiveConform,
    showLabels,
    isAntibody,
    config,
    onInspect,
  };

  // Keyboard shortcut: H collapses/expands the floating bottom control dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'h' && e.key !== 'H') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      setDockCollapsed((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Reset structural-state override when switching to a different drug
  useEffect(() => {
    setConformMode('auto');
  }, [drugName]);

  // Trigger smooth interpolated camera transition on scene, view mode, or conformation change
  const prevPoseKeyRef = useRef<string>('');
  useEffect(() => {
    const poseKey = `${scene.key}|${viewMode}|${effectiveConform}|${config.architecture}|${isAntibody}`;
    if (prevPoseKeyRef.current === poseKey) return;
    const isInitial = prevPoseKeyRef.current === '';
    prevPoseKeyRef.current = poseKey;
    if (isInitial) return;
    const pose = getCameraPose(scene.key, viewMode, effectiveConform, config.architecture, isAntibody);
    requestCameraRef.current?.(pose.pos, pose.target, 1.05);
  }, [scene.key, viewMode, effectiveConform, config.architecture, isAntibody]);

  // Helper to populate Molecule Inspector from raycast or callout click
  const inspectPart = (part: CalloutId) => {
    const cfg = stateRef.current.config;
    const rs = stateRef.current.receptorState;
    const docked = stateRef.current.docked;
    const conf = stateRef.current.effectiveConform;
    if (part === 'ligand') {
      stateRef.current.onInspect({
        title: cfg.ligandLabel,
        subtitle: stateRef.current.isAntibody
          ? docked
            ? 'Monoclonal antibody bound to extracellular loop'
            : 'Y-shaped IgG antibody approaching target'
          : docked
            ? 'Docked in active binding pocket'
            : 'Free drug molecule in extracellular space',
        detail: `Engages ${cfg.bindingSiteLabel} on ${cfg.targetLabel} to modulate downstream pharmacology.`,
      });
    } else if (part === 'pocket') {
      stateRef.current.onInspect({
        title: cfg.bindingSiteLabel,
        subtitle: docked ? (rs === 'off_target' ? 'Off-target engagement' : 'Occupied active pocket') : 'Accessible binding cavity',
        detail:
          rs === 'off_target'
            ? cfg.offTargetNote
            : `Concave orthosteric/catalytic cleft carved into ${cfg.targetLabel}. Switch to Wireframe Mesh to inspect the in-silico docking envelope.`,
      });
    } else if (part === 'membrane') {
      stateRef.current.onInspect({
        title: 'Phospholipid Bilayer',
        subtitle: 'Fluid-mosaic plasma membrane',
        detail: `Amphipathic cream phosphate head groups face the aqueous extracellular and intracellular compartments while paired wavy fatty-acid tails stabilize ${cfg.targetLabel}.`,
      });
    } else if (part === 'downstream') {
      stateRef.current.onInspect({
        title:
          conf === 'rigid'
            ? 'Point-Mutation Anchors'
            : conf === 'unfold'
              ? 'Helical Instability State'
              : 'Intracellular Signaling Effector',
        subtitle:
          conf === 'rigid'
            ? 'Rigidly locked receptor state'
            : conf === 'unfold'
              ? 'Relaxed / tangled secondary structure'
              : rs === 'off_target'
                ? 'Off-target cascade'
                : 'G-protein / downstream transduction',
        detail:
          conf === 'rigid'
            ? 'Glowing mutation anchors lock the transmembrane helices rigidly in place, illustrating altered conformational dynamics or drug resistance.'
            : conf === 'unfold'
              ? 'Alpha-helices relax into looser tangled coils, demonstrating loss of native fold stability and disrupted binding-pocket geometry.'
              : `Couples conformational shifts in ${cfg.targetLabel} to intracellular electrical and biochemical signaling pulses.`,
      });
    } else {
      stateRef.current.onInspect({
        title: cfg.targetLabel,
        subtitle: cfg.bindingSiteLabel,
        detail:
          rs === 'off_target'
            ? cfg.offTargetNote
            : `Dual-layer 3D biomolecular assembly (${cfg.architecture.replace(/_/g, ' ')}) showing glossy coiled α-helix ribbons inside a translucent solvent-excluded surface shell.`,
      });
    }
  };
  const inspectPartRef = useRef(inspectPart);
  inspectPartRef.current = inspectPart;

  // Main Three.js WebGL lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(pixelRatio);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    let width = container.clientWidth || 760;
    let height = container.clientHeight || 500;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const tracker: GeometryTracker = {
      trackGeo: <T extends THREE.BufferGeometry>(g: T): T => {
        geometries.push(g);
        return g;
      },
      trackMat: <T extends THREE.Material>(m: T): T => {
        materials.push(m);
        return m;
      },
      trackTex: <T extends THREE.Texture>(t: T): T => {
        textures.push(t);
        return t;
      },
    };

    const threeScene = new THREE.Scene();
    const initialBgHex = stateRef.current.isDark ? 0x14161b : 0x1b1d24;
    threeScene.background = new THREE.Color(initialBgHex);
    threeScene.fog = new THREE.FogExp2(initialBgHex, 0.046);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    threeScene.environment = envTex;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 70);
    const initialPose = getCameraPose(
      stateRef.current.sceneKey,
      stateRef.current.viewMode,
      stateRef.current.effectiveConform,
      config.architecture,
      isAntibody,
    );
    camera.position.set(...initialPose.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.autoRotate = !isSoftwareGl && stateRef.current.isPlaying;
    controls.autoRotateSpeed = 0.42;
    controls.enablePan = false;
    controls.minDistance = 3.5;
    controls.maxDistance = 12.6;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.target.set(...initialPose.target);
    controls.update();

    let userInteracting = false;
    let lastInteractionTs = -10000;
    const onControlStart = () => {
      userInteracting = true;
      camTransRef.current.active = false;
      controls.autoRotate = false;
    };
    const onControlEnd = () => {
      userInteracting = false;
      lastInteractionTs = performance.now();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    requestCameraRef.current = (pos, target, duration = 1.05) => {
      const tr = camTransRef.current;
      tr.fromPos.copy(camera.position);
      tr.toPos.set(pos[0], pos[1], pos[2]);
      tr.fromTarget.copy(controls.target);
      tr.toTarget.set(target[0], target[1], target[2]);
      tr.t = 0;
      tr.duration = isSoftwareGl ? 0.55 : duration;
      tr.active = true;
    };

    // 1. Cinematic warm-charcoal/slate studio backdrop dome
    const backdropMat = tracker.trackMat(createBackdropDomeMaterial());
    const backdropDome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(28, 32, 20)),
      backdropMat,
    );
    backdropDome.renderOrder = -10;
    threeScene.add(backdropDome);

    // 2. Balanced warm gold key + cool cyan rim + soft under-fill biomedical lighting
    const hemi = new THREE.HemisphereLight(0xa8cde8, 0x261c16, 0.88);
    threeScene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe1b0, 2.3);
    keyLight.position.set(5.5, 6.8, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    threeScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.6);
    rimLight.position.set(-6.0, 2.4, -5.5);
    threeScene.add(rimLight);

    const fillLight = new THREE.PointLight(0xf59e0b, 1.25, 16, 1.7);
    fillLight.position.set(1.6, -2.9, 3.2);
    threeScene.add(fillLight);

    const pocketLight = new THREE.PointLight(0x34d399, 0, 7.5, 1.8);
    threeScene.add(pocketLight);

    // 3. Procedural textures & custom shader materials
    const glowTex = tracker.trackTex(createGlowSpriteTexture());
    const bokehTex = tracker.trackTex(createBokehTexture());

    const { material: ribbonMat, uniforms: ribbonUniforms } = createRibbonMaterial();
    tracker.trackMat(ribbonMat);
    const glassFrontMat = tracker.trackMat(createFresnelGlassMaterial());
    const glassBackMat = tracker.trackMat(createInnerGlassBackMaterial());
    const wireframeMat = tracker.trackMat(createWireframeOverlayMaterial());
    const auraMat = tracker.trackMat(createLigandAuraMaterial(0x38bdf8));
    const arcMat = tracker.trackMat(createElectricArcMaterial());
    const bokehMat = tracker.trackMat(createBokehMaterial(bokehTex, pixelRatio));

    // 4. Dual-layer protein assembly (coiled ribbons + sculpted glass shell + wireframe + effector + mutations)
    const assembly = buildProteinAssembly(
      config,
      ribbonMat,
      glassFrontMat,
      glassBackMat,
      wireframeMat,
      glowTex,
      tracker,
      isSoftwareGl,
    );
    threeScene.add(assembly.group);

    // 5. Curved GPU-undulating phospholipid bilayer (2 InstancedMesh draw calls)
    const bilayerUniforms: BilayerShaderUniforms = {
      uTime: { value: 0 },
      uAmplitude: { value: 0.065 },
    };
    let bilayerGroup: THREE.Group | null = null;
    if (config.membranePresent) {
      // Keep headMat base white so per-instance cream/tan colors are never multiplied/darkened
      const headMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.42,
          metalness: 0.04,
          envMapIntensity: 0.9,
        }),
      );
      const tailMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xcfa96e,
          roughness: 0.65,
          metalness: 0.02,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      attachBilayerWaveShader(headMat, bilayerUniforms, false);
      attachBilayerWaveShader(tailMat, bilayerUniforms, true);
      bilayerGroup = buildCurvedBilayer(assembly.holeRadius, headMat, tailMat, tracker, isSoftwareGl);
      threeScene.add(bilayerGroup);
    }

    // 6. Primary glowing blue/cyan drug ligand + subtle ambient companion molecules
    const ligandComplex = buildLigandComplex(auraMat, glowTex, tracker);
    ligandComplex.group.visible = !isAntibody;
    threeScene.add(ligandComplex.group);

    const companionGeo = tracker.trackGeo(new THREE.IcosahedronGeometry(0.16, 1));
    const companionMat = tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.95,
        roughness: 0.14,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.72,
      }),
    );
    const companions: Array<{ mesh: THREE.Mesh; phase: number; ox: number; oz: number; baseY: number }> = [];
    if (!isAntibody) {
      for (let i = 0; i < 2; i++) {
        const cm = new THREE.Mesh(companionGeo, companionMat);
        cm.scale.setScalar(i === 0 ? 1.0 : 0.72);
        const halo = new THREE.Sprite(
          tracker.trackMat(
            new THREE.SpriteMaterial({
              map: glowTex,
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.36,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            }),
          ),
        );
        halo.scale.set(0.95, 0.95, 1);
        cm.add(halo);
        threeScene.add(cm);
        companions.push({
          mesh: cm,
          phase: i * 3.14 + 0.8,
          ox: i === 0 ? -1.45 : 1.35,
          oz: i === 0 ? 0.55 : -0.65,
          baseY: i === 0 ? 3.55 : 4.05,
        });
      }
    }

    // 7. Y-shaped glossy lime-green monoclonal antibodies (for -mab / -cept drugs)
    const antibodies: Array<{ group: THREE.Group; targetIdx: number; side: number }> = [];
    if (isAntibody) {
      for (let i = 0; i < 2; i++) {
        const igg = buildAntibodyGroup(glowTex, tracker);
        igg.scale.setScalar(i === 0 ? 1.0 : 0.86);
        threeScene.add(igg);
        antibodies.push({
          group: igg,
          targetIdx: i % Math.max(1, assembly.antibodyTargets.length),
          side: i === 0 ? -1 : 1,
        });
      }
    }

    // 8. Branching intracellular electrical signaling arcs + traveling pulse beads
    const signaling = buildSignalingSystem(arcMat, glowTex, tracker);
    threeScene.add(signaling.group);

    // 9. Luminescent subtle ion/substrate spheres traversing the transmembrane axis
    const ionGeo = tracker.trackGeo(new THREE.SphereGeometry(0.095, 12, 10));
    const ionPalette = [0x67e8f9, 0xfde68a, 0xe0f2fe];
    const ions: Array<{ mesh: THREE.Mesh; phase: number; ox: number; oz: number }> = [];
    for (let i = 0; i < 6; i++) {
      const im = tracker.trackMat(
        new THREE.MeshPhysicalMaterial({
          color: ionPalette[i % ionPalette.length],
          emissive: ionPalette[i % ionPalette.length],
          emissiveIntensity: 0.72,
          roughness: 0.16,
          clearcoat: 0.9,
          transparent: true,
          opacity: 0.82,
        }),
      );
      const mesh = new THREE.Mesh(ionGeo, im);
      threeScene.add(mesh);
      ions.push({
        mesh,
        phase: i / 6,
        ox: Math.cos(i * 2.18) * 0.24,
        oz: Math.sin(i * 2.18) * 0.24,
      });
    }

    // 10. Out-of-focus drifting ambient bokeh field (background & peripheral foreground)
    const bokeh = buildAmbientBokeh(bokehMat, tracker);
    threeScene.add(bokeh);

    // 11. Dedicated invisible layer-1 raycast proxies for clean click-to-inspect
    const proxyMat = tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const clickTargets: THREE.Object3D[] = [];

    const ligandProxy = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.75, 10, 8)), proxyMat);
    ligandProxy.layers.set(1);
    ligandProxy.userData = { part: 'ligand' as CalloutId };
    if (isAntibody && antibodies[0]) {
      ligandProxy.scale.set(1.3, 1.3, 1.3);
      antibodies[0].group.add(ligandProxy);
    } else {
      ligandComplex.group.add(ligandProxy);
    }
    clickTargets.push(ligandProxy);

    const pocketProxy = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.68, 10, 8)), proxyMat);
    pocketProxy.layers.set(1);
    pocketProxy.position.copy(assembly.pocketLocalPos);
    pocketProxy.userData = { part: 'pocket' as CalloutId };
    assembly.group.add(pocketProxy);
    clickTargets.push(pocketProxy);

    const proteinProxy = new THREE.Mesh(
      tracker.trackGeo(
        new THREE.CylinderGeometry(
          assembly.holeRadius * 0.78,
          assembly.holeRadius * 0.78,
          3.8,
          12,
        ),
      ),
      proxyMat,
    );
    proteinProxy.layers.set(1);
    proteinProxy.userData = { part: 'target' as CalloutId };
    assembly.group.add(proteinProxy);
    clickTargets.push(proteinProxy);

    const signalingProxy = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1.15, 10, 8)), proxyMat);
    signalingProxy.layers.set(1);
    signalingProxy.position.set(0, -2.55, 0);
    signalingProxy.userData = { part: 'downstream' as CalloutId };
    assembly.group.add(signalingProxy);
    clickTargets.push(signalingProxy);

    if (config.membranePresent) {
      const memProxyGeo = tracker.trackGeo(new THREE.RingGeometry(assembly.holeRadius, 6.2, 24));
      memProxyGeo.rotateX(-Math.PI / 2);
      const memProxy = new THREE.Mesh(memProxyGeo, proxyMat);
      memProxy.layers.set(1);
      memProxy.userData = { part: 'membrane' as CalloutId };
      threeScene.add(memProxy);
      clickTargets.push(memProxy);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length > 0) {
        const part = hits[0].object.userData['part'] as CalloutId | undefined;
        if (part) inspectPartRef.current(part);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Pre-compile shaders once on GPU hardware (skipped on SwiftShader to avoid blocking main thread)
    if (!isSoftwareGl) {
      renderer.compile(threeScene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const nextW = container.clientWidth || 760;
      const nextH = container.clientHeight || 500;
      if (nextW === width && nextH === height) return;
      width = nextW;
      height = nextH;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      if (svgRef.current) {
        svgRef.current.setAttribute('viewBox', `0 0 ${width} ${height}`);
      }
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    if (svgRef.current) {
      svgRef.current.setAttribute('viewBox', `0 0 ${width} ${height}`);
    }

    // Smoothly interpolated animation scalars
    let dockLinear = stateRef.current.docked ? 0.18 : stateRef.current.approaching ? 0.3 : 0.0;
    let signalLinear = 0.2;
    let pocketGlowLinear = 0.0;
    let glassBlend = stateRef.current.viewMode === 'ribbon_glass' ? 1 : stateRef.current.viewMode === 'wireframe' ? 0.34 : 0;
    let wireBlend = stateRef.current.viewMode === 'wireframe' ? 1 : 0;
    let unfoldAmt = stateRef.current.effectiveConform === 'unfold' ? 1 : 0;
    let lockAmt = stateRef.current.effectiveConform === 'rigid' ? 1 : 0;
    let stateMix = 0;

    let disposed = false;
    let frameId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let idleClock = 0;

    const pocketRingMat = assembly.pocketRingMesh.material as THREE.MeshBasicMaterial;
    const pocketSpriteMat = assembly.pocketGlowSprite.material as THREE.SpriteMaterial;
    const ligandHaloMat = ligandComplex.haloSprite.material as THREE.SpriteMaterial;
    const lockRingMat = assembly.mutationLockRings[0]?.material as THREE.MeshBasicMaterial | undefined;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function hideAllCallouts() {
      const ids: CalloutId[] = ['ligand', 'pocket', 'downstream', 'target', 'membrane'];
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const b = badgeRefs.current[id];
        if (b) b.style.opacity = '0';
        const l = lineRefs.current[id];
        if (l) l.style.opacity = '0';
        const d = dotRefs.current[id];
        if (d) d.style.opacity = '0';
        const r = ringRefs.current[id];
        if (r) r.style.opacity = '0';
      }
    }

    function updateCallout(
      id: CalloutId,
      worldPos: THREE.Vector3,
      side: 'left' | 'right',
      yPos: number,
      w: number,
      h: number,
    ): void {
      const badge = badgeRefs.current[id];
      const line = lineRefs.current[id];
      const dot = dotRefs.current[id];
      const ring = ringRefs.current[id];
      if (!badge || !line || !dot || !ring) return;

      _vProj.copy(worldPos).project(camera);
      if (_vProj.z < -0.95 || _vProj.z > 0.995) {
        badge.style.opacity = '0';
        line.style.opacity = '0';
        dot.style.opacity = '0';
        ring.style.opacity = '0';
        return;
      }

      const ax = (_vProj.x * 0.5 + 0.5) * w;
      const ay = (-_vProj.y * 0.5 + 0.5) * h;
      if (ax < -40 || ax > w + 40 || ay < -30 || ay > h + 30) {
        badge.style.opacity = '0';
        line.style.opacity = '0';
        dot.style.opacity = '0';
        ring.style.opacity = '0';
        return;
      }

      const margin = 14;
      const badgeW = badge.offsetWidth || 152;
      const badgeH = badge.offsetHeight || 40;
      const clampedY = Math.max(52, Math.min(h - 118, yPos));
      const bx = side === 'left' ? margin : w - margin - badgeW;
      const edgeX = side === 'left' ? bx + badgeW : bx;
      const midY = clampedY + badgeH * 0.5;

      // Crisp horizontal elbow out from badge edge toward 3D anchor dot
      const kneeOffset = side === 'left' ? 18 : -18;
      const kneeX = side === 'left' ? Math.min(ax - 8, edgeX + kneeOffset) : Math.max(ax + 8, edgeX + kneeOffset);
      const effectiveKnee =
        (side === 'left' && kneeX > edgeX) || (side === 'right' && kneeX < edgeX) ? kneeX : edgeX + kneeOffset;

      badge.style.transform = `translate3d(${bx.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
      badge.style.opacity = '1';

      line.setAttribute(
        'points',
        `${edgeX.toFixed(1)},${midY.toFixed(1)} ${effectiveKnee.toFixed(1)},${midY.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`,
      );
      line.style.opacity = '0.78';

      dot.setAttribute('cx', ax.toFixed(1));
      dot.setAttribute('cy', ay.toFixed(1));
      dot.style.opacity = '0.95';

      ring.setAttribute('cx', ax.toFixed(1));
      ring.setAttribute('cy', ay.toFixed(1));
      ring.style.opacity = '0.38';
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.06, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const st = stateRef.current;
      const speedMul = Math.max(0.25, st.speed);
      idleClock += dt;
      if (st.isPlaying) {
        elapsed += dt * speedMul;
        assembly.group.rotation.y += dt * 0.14 * speedMul;
      }

      // Sync dark/light slate charcoal background
      const desiredBg = st.isDark ? 0x14161b : 0x1b1d24;
      const bgCol = threeScene.background as THREE.Color;
      if (bgCol.getHex() !== desiredBg) {
        bgCol.setHex(desiredBg);
        (threeScene.fog as THREE.FogExp2).color.setHex(desiredBg);
      }

      // Smooth interpolated camera transition (easeInOutCubic)
      const tr = camTransRef.current;
      if (tr.active) {
        tr.t = Math.min(1, tr.t + dt / tr.duration);
        const k = easeInOutCubic(tr.t);
        camera.position.lerpVectors(tr.fromPos, tr.toPos, k);
        controls.target.lerpVectors(tr.fromTarget, tr.toTarget, k);
        if (tr.t >= 1) tr.active = false;
      } else if (!isSoftwareGl) {
        const shouldAutoOrbit = st.isPlaying && !userInteracting && now - lastInteractionTs > 4500;
        controls.autoRotate = shouldAutoOrbit;
      }

      // Smooth easeInOutCubic ligand docking trajectory
      const dockTarget = st.docked ? 1.0 : st.approaching ? 0.52 : 0.0;
      const dockRate = 0.62 * (st.isPlaying ? Math.max(0.7, speedMul * 0.85) : 1.0);
      if (dockLinear < dockTarget) dockLinear = Math.min(dockTarget, dockLinear + dt * dockRate);
      else if (dockLinear > dockTarget) dockLinear = Math.max(dockTarget, dockLinear - dt * dockRate);
      const dockEased = easeInOutCubic(dockLinear);

      // Update world matrices so ligand, pocket light, and shader uniforms track exact pocket position
      assembly.group.updateMatrixWorld(false);
      _vPocketWorld.copy(assembly.pocketLocalPos).applyMatrix4(assembly.group.matrixWorld);

      // Smooth view-mode crossfade
      const targetGlass = st.viewMode === 'ribbon_glass' ? 1.0 : st.viewMode === 'wireframe' ? 0.34 : 0.0;
      const targetWire = st.viewMode === 'wireframe' ? 1.0 : 0.0;
      glassBlend = THREE.MathUtils.damp(glassBlend, targetGlass, 6.5, dt);
      wireBlend = THREE.MathUtils.damp(wireBlend, targetWire, 6.5, dt);

      // Smooth unfold / rigid-mutant state blending
      const targetUnfold = st.effectiveConform === 'unfold' ? 1.0 : 0.0;
      const targetLock = st.effectiveConform === 'rigid' ? 1.0 : 0.0;
      unfoldAmt = THREE.MathUtils.damp(unfoldAmt, targetUnfold, 4.2, dt);
      lockAmt = THREE.MathUtils.damp(lockAmt, targetLock, 5.2, dt);

      // Receptor pharmacological state evaluation
      const rs = st.receptorState;
      const isBlocked = rs === 'blocked' || rs === 'inhibited';
      const isActivated = rs === 'activated';
      const isHyper = rs === 'hyperactive';
      const isOffTarget = rs === 'off_target';

      // Pocket glow ramped with easeInOutCubic once ligand nears pocket
      const dockGlowGate = Math.max(0, (dockEased - 0.58) / 0.42);
      const desiredPocketGlow =
        st.viewMode === 'wireframe'
          ? 0.46 + dockGlowGate * 0.94
          : dockGlowGate * 0.85 + (st.approaching ? 0.16 : 0.0);
      const pRate = 1.45;
      if (pocketGlowLinear < desiredPocketGlow) pocketGlowLinear = Math.min(desiredPocketGlow, pocketGlowLinear + dt * pRate);
      else pocketGlowLinear = Math.max(desiredPocketGlow, pocketGlowLinear - dt * pRate);
      const pocketGlowEased = easeInOutCubic(Math.min(1, pocketGlowLinear)) * Math.max(1, pocketGlowLinear);

      const pocketHex = isOffTarget ? 0xfb7185 : st.viewMode === 'wireframe' ? 0x4ade80 : 0x34d399;
      _cTmp.setHex(pocketHex);
      (glassFrontMat.uniforms['uPocketColor'].value as THREE.Color).lerp(_cTmp, 1 - Math.exp(-6 * dt));
      (glassBackMat.uniforms['uPocketColor'].value as THREE.Color).lerp(_cTmp, 1 - Math.exp(-6 * dt));
      (wireframeMat.uniforms['uPocketColor'].value as THREE.Color).lerp(_cTmp, 1 - Math.exp(-6 * dt));
      ribbonUniforms.uPocketColor.value.lerp(_cTmp, 1 - Math.exp(-6 * dt));
      pocketRingMat.color.lerp(_cTmp, 1 - Math.exp(-6 * dt));
      pocketSpriteMat.color.lerp(_cTmp, 1 - Math.exp(-6 * dt));
      pocketLight.color.lerp(_cTmp, 1 - Math.exp(-6 * dt));

      // Subtle glass shell fade while helices unfold into loose tangled coils
      const effectiveGlassOpacity = glassBlend * (1.0 - unfoldAmt * 0.72);
      glassFrontMat.uniforms['uTime'].value = elapsed;
      glassFrontMat.uniforms['uOpacity'].value = effectiveGlassOpacity;
      glassFrontMat.uniforms['uPocketGlow'].value = pocketGlowEased;
      assembly.glassFrontMesh.visible = effectiveGlassOpacity > 0.01;

      glassBackMat.uniforms['uTime'].value = elapsed;
      glassBackMat.uniforms['uOpacity'].value = effectiveGlassOpacity;
      glassBackMat.uniforms['uPocketGlow'].value = pocketGlowEased;
      assembly.glassBackMesh.visible = effectiveGlassOpacity > 0.01;

      const effectiveWireOpacity = wireBlend * (1.0 - unfoldAmt * 0.55);
      wireframeMat.uniforms['uTime'].value = elapsed;
      wireframeMat.uniforms['uOpacity'].value = effectiveWireOpacity;
      wireframeMat.uniforms['uPocketGlow'].value = pocketGlowEased;
      assembly.wireframeMesh.visible = effectiveWireOpacity > 0.01;

      // Pocket ring + glow sprite + soft dynamic pocket point light
      const ringPulse = 1.0 + Math.sin(elapsed * 2.4) * 0.055;
      assembly.pocketRingMesh.scale.setScalar((0.88 + dockGlowGate * 0.22) * ringPulse);
      pocketRingMat.opacity = Math.min(0.88, pocketGlowEased * (st.viewMode === 'wireframe' ? 0.72 : 0.42));
      assembly.pocketRingMesh.visible = pocketRingMat.opacity > 0.015;

      assembly.pocketGlowSprite.scale.setScalar((2.1 + pocketGlowEased * 0.95) * ringPulse);
      pocketSpriteMat.opacity = Math.min(0.75, pocketGlowEased * (st.viewMode === 'wireframe' ? 0.62 : 0.36));
      assembly.pocketGlowSprite.visible = pocketSpriteMat.opacity > 0.015;

      pocketLight.position.copy(_vPocketWorld);
      pocketLight.intensity = pocketGlowEased * 2.2;

      // Update ribbon shader uniforms (preserve warm coral/amber/gold with gentle state tinting)
      const targetStateHex = isOffTarget
        ? 0xfb7185
        : isBlocked
          ? 0xf59e0b
          : isActivated
            ? 0xfde047
            : isHyper
              ? 0xf97316
              : 0xfbbf24;
      const targetStateMix = isOffTarget ? 0.68 : isBlocked ? 0.32 : isHyper ? 0.42 : isActivated ? 0.22 : 0.0;
      stateMix = THREE.MathUtils.damp(stateMix, targetStateMix, 4.5, dt);
      _cTmp.setHex(targetStateHex);
      ribbonUniforms.uStateTint.value.lerp(_cTmp, 1 - Math.exp(-5 * dt));
      ribbonUniforms.uStateMix.value = stateMix;
      ribbonUniforms.uTime.value = elapsed;
      ribbonUniforms.uPocketPos.value.copy(_vPocketWorld);
      ribbonUniforms.uPocketGlow.value = pocketGlowEased;
      ribbonUniforms.uLockMix.value = lockAmt;

      (glassFrontMat.uniforms['uStateTint'].value as THREE.Color).copy(ribbonUniforms.uStateTint.value);
      glassFrontMat.uniforms['uStateMix'].value = stateMix;

      // Gently fade connecting loops when helices morph into unfolded tangled coils
      const loopOpacity = Math.max(0.08, 1.0 - unfoldAmt * 0.88);
      const wantLoopTransparent = unfoldAmt > 0.02;
      if (assembly.loopMat.transparent !== wantLoopTransparent) {
        assembly.loopMat.transparent = wantLoopTransparent;
        assembly.loopMat.depthWrite = !wantLoopTransparent;
        assembly.loopMat.needsUpdate = true;
      }
      assembly.loopMat.opacity = loopOpacity;

      // Conformational shifts on individual coiled alpha-helices
      const mobility = 1.0 - lockAmt * 0.94;
      const dockShift = dockGlowGate * (isBlocked ? -0.1 : isActivated ? 0.14 : 0.05);
      const splayDelta =
        ((isActivated ? 0.13 : isHyper ? 0.16 : isBlocked ? -0.09 : 0.0) + dockShift) * mobility;
      const radialDelta = ((isActivated || isHyper ? 0.12 : isBlocked ? -0.08 : 0.0) + dockShift * 0.4) * mobility;
      const hyperVib = isHyper ? 0.028 * mobility : 0.008 * mobility;

      for (let i = 0; i < assembly.helices.length; i++) {
        const h = assembly.helices[i];
        if (h.mesh.morphTargetInfluences && h.mesh.morphTargetInfluences.length > 0) {
          h.mesh.morphTargetInfluences[0] = unfoldAmt;
        }
        const breath = Math.sin(elapsed * (isHyper ? 4.2 : 1.45) + i * 0.9) * hyperVib;

        if (h.isSubunit) {
          const sign = h.isSubunit === 'left' ? -1 : 1;
          const hinge = (isBlocked ? -0.14 : isActivated || isHyper ? 0.12 : 0.0) * mobility;
          h.mesh.position.x = THREE.MathUtils.damp(
            h.mesh.position.x,
            h.basePos.x + sign * hinge + Math.cos(elapsed * 1.3 + i) * breath,
            4.5,
            dt,
          );
          h.mesh.rotation.z = THREE.MathUtils.damp(h.mesh.rotation.z, h.baseTiltZ - sign * hinge * 0.65, 4.5, dt);
        } else {
          const nextR = h.baseRadius + radialDelta + breath;
          if (config.architecture !== 'ribosome_dna') {
            h.mesh.position.x = THREE.MathUtils.damp(h.mesh.position.x, Math.cos(h.baseAngle) * nextR, 4.5, dt);
            h.mesh.position.z = THREE.MathUtils.damp(h.mesh.position.z, Math.sin(h.baseAngle) * nextR, 4.5, dt);
            h.mesh.rotation.z = THREE.MathUtils.damp(
              h.mesh.rotation.z,
              h.baseTiltZ + Math.cos(h.baseAngle) * splayDelta,
              4.5,
              dt,
            );
            h.mesh.rotation.x = THREE.MathUtils.damp(
              h.mesh.rotation.x,
              h.baseTiltX - Math.sin(h.baseAngle) * splayDelta,
              4.5,
              dt,
            );
          }
        }
      }

      // Rigid point-mutation anchors + lock rings
      assembly.mutationGroup.visible = lockAmt > 0.02;
      if (assembly.mutationGroup.visible) {
        for (let i = 0; i < assembly.mutationBeacons.length; i++) {
          const b = assembly.mutationBeacons[i];
          const p = 0.85 + 0.18 * Math.sin(elapsed * 3.1 + i * 1.4);
          b.scale.setScalar(1.08 * p * lockAmt);
          (b.material as THREE.SpriteMaterial).opacity = 0.88 * lockAmt;
        }
        if (lockRingMat) {
          lockRingMat.opacity = 0.44 * lockAmt;
        }
      }

      // Phospholipid bilayer GPU undulation & subtle breathing idle motion
      bilayerUniforms.uTime.value = st.isPlaying ? elapsed : idleClock * 0.35;
      bilayerUniforms.uAmplitude.value = isHyper ? 0.088 : isBlocked ? 0.048 : 0.065;

      // Primary drug ligand (or Y-shaped monoclonal antibodies) organic drift & eased docking
      if (!isAntibody) {
        const hoverY = _vPocketWorld.y + 2.25;
        const freeDrift = 1.0 - dockEased;
        const swirlAng = elapsed * 1.15;
        const driftX = (Math.cos(swirlAng) * 0.62 + Math.sin(elapsed * 0.65) * 0.25) * freeDrift;
        const driftZ = (Math.sin(swirlAng * 0.85) * 0.52 + 0.22) * freeDrift;
        const bobY = Math.sin(elapsed * 2.1) * 0.16 * freeDrift + Math.sin(elapsed * 2.6) * 0.025 * dockEased;

        const curY = THREE.MathUtils.lerp(hoverY, _vPocketWorld.y + 0.04, dockEased) + bobY;
        ligandComplex.group.position.set(_vPocketWorld.x + driftX, curY, _vPocketWorld.z + driftZ);
        ligandComplex.group.rotation.y = elapsed * (0.28 + freeDrift * 0.62) + assembly.group.rotation.y * dockEased;
        ligandComplex.group.rotation.x = THREE.MathUtils.lerp(0.62, 0.24, dockEased) + Math.sin(elapsed * 1.4) * 0.08 * freeDrift;
        ligandComplex.group.rotation.z = Math.cos(elapsed * 1.1) * 0.14 * freeDrift;

        auraMat.uniforms['uTime'].value = elapsed;
        auraMat.uniforms['uIntensity'].value = 0.62 + dockGlowGate * 0.36;
        ligandHaloMat.opacity = 0.52 + dockGlowGate * 0.26;
        ligandComplex.haloSprite.scale.setScalar(2.15 + dockGlowGate * 0.45);

        // Ambient companion molecules drifting gently in extracellular space
        const compOpacity = st.approaching ? 0.72 : st.docked ? 0.26 : 0.42;
        companionMat.opacity = THREE.MathUtils.damp(companionMat.opacity, compOpacity, 3.5, dt);
        for (let i = 0; i < companions.length; i++) {
          const c = companions[i];
          const descent = st.approaching ? -0.85 : st.docked ? 0.55 : 0.0;
          c.mesh.position.set(
            c.ox + Math.sin(elapsed * 0.7 + c.phase) * 0.38,
            c.baseY + descent + Math.cos(elapsed * 0.95 + c.phase) * 0.26,
            c.oz + Math.cos(elapsed * 0.6 + c.phase) * 0.34,
          );
          c.mesh.rotation.y = elapsed * 0.8 + c.phase;
        }
      } else {
        for (let i = 0; i < antibodies.length; i++) {
          const ab = antibodies[i];
          const localTarget = assembly.antibodyTargets[ab.targetIdx] ?? assembly.pocketLocalPos;
          _vTarget.copy(localTarget).applyMatrix4(assembly.group.matrixWorld);
          const freeDrift = 1.0 - dockEased;
          const hoverOffsetX = ab.side * (0.95 + i * 0.25) * freeDrift;
          const hoverOffsetY = (2.15 + i * 0.45) * freeDrift + 0.72;
          const hoverOffsetZ = (i === 0 ? 0.35 : -0.35) * freeDrift;
          ab.group.position.set(
            _vTarget.x + hoverOffsetX + Math.sin(elapsed * 1.1 + i * 2.0) * 0.14 * freeDrift,
            _vTarget.y + hoverOffsetY + Math.cos(elapsed * 1.3 + i * 2.0) * 0.1 * freeDrift,
            _vTarget.z + hoverOffsetZ,
          );
          ab.group.rotation.y = assembly.group.rotation.y + ab.side * 0.45;
          ab.group.rotation.z = ab.side * (0.24 + 0.12 * freeDrift);
        }
      }

      // Smoothly eased downstream intracellular electrical signaling pulses
      const targetSignal =
        st.effectiveConform === 'unfold'
          ? 0.04
          : st.effectiveConform === 'rigid'
            ? 0.08
            : isHyper
              ? 1.0
              : isActivated
                ? 0.92
                : isOffTarget
                  ? 0.78
                  : isBlocked
                    ? 0.05
                    : 0.28;
      const sigRate = 0.95;
      if (signalLinear < targetSignal) signalLinear = Math.min(targetSignal, signalLinear + dt * sigRate);
      else signalLinear = Math.max(targetSignal, signalLinear - dt * sigRate);
      const signalEased = easeInOutCubic(signalLinear);

      const arcHex = isOffTarget ? 0xf97316 : isHyper ? 0xfbbf24 : 0x38bdf8;
      _cTmp.setHex(arcHex);
      (arcMat.uniforms['uColor'].value as THREE.Color).lerp(_cTmp, 1 - Math.exp(-5 * dt));
      arcMat.uniforms['uTime'].value = elapsed;
      arcMat.uniforms['uIntensity'].value = signalEased;
      signaling.group.visible = signalEased > 0.015;
      signaling.group.rotation.y = assembly.group.rotation.y * 0.5;

      if (signaling.group.visible) {
        for (let i = 0; i < signaling.beads.length; i++) {
          const bead = signaling.beads[i];
          const curve = signaling.curves[bead.curveIdx];
          if (!curve) continue;
          const u = (elapsed * 0.52 * bead.speedMul * (isHyper ? 1.45 : 1.0) + bead.phase) % 1;
          curve.getPointAt(u, _vTemp);
          bead.sprite.position.copy(_vTemp);
          const env = Math.sin(u * Math.PI);
          const sm = bead.sprite.material as THREE.SpriteMaterial;
          sm.color.lerp(_cTmp, 1 - Math.exp(-6 * dt));
          sm.opacity = env * signalEased * 0.92;
        }
      }

      // Intracellular G-protein effector cluster activation glow & subtle shift
      if (assembly.effectorGroup.visible) {
        const effShift = (isActivated || isHyper ? -0.24 : 0.0) * mobility;
        assembly.effectorGroup.position.y = THREE.MathUtils.damp(
          assembly.effectorGroup.position.y,
          -2.08 + effShift + Math.sin(elapsed * 1.9) * 0.04 * signalEased,
          4.0,
          dt,
        );
        for (let i = 0; i < assembly.effectorGroup.children.length; i++) {
          const child = assembly.effectorGroup.children[i] as THREE.Mesh;
          const cm = child.material as THREE.MeshPhysicalMaterial;
          cm.emissive.lerp(_cTmp, 1 - Math.exp(-5 * dt));
          cm.emissiveIntensity = 0.08 + signalEased * 0.62;
        }
      }

      // Luminescent ions traversing central pore or held outside when blocked
      const ionSpeed = isHyper ? 0.58 : isActivated ? 0.44 : 0.24;
      for (let i = 0; i < ions.length; i++) {
        const ion = ions[i];
        if (isBlocked || st.effectiveConform === 'rigid') {
          ion.mesh.position.set(
            ion.ox * 2.8 + Math.sin(elapsed * 1.6 + ion.phase * 12) * 0.22,
            2.35 + Math.cos(elapsed * 2.0 + ion.phase * 9) * 0.28,
            ion.oz * 2.8,
          );
        } else {
          const t = (elapsed * ionSpeed + ion.phase) % 1;
          const y = 2.65 - t * 5.2;
          const swirl = t * Math.PI * 2 + ion.phase * 6.28;
          ion.mesh.position.set(
            ion.ox * 0.85 + Math.cos(swirl) * 0.09,
            y,
            ion.oz * 0.85 + Math.sin(swirl) * 0.09,
          );
        }
      }

      // Ambient bokeh drift
      bokehMat.uniforms['uTime'].value = st.isPlaying ? elapsed : idleClock * 0.45;

      controls.update();
      renderer.render(threeScene, camera);

      // Update projected 3D scientific callout labels via direct DOM writes (zero React re-renders)
      if (st.showLabels && width >= 540) {
        const vis = calloutVisibleRef.current;

        // Left flank: Ligand (top), Pocket (mid), Downstream/Mutation (lower)
        let leftCursor = 56;
        if (vis.ligand) {
          if (isAntibody && antibodies[0]) {
            _vAnchor.copy(antibodies[0].group.position);
            _vAnchor.x -= 0.35;
            _vAnchor.y += 0.35;
          } else {
            _vAnchor.copy(ligandComplex.group.position);
          }
          _vProj.copy(_vAnchor).project(camera);
          const rawY = (-_vProj.y * 0.5 + 0.5) * height - 20;
          const y0 = Math.max(leftCursor, Math.min(height * 0.28, rawY * 0.45 + 64 * 0.55));
          updateCallout('ligand', _vAnchor, 'left', y0, width, height);
          leftCursor = y0 + 52;
        } else {
          const b = badgeRefs.current.ligand;
          if (b) b.style.opacity = '0';
          const l = lineRefs.current.ligand;
          if (l) l.style.opacity = '0';
          const d = dotRefs.current.ligand;
          if (d) d.style.opacity = '0';
          const r = ringRefs.current.ligand;
          if (r) r.style.opacity = '0';
        }

        if (vis.pocket) {
          _vAnchor.copy(_vPocketWorld);
          _vProj.copy(_vAnchor).project(camera);
          const rawY = (-_vProj.y * 0.5 + 0.5) * height - 20;
          const y1 = Math.max(leftCursor, Math.min(height * 0.52, rawY * 0.45 + height * 0.38 * 0.55));
          updateCallout('pocket', _vAnchor, 'left', y1, width, height);
          leftCursor = y1 + 52;
        }

        if (vis.downstream) {
          if (st.effectiveConform === 'rigid') {
            _vAnchor.set(-assembly.holeRadius * 0.52, -0.35, 0.35).applyMatrix4(assembly.group.matrixWorld);
          } else if (st.effectiveConform === 'unfold') {
            _vAnchor.set(-assembly.holeRadius * 0.58, -0.65, 0.35).applyMatrix4(assembly.group.matrixWorld);
          } else {
            _vAnchor.set(-0.65, -2.35, 0.25).applyMatrix4(assembly.group.matrixWorld);
          }
          _vProj.copy(_vAnchor).project(camera);
          const rawY = (-_vProj.y * 0.5 + 0.5) * height - 20;
          const y2 = Math.max(leftCursor, Math.min(height - 120, rawY * 0.4 + height * 0.64 * 0.6));
          updateCallout('downstream', _vAnchor, 'left', y2, width, height);
        } else {
          const b = badgeRefs.current.downstream;
          if (b) b.style.opacity = '0';
          const l = lineRefs.current.downstream;
          if (l) l.style.opacity = '0';
          const d = dotRefs.current.downstream;
          if (d) d.style.opacity = '0';
          const r = ringRefs.current.downstream;
          if (r) r.style.opacity = '0';
        }

        // Right flank: Target Protein (upper), Phospholipid Bilayer (lower)
        let rightCursor = 64;
        if (vis.target) {
          _vAnchor.set(assembly.holeRadius * 0.56, 1.05, 0.15).applyMatrix4(assembly.group.matrixWorld);
          _vProj.copy(_vAnchor).project(camera);
          const rawY = (-_vProj.y * 0.5 + 0.5) * height - 20;
          const r0 = Math.max(rightCursor, Math.min(height * 0.36, rawY * 0.45 + height * 0.22 * 0.55));
          updateCallout('target', _vAnchor, 'right', r0, width, height);
          rightCursor = r0 + 56;
        }

        if (vis.membrane && bilayerGroup) {
          _vAnchor.set(assembly.holeRadius + 1.35, 0.45, 0.65);
          _vProj.copy(_vAnchor).project(camera);
          const rawY = (-_vProj.y * 0.5 + 0.5) * height - 20;
          const r1 = Math.max(rightCursor, Math.min(height - 124, rawY * 0.45 + height * 0.54 * 0.55));
          updateCallout('membrane', _vAnchor, 'right', r1, width, height);
        } else {
          const b = badgeRefs.current.membrane;
          if (b) b.style.opacity = '0';
          const l = lineRefs.current.membrane;
          if (l) l.style.opacity = '0';
          const d = dotRefs.current.membrane;
          if (d) d.style.opacity = '0';
          const r = ringRefs.current.membrane;
          if (r) r.style.opacity = '0';
        }
      } else {
        hideAllCallouts();
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      requestCameraRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [config.architecture, config.membranePresent, isAntibody, config.primaryHex, config.ligandHex]);

  if (webglUnavailable) {
    return (
      <div className="h-[440px] sm:h-[500px] lg:h-[540px] flex items-center justify-center p-8 bg-[#14161b] text-center">
        <div className="max-w-sm space-y-2">
          <p className="text-sm font-semibold text-slate-100">3D WebGL view unavailable</p>
          <p className="text-xs text-slate-400">
            Your browser graphics context does not support WebGL. Switch to the 2D Cellular Stage or Flowchart to explore the complete animation.
          </p>
        </div>
      </div>
    );
  }

  const speedLabel = `${speed.toFixed(speed % 1 === 0 ? 0 : 2).replace(/0$/, '')}×`;
  const handleToggleLabels = () => {
    if (onToggleLabels) onToggleLabels();
    else setLocalLabels((v) => !v);
  };

  return (
    <div className="relative w-full h-[440px] sm:h-[500px] lg:h-[540px] bg-[#14161b] overflow-hidden select-none">
      {/* Interactive WebGL Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Dynamic 3D-Projected Leader Lines (SVG, zero React re-renders per frame) */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none z-10 hidden sm:block"
      >
        {callouts.map((c) => (
          <g key={c.id}>
            <polyline
              ref={(el) => {
                lineRefs.current[c.id] = el;
              }}
              fill="none"
              stroke="rgba(255,255,255,0.78)"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ opacity: 0 }}
            />
            <circle
              ref={(el) => {
                ringRefs.current[c.id] = el;
              }}
              r="5.5"
              fill="none"
              stroke="rgba(255,255,255,0.72)"
              strokeWidth="0.9"
              style={{ opacity: 0 }}
            />
            <circle
              ref={(el) => {
                dotRefs.current[c.id] = el;
              }}
              r="2.4"
              fill="#ffffff"
              style={{ opacity: 0 }}
            />
          </g>
        ))}
      </svg>

      {/* Minimalist Translucent Glass Scientific Callout Badges (no backdrop-blur over WebGL) */}
      <div className="absolute inset-0 pointer-events-none z-10 hidden sm:block">
        {callouts.map((c) => (
          <button
            key={c.id}
            type="button"
            ref={(el) => {
              badgeRefs.current[c.id] = el;
            }}
            onClick={() => inspectPart(c.id)}
            style={{ opacity: 0 }}
            className="absolute top-0 left-0 pointer-events-auto text-left max-w-[178px] px-2.5 py-1.5 rounded-lg bg-[#14161d]/84 hover:bg-[#1b1f29]/92 border border-white/25 ring-1 ring-inset ring-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.48)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${ACCENT_DOT[c.accent]}`} aria-hidden="true" />
              <span className="text-[11px] font-semibold text-white leading-tight truncate">{c.title}</span>
            </div>
            <div className="text-[10px] text-slate-300/85 leading-tight truncate mt-0.5 pl-3">{c.subtitle}</div>
          </button>
        ))}
      </div>

      {/* Quiet Top-Left Status Spec Line (static dot, no pulsating animation) */}
      <div className="absolute top-3 left-3 z-20 pointer-events-none max-w-[calc(100%-24px)] sm:max-w-[70%]">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#14161d]/80 border border-white/15 ring-1 ring-inset ring-white/8 text-[11px] text-slate-200 shadow-md max-w-full">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              isAntibody ? 'bg-lime-300' : scene.ligandDocked ? 'bg-emerald-300' : 'bg-cyan-300'
            }`}
            aria-hidden="true"
          />
          <span className={`font-semibold truncate ${isAntibody ? 'text-lime-200' : 'text-cyan-200'}`}>
            {config.ligandLabel}
          </span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="truncate text-slate-200/90">{config.targetLabel}</span>
          <span className="text-slate-500 hidden md:inline" aria-hidden="true">·</span>
          <span className="font-mono text-[10px] text-slate-300 shrink-0 hidden md:inline">
            {scene.ligandDocked ? 'Docked' : isApproaching ? 'Approaching' : 'Unbound'}
          </span>
          {effectiveConform !== 'native' && (
            <>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span
                className={`text-[10px] font-medium shrink-0 ${
                  effectiveConform === 'rigid' ? 'text-rose-300' : 'text-amber-300'
                }`}
              >
                {effectiveConform === 'rigid' ? 'Rigid Mutant' : 'Unfolded'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Quiet Top-Right Orbit Hint */}
      <div className="absolute top-3.5 right-3.5 z-20 pointer-events-none hidden md:block text-[10px] text-slate-300/60 tracking-wide">
        Drag to orbit · Scroll to zoom · Click to inspect
      </div>

      {/* Optional Slim Subtitle Caption */}
      {showSubtitles && subtitleText && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none w-[min(560px,calc(100%-32px))] transition-all ${
            dockCollapsed ? 'bottom-[48px]' : 'bottom-[68px] sm:bottom-[58px]'
          }`}
        >
          <p className="px-3 py-1 rounded-md bg-[#111319]/82 border border-white/12 text-[11px] text-slate-100/92 text-center leading-snug line-clamp-2 shadow-md">
            {subtitleText}
          </p>
        </div>
      )}

      {/* Minimalist Floating Collapsible Bottom Control Bar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-20px)]">
        {dockCollapsed ? (
          <button
            type="button"
            onClick={() => setDockCollapsed(false)}
            aria-label="Show 3D viewer controls"
            title="Show controls (H)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#14161d]/88 hover:bg-[#1c202b]/95 border border-white/20 ring-1 ring-inset ring-white/10 text-[11px] font-medium text-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-colors cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5 text-cyan-300" />
            <span>Controls</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl bg-[#14161d]/88 border border-white/20 ring-1 ring-inset ring-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.55)] text-[11px] text-slate-100">
            {/* Play / Pause */}
            {onTogglePlay && (
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
                title={isPlaying ? 'Pause' : 'Play'}
                className="flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/32 border border-cyan-300/30 text-cyan-200 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>
            )}

            {/* Animation Speed Slider */}
            {onSpeedChange && (
              <label className="flex items-center gap-1.5 px-1.5 text-[10px] text-slate-300 shrink-0" title="Animation speed">
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.25}
                  value={speed}
                  aria-label="Animation speed"
                  onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
                  className="w-14 sm:w-16 h-1 accent-cyan-400 cursor-pointer"
                />
                <span className="font-mono tabular-nums w-7 text-right text-slate-200">{speedLabel}</span>
              </label>
            )}

            {(onTogglePlay || onSpeedChange) && (
              <span className="h-4 w-px bg-white/15 shrink-0" aria-hidden="true" />
            )}

            {/* View-Mode Pill Bar: Ribbon + Glass · Ribbon Only · Wireframe Mesh */}
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/35 border border-white/10"
              role="group"
              aria-label="Protein surface rendering mode"
            >
              {VIEW_MODES.map((m) => {
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    aria-pressed={active}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                      active
                        ? 'bg-white/18 text-white border border-white/25'
                        : 'text-slate-300/80 hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="hidden sm:inline">{m.label}</span>
                    <span className="sm:hidden">{m.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <span className="h-4 w-px bg-white/15 shrink-0 hidden md:block" aria-hidden="true" />

            {/* Compact Structural Conformation Switcher: Native · Unfold · Rigid */}
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/35 border border-white/10"
              role="group"
              aria-label="Protein structural state"
            >
              {CONFORM_MODES.map((cm) => {
                const active = conformMode === cm.id;
                return (
                  <button
                    key={cm.id}
                    type="button"
                    onClick={() => setConformMode(cm.id)}
                    aria-pressed={active}
                    title={
                      cm.id === 'auto'
                        ? 'Native fold (follows scene)'
                        : cm.id === 'unfold'
                          ? 'Relax helices into unfolded tangled coils'
                          : 'Lock helices rigidly with point-mutation anchors'
                    }
                    className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                      active
                        ? cm.id === 'rigid'
                          ? 'bg-rose-500/25 text-rose-200 border border-rose-300/35'
                          : cm.id === 'unfold'
                            ? 'bg-amber-500/25 text-amber-200 border border-amber-300/35'
                            : 'bg-white/16 text-white border border-white/20'
                        : 'text-slate-300/75 hover:text-white border border-transparent'
                    }`}
                  >
                    {cm.label}
                  </button>
                );
              })}
            </div>

            {/* Callout Labels Toggle */}
            <button
              type="button"
              onClick={handleToggleLabels}
              aria-pressed={showLabels}
              aria-label="Toggle 3D scientific callout labels"
              title={showLabels ? 'Hide callout labels' : 'Show callout labels'}
              className={`hidden sm:flex items-center justify-center w-7 h-7 rounded-lg border transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                showLabels
                  ? 'bg-cyan-500/18 border-cyan-300/30 text-cyan-200'
                  : 'bg-transparent border-white/12 text-slate-400 hover:text-white'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
            </button>

            {/* Collapse Dock */}
            <button
              type="button"
              onClick={() => setDockCollapsed(true)}
              aria-label="Hide 3D viewer controls"
              title="Hide controls (H)"
              className="flex items-center justify-center w-7 h-7 rounded-lg border border-white/12 text-slate-300/80 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
