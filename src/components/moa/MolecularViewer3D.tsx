import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { StoryboardScene, ThreeDConfig } from '../../types/pharmacology';

interface MolecularViewer3DProps {
  config: ThreeDConfig;
  scene: StoryboardScene;
  isPlaying: boolean;
  speed: number;
  isDark: boolean;
  onInspect: (info: { title: string; subtitle: string; detail: string }) => void;
}

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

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

export const MolecularViewer3D: React.FC<MolecularViewer3DProps> = ({
  config,
  scene,
  isPlaying,
  speed,
  isDark,
  onInspect,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    docked: Boolean(scene.ligandDocked),
    receptorState: scene.receptorState3d || 'resting',
    isPlaying,
    speed,
    isDark,
    config,
    onInspect,
  });

  stateRef.current = {
    docked: Boolean(scene.ligandDocked),
    receptorState: scene.receptorState3d || 'resting',
    isPlaying,
    speed,
    isDark,
    config,
    onInspect,
  };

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

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 460;
    renderer.setSize(width, height);
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const threeScene = new THREE.Scene();
    const bgHex = stateRef.current.isDark ? 0x070c18 : 0xf1f5f9;
    threeScene.background = new THREE.Color(bgHex);
    threeScene.fog = new THREE.FogExp2(bgHex, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    threeScene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 2.2, 7.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.6;
    controls.maxDistance = 12;
    controls.target.set(0, 0.1, 0);

    // Balanced 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xbfe4ff, 0x101828, 0.9);
    threeScene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(5, 7, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    threeScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.15);
    rimLight.position.set(-5, 3, -4);
    threeScene.add(rimLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const primaryColor = new THREE.Color(config.primaryHex || '#2563EB');
    const ligandColor = new THREE.Color(config.ligandHex || '#06B6D4');

    const proteinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: primaryColor,
        roughness: 0.34,
        metalness: 0.18,
      }),
    );
    const proteinSecondaryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: primaryColor.clone().offsetHSL(0.03, -0.18, -0.08),
        roughness: 0.62,
        metalness: 0.08,
      }),
    );
    const loopMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.45,
        metalness: 0.35,
      }),
    );

    // 1. Composite procedural receptor / enzyme / transporter protein complex
    const proteinGroup = new THREE.Group();
    const helices: THREE.Mesh[] = [];
    const helixCount =
      config.architecture === 'transporter_pore' || config.architecture === 'pump_atpase'
        ? 8
        : config.architecture === 'ion_channel'
          ? 6
          : config.architecture === 'enzyme_dimer'
            ? 2
            : 7;

    if (config.architecture === 'enzyme_dimer') {
      const lobeGeo = trackGeo(new THREE.SphereGeometry(1.15, 28, 22));
      lobeGeo.scale(1.05, 1.35, 0.9);
      const leftLobe = new THREE.Mesh(lobeGeo, proteinMat);
      leftLobe.position.set(-1.12, 0, 0);
      leftLobe.rotation.z = 0.22;
      leftLobe.castShadow = !isSoftwareGl;
      leftLobe.receiveShadow = !isSoftwareGl;
      const rightLobe = new THREE.Mesh(lobeGeo, proteinSecondaryMat);
      rightLobe.position.set(1.12, 0, 0);
      rightLobe.rotation.z = -0.22;
      rightLobe.castShadow = !isSoftwareGl;
      rightLobe.receiveShadow = !isSoftwareGl;
      const bridgeGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 18));
      bridgeGeo.rotateZ(Math.PI / 2);
      const bridge = new THREE.Mesh(bridgeGeo, loopMat);
      bridge.position.set(0, -0.85, 0);
      const pocketRingGeo = trackGeo(new THREE.TorusGeometry(0.52, 0.08, 12, 28));
      const pocketRing = new THREE.Mesh(
        pocketRingGeo,
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.65 })),
      );
      pocketRing.rotation.x = Math.PI / 2;
      pocketRing.position.set(0, 0.25, 0);
      proteinGroup.add(leftLobe, rightLobe, bridge, pocketRing);
      helices.push(leftLobe, rightLobe);
    } else {
      const radius = config.architecture === 'ion_channel' ? 1.05 : 1.15;
      for (let i = 0; i < helixCount; i++) {
        const angle = (i / helixCount) * Math.PI * 2;
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 20; s++) {
          const t = s / 20;
          const y = -1.75 + t * 3.5;
          const twist = t * Math.PI * 6 + i;
          pts.push(new THREE.Vector3(Math.cos(twist) * 0.14, y, Math.sin(twist) * 0.14));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 32, 0.19, 10, false));
        const mesh = new THREE.Mesh(tubeGeo, i % 2 === 0 ? proteinMat : proteinSecondaryMat);
        mesh.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
        mesh.rotation.z = Math.cos(angle) * 0.16;
        mesh.rotation.x = -Math.sin(angle) * 0.16;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        mesh.userData = { baseAngle: angle, baseRadius: radius };
        proteinGroup.add(mesh);
        helices.push(mesh);

        // Connecting extracellular/intracellular loop arc
        const nextAngle = ((i + 1) / helixCount) * Math.PI * 2;
        const top = i % 2 === 0;
        const yEnd = top ? 1.72 : -1.72;
        const yMid = top ? 2.28 : -2.28;
        const midAngle = (angle + nextAngle) / 2;
        const loopCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(angle) * radius, yEnd, Math.sin(angle) * radius),
          new THREE.Vector3(Math.cos(midAngle) * (radius * 1.18), yMid, Math.sin(midAngle) * (radius * 1.18)),
          new THREE.Vector3(Math.cos(nextAngle) * radius, yEnd, Math.sin(nextAngle) * radius),
        ]);
        const loopMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(loopCurve, 12, 0.065, 8, false)), loopMat);
        proteinGroup.add(loopMesh);
      }

      // Intracellular pocket collar ring
      const collar = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.62, 0.06, 10, 28)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.55 })),
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.65, 0);
      proteinGroup.add(collar);
    }
    threeScene.add(proteinGroup);

    // 2. Instanced phospholipid bilayer
    if (config.membranePresent) {
      const positions: Array<{ x: number; z: number; s: number }> = [];
      for (let gx = -9; gx <= 9; gx++) {
        for (let gz = -4; gz <= 4; gz++) {
          const x = gx * 0.58 + (gz % 2 === 0 ? 0 : 0.28);
          const z = gz * 0.58;
          if (Math.hypot(x, z) < 1.9) continue;
          positions.push({ x, z, s: 0.9 + ((Math.abs(gx * 7 + gz * 13) % 5) * 0.05) });
        }
      }
      const headGeo = trackGeo(new THREE.SphereGeometry(0.19, 10, 8));
      const headMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.48,
          metalness: 0.15,
        }),
      );
      const tailGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 6));
      const tailMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          roughness: 0.78,
          metalness: 0.02,
          transparent: true,
          opacity: 0.62,
        }),
      );
      const totalHeads = positions.length * 2;
      const headInst = new THREE.InstancedMesh(headGeo, headMat, totalHeads);
      const tailInst = new THREE.InstancedMesh(tailGeo, tailMat, totalHeads);
      let idx = 0;
      for (const p of positions) {
        for (const side of [-1, 1]) {
          _scale.set(p.s, p.s, p.s);
          _quat.identity();
          _vec3.set(p.x, side * 0.88, p.z);
          _mat4.compose(_vec3, _quat, _scale);
          headInst.setMatrixAt(idx, _mat4);
          _color.setHex(side > 0 ? 0x3b6fa0 : 0x2d557a).offsetHSL(0, 0, (p.s - 1) * 0.2);
          headInst.setColorAt(idx, _color);

          _vec3.set(p.x, side * 0.42, p.z);
          _scale.set(1, 1, 1);
          _mat4.compose(_vec3, _quat, _scale);
          tailInst.setMatrixAt(idx, _mat4);
          idx++;
        }
      }
      headInst.instanceMatrix.needsUpdate = true;
      if (headInst.instanceColor) headInst.instanceColor.needsUpdate = true;
      headInst.computeBoundingSphere();
      tailInst.instanceMatrix.needsUpdate = true;
      tailInst.computeBoundingSphere();
      threeScene.add(headInst, tailInst);
    }

    // 3. Composite multi-part ball-and-stick drug ligand
    const ligandGroup = new THREE.Group();
    const atomCoreMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: ligandColor,
        roughness: 0.16,
        metalness: 0.25,
        clearcoat: 0.9,
      }),
    );
    const atomAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        roughness: 0.28,
        metalness: 0.55,
      }),
    );
    const bondMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.5 }));
    const atomGeo = trackGeo(new THREE.IcosahedronGeometry(0.16, 1));
    const sideGeo = trackGeo(new THREE.SphereGeometry(0.12, 12, 10));
    const bondGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8));

    const ringR = 0.34;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const atom = new THREE.Mesh(atomGeo, i % 2 === 0 ? atomCoreMat : atomAccentMat);
      atom.position.set(Math.cos(a) * ringR, 0, Math.sin(a) * ringR);
      ligandGroup.add(atom);

      const na = ((i + 1) / 6) * Math.PI * 2;
      const bond = new THREE.Mesh(bondGeo, bondMat);
      bond.position.set(((Math.cos(a) + Math.cos(na)) * ringR) / 2, 0, ((Math.sin(a) + Math.sin(na)) * ringR) / 2);
      bond.rotation.z = Math.PI / 2;
      bond.rotation.y = -(a + Math.PI / 6);
      ligandGroup.add(bond);
    }
    const tailAtom = new THREE.Mesh(sideGeo, atomCoreMat);
    tailAtom.position.set(0.56, 0.22, 0);
    const tailAtom2 = new THREE.Mesh(sideGeo, atomAccentMat);
    tailAtom2.position.set(-0.56, -0.2, 0.14);
    ligandGroup.add(tailAtom, tailAtom2);
    ligandGroup.position.set(0, stateRef.current.docked ? 0.65 : 2.85, 0);
    threeScene.add(ligandGroup);

    // 4. Floating ion spheres
    const ionGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
    const ionColors = [0x38bdf8, 0xfbbf24, 0xe2e8f0];
    const ions: Array<{ mesh: THREE.Mesh; phase: number; offsetX: number; offsetZ: number }> = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        ionGeo,
        trackMat(new THREE.MeshStandardMaterial({ color: ionColors[i % ionColors.length], roughness: 0.25, metalness: 0.45 })),
      );
      threeScene.add(m);
      ions.push({
        mesh: m,
        phase: i / 6,
        offsetX: Math.cos(i * 2.1) * 0.28,
        offsetZ: Math.sin(i * 2.1) * 0.28,
      });
    }

    // 5. Dedicated invisible raycast proxies on layer 1
    const proxyMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const proteinProxy = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 1.45, 3.6, 12)), proxyMat);
    proteinProxy.layers.set(1);
    proteinProxy.userData = { part: 'target' };
    proteinGroup.add(proteinProxy);

    const ligandProxy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 10, 8)), proxyMat);
    ligandProxy.layers.set(1);
    ligandProxy.userData = { part: 'ligand' };
    ligandGroup.add(ligandProxy);

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();

    const handleClick = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([ligandProxy, proteinProxy], false);
      if (hits.length > 0) {
        const part = hits[0].object.userData['part'];
        const cfg = stateRef.current.config;
        if (part === 'ligand') {
          stateRef.current.onInspect({
            title: cfg.ligandLabel,
            subtitle: stateRef.current.docked ? 'Docked in active pocket' : 'Approaching target',
            detail: `Interacts with ${cfg.bindingSiteLabel} of ${cfg.targetLabel}.`,
          });
        } else {
          stateRef.current.onInspect({
            title: cfg.targetLabel,
            subtitle: cfg.bindingSiteLabel,
            detail:
              stateRef.current.receptorState === 'off_target'
                ? cfg.offTargetNote
                : `Schematic 3D molecular assembly (${cfg.architecture.replace('_', ' ')}). Drag to orbit and scroll to zoom.`,
          });
        }
      }
    };
    renderer.domElement.addEventListener('click', handleClick);

    if (!isSoftwareGl) {
      renderer.compile(threeScene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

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

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;

      const st = stateRef.current;
      const desiredBg = st.isDark ? 0x070c18 : 0xf1f5f9;
      if ((threeScene.background as THREE.Color).getHex() !== desiredBg) {
        (threeScene.background as THREE.Color).setHex(desiredBg);
        (threeScene.fog as THREE.FogExp2).color.setHex(desiredBg);
      }

      if (st.isPlaying) {
        elapsed += dt * Math.max(0.25, st.speed);
        proteinGroup.rotation.y += dt * 0.22 * Math.max(0.25, st.speed);
      }

      // Smoothly damp ligand into or out of binding pocket
      const targetY = st.docked ? 0.62 : 2.7 + Math.sin(elapsed * 2) * 0.2;
      ligandGroup.position.y = THREE.MathUtils.damp(ligandGroup.position.y, targetY, 5, dt);
      ligandGroup.rotation.y += dt * (st.docked ? 0.22 : 0.7) * (st.isPlaying ? st.speed : 0);
      ligandGroup.rotation.x = THREE.MathUtils.damp(ligandGroup.rotation.x, st.docked ? 0.28 : 0.65, 4, dt);

      // Subtle conformational gating on transmembrane helices
      const isClosed = st.receptorState === 'blocked' || st.receptorState === 'inhibited';
      const isOpen = st.receptorState === 'activated' || st.receptorState === 'hyperactive';
      const targetTilt = isClosed ? 0.04 : isOpen ? 0.28 : 0.16;
      const targetColorHex =
        isClosed || st.receptorState === 'off_target'
          ? 0xe11d48
          : st.receptorState === 'activated'
            ? 0x10b981
            : st.receptorState === 'hyperactive'
              ? 0xf59e0b
              : primaryColor.getHex();
      _color.setHex(targetColorHex);
      proteinMat.color.lerp(_color, 1 - Math.exp(-4 * dt));

      for (const h of helices) {
        if (typeof h.userData['baseAngle'] === 'number') {
          const a = h.userData['baseAngle'] as number;
          h.rotation.z = THREE.MathUtils.damp(h.rotation.z, Math.cos(a) * targetTilt, 4, dt);
          h.rotation.x = THREE.MathUtils.damp(h.rotation.x, -Math.sin(a) * targetTilt, 4, dt);
        }
      }

      // Animate ions through pore (or trapped above if blocked)
      for (const ion of ions) {
        const t = (elapsed * (isOpen ? 0.55 : 0.3) + ion.phase) % 1;
        if (isClosed) {
          ion.mesh.position.set(
            ion.offsetX * 2.2 + Math.sin(elapsed * 2 + ion.phase * 10) * 0.2,
            2.1 + Math.cos(elapsed * 2.5 + ion.phase * 8) * 0.35,
            ion.offsetZ * 2.2,
          );
        } else {
          const y = 2.6 - t * 5.2;
          ion.mesh.position.set(ion.offsetX, y, ion.offsetZ);
        }
      }

      controls.update();
      renderer.render(threeScene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [config.architecture, config.membranePresent, config.primaryHex, config.ligandHex]);

  if (webglUnavailable) {
    return (
      <div className="min-h-[420px] lg:min-h-[465px] flex items-center justify-center p-8 bg-slate-100 dark:bg-[#080e1a] text-center">
        <div className="max-w-sm space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">3D WebGL view unavailable</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Your browser graphics context does not support WebGL. Switch to the 2D Cellular Stage or Pathway Flowchart to explore the complete animation.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] sm:h-[430px] lg:h-[465px] bg-slate-100 dark:bg-[#070c18]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {/* Solid/rgba compact bottom caption (no backdrop-blur over WebGL) */}
      <div className="absolute left-3 right-3 bottom-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-slate-950/88 text-slate-100 border border-slate-800 text-xs pointer-events-none">
        <div className="truncate">
          <span className="font-semibold text-cyan-300">{config.ligandLabel}</span>
          <span className="mx-1.5 text-slate-500">·</span>
          <span>{config.targetLabel}</span>
          <span className="mx-1.5 text-slate-500">·</span>
          <span className="font-mono text-[11px] text-slate-300">
            {scene.ligandDocked ? '● Docked' : '○ Unbound'}
          </span>
        </div>
        <span className="text-[11px] text-slate-400">Drag to rotate · Scroll to zoom · Click to inspect</span>
      </div>
    </div>
  );
};
