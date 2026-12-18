import * as THREE from 'three';
import type { ThreeDConfig } from '../../../types/pharmacology';

export interface GeometryTracker {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

export interface MetaballLobe {
  x: number;
  y: number;
  z: number;
  r: number;
}

export interface HelixBuildEntry {
  mesh: THREE.Mesh;
  baseAngle: number;
  baseRadius: number;
  basePos: THREE.Vector3;
  baseTiltX: number;
  baseTiltZ: number;
  isSubunit?: 'left' | 'right';
}

export interface ProteinAssembly {
  group: THREE.Group;
  ribbonGroup: THREE.Group;
  glassFrontMesh: THREE.Mesh;
  glassBackMesh: THREE.Mesh;
  wireframeMesh: THREE.Mesh;
  pocketRingMesh: THREE.Mesh;
  pocketGlowSprite: THREE.Sprite;
  effectorGroup: THREE.Group;
  helices: HelixBuildEntry[];
  mutationGroup: THREE.Group;
  mutationBeacons: THREE.Sprite[];
  mutationLockRings: THREE.Mesh[];
  pocketLocalPos: THREE.Vector3;
  holeRadius: number;
  antibodyTargets: THREE.Vector3[];
  loopMat: THREE.MeshPhysicalMaterial;
}

export interface SignalingSystem {
  group: THREE.Group;
  curves: THREE.CatmullRomCurve3[];
  beads: Array<{ sprite: THREE.Sprite; curveIdx: number; phase: number; speedMul: number }>;
  material: THREE.ShaderMaterial;
}

export function isAntibodyDrug(
  config: ThreeDConfig,
  drugName?: string,
  drugClass?: string,
): boolean {
  const hay = `${config.ligandLabel} ${drugName ?? ''} ${drugClass ?? ''}`;
  return /\b[a-z]{3,}mab\b|\b[a-z]{3,}cept\b|monoclonal|antibody|immunoglobulin/i.test(hay);
}

/** Deterministic pseudo-random helper in [0, 1) */
function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const RIBBON_PALETTE = [
  new THREE.Color(0xe05a3f), // warm coral N-terminus
  new THREE.Color(0xf08c32), // rich amber
  new THREE.Color(0xfbbf45), // luminous honey-gold
  new THREE.Color(0xf6a05a), // warm apricot
  new THREE.Color(0xd9664a), // deep terracotta-coral
];

function sampleRibbonGradient(t: number, out: THREE.Color): THREE.Color {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (RIBBON_PALETTE.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const c0 = RIBBON_PALETTE[idx];
  const c1 = RIBBON_PALETTE[Math.min(RIBBON_PALETTE.length - 1, idx + 1)];
  return out.copy(c0).lerp(c1, frac);
}

/**
 * Generates an elliptical coiled ribbon BufferGeometry swept using a twist-free
 * rotation-minimizing (parallel-transport) frame, with smooth vertex color gradients
 * and an optional second "unfolded / tangled coil" morph target geometry.
 */
function buildFlattenedRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  rx: number,
  ry: number,
  radialSegments: number,
  colorOffset: number,
  unfoldCurve?: THREE.CatmullRomCurve3,
): THREE.BufferGeometry {
  const frames = computeParallelFrames(curve, tubularSegments);
  const positions = new Float32Array((tubularSegments + 1) * (radialSegments + 1) * 3);
  const normals = new Float32Array((tubularSegments + 1) * (radialSegments + 1) * 3);
  const colors = new Float32Array((tubularSegments + 1) * (radialSegments + 1) * 3);
  const uvs = new Float32Array((tubularSegments + 1) * (radialSegments + 1) * 2);
  const indices: number[] = [];

  const unfoldFrames = unfoldCurve ? computeParallelFrames(unfoldCurve, tubularSegments) : null;
  const unfoldPositions = unfoldCurve
    ? new Float32Array((tubularSegments + 1) * (radialSegments + 1) * 3)
    : null;

  const p = new THREE.Vector3();
  const up = new THREE.Vector3();
  const n = new THREE.Vector3();
  const col = new THREE.Color();

  let vIdx = 0;
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Gently taper ribbon ends into loops
    const taper = 0.72 + 0.28 * Math.sin(u * Math.PI);
    const curRx = rx * taper;
    const curRy = ry * taper;
    // Slight smooth helical twist so flat glossy ribbon ribbon-face always catches key light
    const roll = u * Math.PI * 1.6;
    const cosR = Math.cos(roll);
    const sinR = Math.sin(roll);

    sampleRibbonGradient((u * 0.72 + colorOffset) % 1, col);

    if (unfoldCurve && unfoldFrames) {
      unfoldCurve.getPointAt(u, up);
    }

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);

      const lx = cv * curRx;
      const ly = sv * curRy;
      const wx = lx * cosR - ly * sinR;
      const wy = lx * sinR + ly * cosR;

      positions[vIdx * 3] = p.x + wx * N.x + wy * B.x;
      positions[vIdx * 3 + 1] = p.y + wx * N.y + wy * B.y;
      positions[vIdx * 3 + 2] = p.z + wx * N.z + wy * B.z;

      const nlx = cv / Math.max(curRx, 0.001);
      const nly = sv / Math.max(curRy, 0.001);
      const nwx = nlx * cosR - nly * sinR;
      const nwy = nlx * sinR + nly * cosR;
      n.set(nwx * N.x + nwy * B.x, nwx * N.y + nwy * B.y, nwx * N.z + nwy * B.z).normalize();
      normals[vIdx * 3] = n.x;
      normals[vIdx * 3 + 1] = n.y;
      normals[vIdx * 3 + 2] = n.z;

      colors[vIdx * 3] = col.r;
      colors[vIdx * 3 + 1] = col.g;
      colors[vIdx * 3 + 2] = col.b;

      uvs[vIdx * 2] = u;
      uvs[vIdx * 2 + 1] = j / radialSegments;

      if (unfoldPositions && unfoldFrames) {
        const uN = unfoldFrames.normals[i];
        const uB = unfoldFrames.binormals[i];
        const ux = cv * (curRx * 0.72);
        const uy = sv * (curRy * 0.9);
        unfoldPositions[vIdx * 3] = up.x + ux * uN.x + uy * uB.x;
        unfoldPositions[vIdx * 3 + 1] = up.y + ux * uN.y + uy * uB.y;
        unfoldPositions[vIdx * 3 + 2] = up.z + ux * uN.z + uy * uB.z;
      }

      vIdx++;
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  if (unfoldPositions) {
    geo.morphAttributes.position = [new THREE.BufferAttribute(unfoldPositions, 3)];
  }
  geo.computeBoundingSphere();
  return geo;
}

function computeParallelFrames(
  curve: THREE.CatmullRomCurve3,
  segments: number,
): { tangents: THREE.Vector3[]; normals: THREE.Vector3[]; binormals: THREE.Vector3[] } {
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i++) {
    tangents.push(curve.getTangentAt(i / segments).normalize());
  }

  const firstN = new THREE.Vector3(1, 0, 0);
  if (Math.abs(tangents[0].dot(firstN)) > 0.9) firstN.set(0, 0, 1);
  firstN.crossVectors(tangents[0], firstN).normalize();
  normals.push(firstN);
  binormals.push(new THREE.Vector3().crossVectors(tangents[0], firstN).normalize());

  const axis = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 1; i <= segments; i++) {
    const prevT = tangents[i - 1];
    const curT = tangents[i];
    axis.crossVectors(prevT, curT);
    const sinLen = axis.length();
    const nextN = normals[i - 1].clone();
    if (sinLen > 1e-5) {
      axis.divideScalar(sinLen);
      const angle = Math.acos(Math.max(-1, Math.min(1, prevT.dot(curT))));
      q.setFromAxisAngle(axis, angle);
      nextN.applyQuaternion(q).normalize();
    }
    normals.push(nextN);
    binormals.push(new THREE.Vector3().crossVectors(curT, nextN).normalize());
  }
  return { tangents, normals, binormals };
}

/** Polynomial smooth minimum for organic metaball blending */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Smooth subtraction: carves a concave binding pocket cleft into the surface shell */
function ssub(dShape: number, dCut: number, k: number): number {
  const h = Math.max(k - Math.abs(-dCut - dShape), 0) / k;
  return Math.max(dShape, -dCut) + h * h * k * 0.25;
}

/**
 * Sculpts a unified, lobular solvent-excluded molecular surface envelope
 * wrapping the provided metaball lobes, with a carved concave binding pocket.
 */
function buildSculptedSurfaceGeometry(
  lobes: MetaballLobe[],
  pocketPos: THREE.Vector3,
  pocketCutRadius: number,
  detail: number,
  centerOffsetY = 0,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  const evalSdf = (x: number, y: number, z: number): number => {
    let d = 1e6;
    for (let i = 0; i < lobes.length; i++) {
      const l = lobes[i];
      const dx = x - l.x;
      const dy = y - l.y;
      const dz = z - l.z;
      const sd = Math.sqrt(dx * dx + dy * dy + dz * dz) - l.r;
      d = i === 0 ? sd : smin(d, sd, 0.58);
    }
    // Carve concave active binding pocket
    const px = x - pocketPos.x;
    const py = y - (pocketPos.y + 0.18);
    const pz = z - pocketPos.z;
    const pocketSd = Math.sqrt(px * px + py * py * 0.72 + pz * pz) - pocketCutRadius;
    d = ssub(d, pocketSd, 0.34);

    // Subtle organic molecular solvent-surface dimpling
    const bump =
      (Math.sin(x * 3.1 + y * 2.2) *
        Math.cos(z * 2.9 - y * 1.8) +
        0.45 * Math.sin(x * 5.7 - z * 4.8 + y * 3.6)) *
      0.032;
    return d + bump;
  };

  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const cache = new Map<string, [number, number, number, number, number, number]>();
  const eps = 0.03;

  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i);
    const dy = pos.getY(i);
    const dz = pos.getZ(i);
    const key = `${Math.round(dx * 10000)},${Math.round(dy * 10000)},${Math.round(dz * 10000)}`;
    const hit = cache.get(key);
    if (hit) {
      pos.setXYZ(i, hit[0], hit[1], hit[2]);
      norm.setXYZ(i, hit[3], hit[4], hit[5]);
      continue;
    }

    const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const rx = dx / len;
    const ry = dy / len;
    const rz = dz / len;

    // Start outside the bounding sphere and march inward to hit the outer envelope cleanly
    let r = 4.2;
    for (let step = 0; step < 18; step++) {
      const d = evalSdf(rx * r, ry * r + centerOffsetY, rz * r);
      r -= d * 0.72;
      if (Math.abs(d) < 0.008 || r < 0.45) break;
    }
    r = Math.max(0.55, Math.min(3.9, r));
    const wx = rx * r;
    const wy = ry * r + centerOffsetY;
    const wz = rz * r;

    // Smooth analytical SDF gradient normal (avoids flat facets on non-indexed icosphere)
    const gx = evalSdf(wx + eps, wy, wz) - evalSdf(wx - eps, wy, wz);
    const gy = evalSdf(wx, wy + eps, wz) - evalSdf(wx, wy - eps, wz);
    const gz = evalSdf(wx, wy, wz + eps) - evalSdf(wx, wy, wz - eps);
    const gLen = Math.sqrt(gx * gx + gy * gy + gz * gz);
    const nx = gLen > 1e-5 ? gx / gLen : rx;
    const ny = gLen > 1e-5 ? gy / gLen : ry;
    const nz = gLen > 1e-5 ? gz / gLen : rz;

    cache.set(key, [wx, wy, wz, nx, ny, nz]);
    pos.setXYZ(i, wx, wy, wz);
    norm.setXYZ(i, nx, ny, nz);
  }

  pos.needsUpdate = true;
  norm.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds the complete dual-layer protein assembly for any of the 6 architectures:
 * - Solid glossy coiled alpha-helix ribbons (with unfold morph targets & connecting loops)
 * - Sculpted dual-pass Fresnel translucent glass outer surface shell (back + front)
 * - Crisp triangular in-silico wireframe mesh overlay
 * - Active binding pocket glow sprite & docking indicator torus
 * - Intracellular G-protein / effector cluster
 * - Glowing point-mutation anchor beacons + rigid locking rings
 */
export function buildProteinAssembly(
  config: ThreeDConfig,
  ribbonMat: THREE.MeshPhysicalMaterial,
  glassFrontMat: THREE.ShaderMaterial,
  glassBackMat: THREE.ShaderMaterial,
  wireframeMat: THREE.ShaderMaterial,
  glowTex: THREE.CanvasTexture,
  tracker: GeometryTracker,
  isSoftwareGl: boolean,
): ProteinAssembly {
  const { trackGeo, trackMat } = tracker;
  const group = new THREE.Group();
  const ribbonGroup = new THREE.Group();
  group.add(ribbonGroup);

  const loopMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6a76c,
      roughness: 0.36,
      metalness: 0.12,
      clearcoat: 0.55,
      clearcoatRoughness: 0.24,
      emissive: 0x5c2c16,
      emissiveIntensity: 0.28,
    }),
  );

  const helices: HelixBuildEntry[] = [];
  const lobes: MetaballLobe[] = [];
  const antibodyTargets: THREE.Vector3[] = [];
  let pocketLocalPos = new THREE.Vector3(0, 0.92, 0.05);
  let pocketCutRadius = 0.68;
  let holeRadius = 1.98;
  let shellCenterY = 0.0;

  if (config.architecture === 'enzyme_dimer') {
    // Twin-lobed catalytic homodimer (e.g., COX-1, HMG-CoA reductase)
    holeRadius = 2.38;
    pocketLocalPos = new THREE.Vector3(0, 0.55, 0.38);
    pocketCutRadius = 0.72;
    shellCenterY = 0.05;

    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const sign = sideIdx === 0 ? -1 : 1;
      const cx = sign * 1.12;
      for (let h = 0; h < 4; h++) {
        const a = (h / 4) * Math.PI * 2 + sideIdx * 0.55;
        const localR = 0.52;
        const pts: THREE.Vector3[] = [];
        const uPts: THREE.Vector3[] = [];
        for (let s = 0; s <= 32; s++) {
          const t = s / 32;
          const y = -1.25 + t * 2.55;
          const coil = t * Math.PI * 10 + h * 1.4;
          const cr = 0.24;
          const curveBias = Math.sin(t * Math.PI) * 0.18 * sign;
          pts.push(
            new THREE.Vector3(
              Math.cos(coil) * cr + curveBias,
              y,
              Math.sin(coil) * cr,
            ),
          );
          // Tangled unfolded coil morph target
          const uCoil = t * Math.PI * 3.8 + h * 2.1 + sideIdx;
          const spread = 0.48 + Math.sin(t * Math.PI) * 0.72;
          uPts.push(
            new THREE.Vector3(
              Math.cos(uCoil) * spread + sign * 0.45 * Math.sin(t * 4.2 + h),
              -1.6 + t * 3.1 + Math.cos(t * 6.5 + h) * 0.28,
              Math.sin(uCoil * 1.3) * spread,
            ),
          );
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const uCurve = new THREE.CatmullRomCurve3(uPts);
        const geo = trackGeo(
          buildFlattenedRibbonGeometry(curve, 84, 0.135, 0.056, 8, (h * 0.23 + sideIdx * 0.41) % 1, uCurve),
        );
        const mesh = new THREE.Mesh(geo, ribbonMat);
        const px = cx + Math.cos(a) * localR;
        const pz = Math.sin(a) * localR;
        const tiltZ = -sign * 0.16 + Math.cos(a) * 0.1;
        const tiltX = -Math.sin(a) * 0.12;
        mesh.position.set(px, 0, pz);
        mesh.rotation.set(tiltX, a * 0.4, tiltZ);
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        mesh.morphTargetInfluences = [0];
        ribbonGroup.add(mesh);
        helices.push({
          mesh,
          baseAngle: a,
          baseRadius: localR,
          basePos: new THREE.Vector3(px, 0, pz),
          baseTiltX: tiltX,
          baseTiltZ: tiltZ,
          isSubunit: sign < 0 ? 'left' : 'right',
        });

        lobes.push({ x: px, y: 0.75, z: pz, r: 0.76 });
        lobes.push({ x: px, y: -0.05, z: pz, r: 0.8 });
        lobes.push({ x: px, y: -0.82, z: pz, r: 0.72 });
      }
      antibodyTargets.push(new THREE.Vector3(sign * 1.18, 1.95, 0.15));
    }

    // Dimer interface bridge coils
    for (let b = 0; b < 3; b++) {
      const bz = (b - 1) * 0.42;
      const by = -0.65 + Math.abs(b - 1) * 0.35;
      const bridgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.05, by, bz),
        new THREE.Vector3(-0.35, by - 0.32, bz * 1.25),
        new THREE.Vector3(0.35, by - 0.32, -bz * 1.1),
        new THREE.Vector3(1.05, by, -bz * 0.6),
      ]);
      const bridgeMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(bridgeCurve, 24, 0.068, 8, false)),
        loopMat,
      );
      ribbonGroup.add(bridgeMesh);
    }
    lobes.push({ x: 0, y: -0.72, z: 0, r: 0.86 });
    lobes.push({ x: 0, y: 0.02, z: -0.52, r: 0.78 });
  } else if (config.architecture === 'ribosome_dna') {
    // Double-helix / ribosomal ribonucleoprotein scaffold
    holeRadius = 2.05;
    pocketLocalPos = new THREE.Vector3(0, 0.55, 0.55);
    pocketCutRadius = 0.68;
    for (let strand = 0; strand < 2; strand++) {
      const phase = strand * Math.PI;
      const pts: THREE.Vector3[] = [];
      const uPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 44; s++) {
        const t = s / 44;
        const y = -2.0 + t * 4.0;
        const ang = t * Math.PI * 3.5 + phase;
        const r = 0.86;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
        uPts.push(
          new THREE.Vector3(
            Math.cos(ang * 0.65) * (1.25 + Math.sin(t * 7 + strand) * 0.38),
            y * 0.85 + Math.cos(t * 5) * 0.25,
            Math.sin(ang * 0.85) * (1.15 + Math.cos(t * 6) * 0.32),
          ),
        );
        if (s % 6 === 0) {
          lobes.push({ x: Math.cos(ang) * r * 0.85, y, z: Math.sin(ang) * r * 0.85, r: 0.76 });
        }
      }
      const geo = trackGeo(
        buildFlattenedRibbonGeometry(
          new THREE.CatmullRomCurve3(pts),
          96,
          0.18,
          0.072,
          8,
          strand * 0.45,
          new THREE.CatmullRomCurve3(uPts),
        ),
      );
      const mesh = new THREE.Mesh(geo, ribbonMat);
      mesh.morphTargetInfluences = [0];
      ribbonGroup.add(mesh);
      helices.push({
        mesh,
        baseAngle: phase,
        baseRadius: 0.86,
        basePos: new THREE.Vector3(0, 0, 0),
        baseTiltX: 0,
        baseTiltZ: 0,
      });
    }
    // Base-pair rung coils
    for (let r = 0; r < 10; r++) {
      const t = (r + 0.5) / 10;
      const y = -1.9 + t * 3.8;
      const ang = t * Math.PI * 3.5;
      const rungCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.82, y, Math.sin(ang) * 0.82),
        new THREE.Vector3(0, y + 0.04, 0),
        new THREE.Vector3(-Math.cos(ang) * 0.82, y, -Math.sin(ang) * 0.82),
      ]);
      ribbonGroup.add(
        new THREE.Mesh(trackGeo(new THREE.TubeGeometry(rungCurve, 12, 0.052, 8, false)), loopMat),
      );
    }
    antibodyTargets.push(new THREE.Vector3(-0.75, 2.25, 0.25), new THREE.Vector3(0.82, 2.15, -0.15));
  } else {
    // Transmembrane helical bundle: gpcr_7tm (7), transporter_pore / pump_atpase (8), ion_channel (6)
    const helixCount =
      config.architecture === 'transporter_pore' || config.architecture === 'pump_atpase'
        ? 8
        : config.architecture === 'ion_channel'
          ? 6
          : 7;
    const baseBundleR =
      config.architecture === 'ion_channel'
        ? 1.02
        : config.architecture === 'transporter_pore' || config.architecture === 'pump_atpase'
          ? 1.18
          : 1.08;
    holeRadius = baseBundleR + 0.92;
    pocketLocalPos = new THREE.Vector3(0, 0.96, 0.06);
    pocketCutRadius = config.architecture === 'ion_channel' ? 0.58 : 0.72;
    shellCenterY = 0.02;

    const helixTops: THREE.Vector3[] = [];
    const helixBots: THREE.Vector3[] = [];

    for (let i = 0; i < helixCount; i++) {
      const frac = i / helixCount;
      // Slightly organic elliptical GPCR footprint rather than sterile perfect circle
      const angle = frac * Math.PI * 2 + (config.architecture === 'gpcr_7tm' ? Math.sin(i * 1.9) * 0.1 : 0);
      const radius = baseBundleR * (0.92 + 0.16 * hash01(i * 17 + 3));
      const height = 3.25 + (hash01(i * 11 + 7) - 0.5) * 0.55;
      const yOffset = (hash01(i * 23 + 5) - 0.5) * 0.24;

      const pts: THREE.Vector3[] = [];
      const uPts: THREE.Vector3[] = [];
      const turns = 6.2 + Math.floor(hash01(i * 13) * 2);

      for (let s = 0; s <= 40; s++) {
        const t = s / 40;
        const y = -height / 2 + t * height;
        const coil = t * Math.PI * 2 * turns + i * 1.1;
        const coilR = 0.24;
        // Subtle transmembrane kink near mid-plane (classic proline kink!)
        const kink = Math.sin(t * Math.PI) * 0.14 * (i % 2 === 0 ? 1 : -0.7);
        pts.push(new THREE.Vector3(Math.cos(coil) * coilR + kink, y, Math.sin(coil) * coilR));

        // Relaxed unfolded/tangled random coil morph target
        const uAng = t * Math.PI * 3.1 + i * 2.3;
        const outDirX = Math.cos(angle);
        const outDirZ = Math.sin(angle);
        const splay = (0.35 + Math.abs(t - 0.5) * 1.45) * (0.85 + 0.3 * hash01(i * 31));
        uPts.push(
          new THREE.Vector3(
            outDirX * splay + Math.cos(uAng) * 0.52,
            y * 0.88 + Math.sin(t * 7.4 + i) * 0.32,
            outDirZ * splay + Math.sin(uAng * 1.25) * 0.52,
          ),
        );
      }

      const curve = new THREE.CatmullRomCurve3(pts);
      const uCurve = new THREE.CatmullRomCurve3(uPts);
      const geo = trackGeo(
        buildFlattenedRibbonGeometry(curve, 96, 0.142, 0.058, 8, frac * 0.95, uCurve),
      );
      const mesh = new THREE.Mesh(geo, ribbonMat);

      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      const tiltMag = 0.17 + (i % 2) * 0.05;
      const tiltZ = Math.cos(angle) * tiltMag;
      const tiltX = -Math.sin(angle) * tiltMag;

      mesh.position.set(px, yOffset, pz);
      mesh.rotation.set(tiltX, -angle * 0.3, tiltZ);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      mesh.morphTargetInfluences = [0];
      ribbonGroup.add(mesh);

      helices.push({
        mesh,
        baseAngle: angle,
        baseRadius: radius,
        basePos: new THREE.Vector3(px, yOffset, pz),
        baseTiltX: tiltX,
        baseTiltZ: tiltZ,
      });

      const topX = Math.cos(angle) * (radius - tiltMag * 0.72);
      const topZ = Math.sin(angle) * (radius - tiltMag * 0.72);
      const topY = yOffset + height * 0.48;
      const botX = Math.cos(angle) * (radius + tiltMag * 0.72);
      const botZ = Math.sin(angle) * (radius + tiltMag * 0.72);
      const botY = yOffset - height * 0.48;
      helixTops.push(new THREE.Vector3(topX, topY, topZ));
      helixBots.push(new THREE.Vector3(botX, botY, botZ));

      // Place metaball lobes along the helix spine for the unified sculpted glass envelope
      lobes.push({ x: topX * 1.02, y: topY - 0.12, z: topZ * 1.02, r: 0.68 });
      lobes.push({ x: px * 0.98, y: yOffset, z: pz * 0.98, r: 0.72 });
      lobes.push({ x: botX * 0.98, y: botY + 0.12, z: botZ * 0.98, r: 0.66 });
    }

    // Extracellular & intracellular connecting loops (alternating ECL / ICL arcs)
    for (let i = 0; i < helixCount; i++) {
      const next = (i + 1) % helixCount;
      const isTop = i % 2 === 0;
      const p0 = isTop ? helixTops[i] : helixBots[i];
      const p2 = isTop ? helixTops[next] : helixBots[next];
      const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
      const flare = isTop ? 1.24 : 1.18;
      mid.x *= flare;
      mid.z *= flare;
      mid.y += isTop ? 0.56 + (i % 3) * 0.12 : -0.52 - (i % 2) * 0.14;
      const loopCurve = new THREE.CatmullRomCurve3([p0.clone(), mid, p2.clone()]);
      const loopMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(loopCurve, 18, 0.058, 8, false)),
        loopMat,
      );
      ribbonGroup.add(loopMesh);

      if (isTop) {
        antibodyTargets.push(mid.clone().add(new THREE.Vector3(0, 0.25, 0)));
      }
    }

    // Amphipathic intracellular Helix 8 for GPCRs / intracellular nucleotide domain for ATPase
    if (config.architecture === 'gpcr_7tm') {
      const h8Pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 18; s++) {
        const t = s / 18;
        const a = t * Math.PI * 5;
        h8Pts.push(new THREE.Vector3(0.45 + t * 1.15, -1.78 + Math.cos(a) * 0.14, 0.35 + Math.sin(a) * 0.14));
      }
      const h8Geo = trackGeo(
        buildFlattenedRibbonGeometry(new THREE.CatmullRomCurve3(h8Pts), 36, 0.11, 0.048, 8, 0.65),
      );
      ribbonGroup.add(new THREE.Mesh(h8Geo, ribbonMat));
    } else if (config.architecture === 'pump_atpase') {
      const atpPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 22; s++) {
        const t = s / 22;
        const a = t * Math.PI * 6;
        atpPts.push(
          new THREE.Vector3(
            Math.cos(t * Math.PI * 2) * 0.62 + Math.cos(a) * 0.12,
            -2.18 + Math.sin(t * Math.PI) * 0.22,
            Math.sin(t * Math.PI * 2) * 0.62 + Math.sin(a) * 0.12,
          ),
        );
      }
      const atpGeo = trackGeo(
        buildFlattenedRibbonGeometry(new THREE.CatmullRomCurve3(atpPts), 48, 0.115, 0.05, 8, 0.35),
      );
      ribbonGroup.add(new THREE.Mesh(atpGeo, ribbonMat));
      lobes.push({ x: 0, y: -2.05, z: 0, r: 0.78 });
    }

    // Central lower core lobe so the sculpted glass envelope closes smoothly around the intracellular floor
    lobes.push({ x: 0, y: -0.92, z: 0, r: 0.72 });
  }

  // Sculpted unified glass outer molecular surface shell (detail 11 => 20*(11+1)^2 = 2,880 crisp uniform tris)
  const shellGeo = trackGeo(
    buildSculptedSurfaceGeometry(lobes, pocketLocalPos, pocketCutRadius, 11, shellCenterY),
  );

  const glassBackMesh = new THREE.Mesh(shellGeo, glassBackMat);
  glassBackMesh.renderOrder = 2;
  glassBackMesh.scale.setScalar(0.992);
  group.add(glassBackMesh);

  const glassFrontMesh = new THREE.Mesh(shellGeo, glassFrontMat);
  glassFrontMesh.renderOrder = 5;
  group.add(glassFrontMesh);

  const wireframeMesh = new THREE.Mesh(shellGeo, wireframeMat);
  wireframeMesh.renderOrder = 6;
  group.add(wireframeMesh);

  // Sync pocket center with shaders
  if (glassFrontMat.uniforms['uPocketPos']) {
    (glassFrontMat.uniforms['uPocketPos'].value as THREE.Vector3).copy(pocketLocalPos);
  }
  if (glassBackMat.uniforms['uPocketPos']) {
    (glassBackMat.uniforms['uPocketPos'].value as THREE.Vector3).copy(pocketLocalPos);
  }
  if (wireframeMat.uniforms['uPocketPos']) {
    (wireframeMat.uniforms['uPocketPos'].value as THREE.Vector3).copy(pocketLocalPos);
  }

  // Active binding-pocket docking ring + lush soft emerald glow sprite
  const pocketRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const pocketRingMesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.58, 0.032, 12, 42)), pocketRingMat);
  pocketRingMesh.rotation.x = Math.PI / 2;
  pocketRingMesh.position.copy(pocketLocalPos);
  pocketRingMesh.renderOrder = 7;
  group.add(pocketRingMesh);

  const pocketSpriteMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x34d399,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const pocketGlowSprite = new THREE.Sprite(pocketSpriteMat);
  pocketGlowSprite.position.copy(pocketLocalPos);
  pocketGlowSprite.scale.set(2.8, 2.8, 1);
  pocketGlowSprite.renderOrder = 4;
  group.add(pocketGlowSprite);

  // Compact intracellular heterotrimeric G-protein / effector cluster (subunits Gα, Gβ, Gγ)
  const effectorGroup = new THREE.Group();
  effectorGroup.position.set(0, -2.08, 0);
  const effSpecs = [
    { x: -0.44, y: -0.18, z: 0.16, r: 0.36, color: 0xd99b66 }, // Gα
    { x: 0.38, y: -0.26, z: 0.1, r: 0.29, color: 0xc27d52 }, // Gβ
    { x: 0.05, y: -0.34, z: -0.36, r: 0.22, color: 0xe6b980 }, // Gγ
  ];
  for (const sp of effSpecs) {
    const subGeo = trackGeo(new THREE.IcosahedronGeometry(sp.r, 2));
    const subMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: sp.color,
        roughness: 0.34,
        metalness: 0.08,
        clearcoat: 0.65,
        emissive: 0x164e63,
        emissiveIntensity: 0.08,
      }),
    );
    const m = new THREE.Mesh(subGeo, subMat);
    m.position.set(sp.x, sp.y, sp.z);
    effectorGroup.add(m);
  }
  effectorGroup.visible = config.membranePresent || config.architecture === 'gpcr_7tm';
  group.add(effectorGroup);

  // Glowing point-mutation anchor beacons + rigid locking rings (revealed in Mutant / Rigid state)
  const mutationGroup = new THREE.Group();
  mutationGroup.visible = false;
  const mutationBeacons: THREE.Sprite[] = [];
  const mutationLockRings: THREE.Mesh[] = [];
  const mutCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.95,
    }),
  );
  const mutCageMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const mutCoreGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 1));
  const mutCageGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));

  const anchorIndices = [0, Math.floor(helices.length / 3), Math.floor((helices.length * 2) / 3), helices.length - 1];
  const anchorHeights = [0.68, -0.32, 0.24, -0.82];
  anchorIndices.forEach((hIdx, idx) => {
    const h = helices[hIdx % Math.max(1, helices.length)];
    if (!h) return;
    const node = new THREE.Group();
    const ox = h.basePos.x * 1.06;
    const oz = h.basePos.z * 1.06;
    node.position.set(ox, anchorHeights[idx % anchorHeights.length], oz);
    node.add(new THREE.Mesh(mutCoreGeo, mutCoreMat));
    node.add(new THREE.Mesh(mutCageGeo, mutCageMat));

    const beaconMat = trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: idx % 2 === 0 ? 0xf43f5e : 0xf59e0b,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const beacon = new THREE.Sprite(beaconMat);
    beacon.scale.set(1.15, 1.15, 1);
    beacon.renderOrder = 8;
    node.add(beacon);
    mutationBeacons.push(beacon);
    mutationGroup.add(node);
  });

  // Rigid crystalline restraint bands encircling the bundle in locked state
  const lockRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfda4af,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  for (const ry of [-0.62, 0.18, 0.86]) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(holeRadius * 0.72, 0.024, 8, 48)),
      lockRingMat,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    ring.renderOrder = 7;
    mutationGroup.add(ring);
    mutationLockRings.push(ring);
  }
  group.add(mutationGroup);

  if (antibodyTargets.length === 0) {
    antibodyTargets.push(new THREE.Vector3(-0.65, 2.0, 0.2), new THREE.Vector3(0.75, 1.95, -0.15));
  }

  return {
    group,
    ribbonGroup,
    glassFrontMesh,
    glassBackMesh,
    wireframeMesh,
    pocketRingMesh,
    pocketGlowSprite,
    effectorGroup,
    helices,
    mutationGroup,
    mutationBeacons,
    mutationLockRings,
    pocketLocalPos,
    holeRadius,
    antibodyTargets,
    loopMat,
  };
}

/**
 * Merges two wavy fatty-acid tail TubeGeometries (one straight-sinuous saturated,
 * one slightly kinked unsaturated) into a single BufferGeometry for instancing.
 */
function buildDualLipidTailGeometry(): THREE.BufferGeometry {
  const mkTail = (offsetX: number, kink: number) => {
    const pts = [
      new THREE.Vector3(offsetX * 0.55, 0.38, 0),
      new THREE.Vector3(offsetX * 1.15, 0.18, 0.025),
      new THREE.Vector3(offsetX * 0.85 - kink, -0.02, -0.025),
      new THREE.Vector3(offsetX * 1.2 + kink * 0.8, -0.22, 0.02),
      new THREE.Vector3(offsetX * 0.75, -0.40, 0),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 9, 0.026, 5, false);
  };

  const t1 = mkTail(-0.055, 0.02);
  const t2 = mkTail(0.055, 0.055);
  const geos = [t1, t2];

  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : 0;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const idx = new Uint16Array(totalIdx);
  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array as Float32Array, vOff * 3);
    norm.set(g.attributes.normal.array as Float32Array, vOff * 3);
    if (g.index) {
      const arr = g.index.array;
      for (let k = 0; k < arr.length; k++) idx[iOff + k] = arr[k] + vOff;
      iOff += arr.length;
    }
    vOff += g.attributes.position.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setIndex(new THREE.BufferAttribute(idx, 1));
  return merged;
}

/**
 * Builds a curved, densely packed, GPU-undulating phospholipid bilayer using
 * just 2 InstancedMesh draw calls (cream/tan spherical heads + paired wavy hydrophobic tails).
 */
export function buildCurvedBilayer(
  holeRadius: number,
  headMat: THREE.MeshStandardMaterial,
  tailMat: THREE.MeshStandardMaterial,
  tracker: GeometryTracker,
  isSoftwareGl: boolean,
): THREE.Group {
  const { trackGeo } = tracker;
  const group = new THREE.Group();

  const cols: Array<{ x: number; z: number; scale: number; yaw: number; phase: number }> = [];
  const spacing = 0.44;
  const rowStep = spacing * 0.866;
  const outerR = 6.9;

  for (let gz = -16; gz <= 16; gz++) {
    for (let gx = -17; gx <= 17; gx++) {
      const x = gx * spacing + (Math.abs(gz) % 2 === 1 ? spacing * 0.5 : 0);
      const z = gz * rowStep;
      // Slightly elliptical horizon extending cleanly wide behind the protein
      const dist = Math.hypot(x * 0.92, z * 1.15);
      if (Math.hypot(x, z) < holeRadius || dist > outerR) continue;
      const seed = gx * 73 + gz * 199;
      cols.push({
        x: x + (hash01(seed) - 0.5) * 0.06,
        z: z + (hash01(seed + 17) - 0.5) * 0.06,
        scale: 0.88 + hash01(seed + 31) * 0.24,
        yaw: hash01(seed + 53) * Math.PI * 2,
        phase: x * 0.72 + z * 0.58 + hash01(seed + 97) * 0.65,
      });
    }
  }

  const total = cols.length * 2;
  const headGeo = trackGeo(new THREE.SphereGeometry(0.168, 12, 9));
  const tailGeo = trackGeo(buildDualLipidTailGeometry());

  const headPhases = new Float32Array(total);
  const headSides = new Float32Array(total);
  const tailPhases = new Float32Array(total);
  const tailSides = new Float32Array(total);

  const headInst = new THREE.InstancedMesh(headGeo, headMat, total);
  const tailInst = new THREE.InstancedMesh(tailGeo, tailMat, total);
  headInst.castShadow = false;
  headInst.receiveShadow = !isSoftwareGl;
  headInst.frustumCulled = false;
  tailInst.frustumCulled = false;
  tailInst.renderOrder = 1;

  const dummyPos = new THREE.Vector3();
  const dummyQuat = new THREE.Quaternion();
  const dummyScale = new THREE.Vector3();
  const dummyMat = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3();
  const yawQuat = new THREE.Quaternion();
  const color = new THREE.Color();

  // Warm organic cream / sand / tan palette for phosphate head groups
  const headTones = [0xecd8bc, 0xe1c7a4, 0xd4b58d, 0xf2e2ca, 0xc9a77e];
  const curvature = 0.026;

  let idx = 0;
  for (let c = 0; c < cols.length; c++) {
    const col = cols[c];
    const r2 = col.x * col.x + col.z * col.z;
    const baseY = -curvature * Math.max(0, r2 - holeRadius * holeRadius * 0.6) - 0.08;
    // Surface normal of the gently arched dome y = -curvature * (x^2 + z^2)
    normal.set(2 * curvature * col.x, 1, 2 * curvature * col.z).normalize();

    for (const side of [-1, 1]) {
      const headOffset = side * 0.88;
      dummyPos.set(
        col.x + normal.x * headOffset,
        baseY + normal.y * headOffset,
        col.z + normal.z * headOffset,
      );
      dummyQuat.setFromUnitVectors(up, normal);
      dummyScale.setScalar(col.scale);
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      headInst.setMatrixAt(idx, dummyMat);

      color.setHex(headTones[(c + (side > 0 ? 0 : 2)) % headTones.length]);
      if (side < 0) color.multiplyScalar(0.84);
      headInst.setColorAt(idx, color);

      headPhases[idx] = col.phase;
      headSides[idx] = side;

      // Paired wavy tail starts just beneath the head and extends inward to the midplane
      const tailOffset = side * 0.42;
      dummyPos.set(
        col.x + normal.x * tailOffset,
        baseY + normal.y * tailOffset,
        col.z + normal.z * tailOffset,
      );
      yawQuat.setFromAxisAngle(up, col.yaw);
      dummyQuat.setFromUnitVectors(up, normal).multiply(yawQuat);
      if (side < 0) {
        dummyScale.set(col.scale, -1, col.scale);
      } else {
        dummyScale.set(col.scale, 1, col.scale);
      }
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      tailInst.setMatrixAt(idx, dummyMat);

      tailPhases[idx] = col.phase;
      tailSides[idx] = side;
      idx++;
    }
  }

  headGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(headPhases, 1));
  headGeo.setAttribute('aSide', new THREE.InstancedBufferAttribute(headSides, 1));
  tailGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(tailPhases, 1));
  tailGeo.setAttribute('aSide', new THREE.InstancedBufferAttribute(tailSides, 1));

  headInst.instanceMatrix.needsUpdate = true;
  if (headInst.instanceColor) headInst.instanceColor.needsUpdate = true;
  tailInst.instanceMatrix.needsUpdate = true;

  // Soft translucent hydrophobic core sheet between leaflets for smooth volumetric depth haze
  const coreGeo = trackGeo(new THREE.RingGeometry(holeRadius * 0.96, outerR * 0.98, 48, 8));
  coreGeo.rotateX(-Math.PI / 2);
  const cPos = coreGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const z = cPos.getZ(i);
    const r2 = x * x + z * z;
    cPos.setY(i, -curvature * Math.max(0, r2 - holeRadius * holeRadius * 0.6) - 0.08);
  }
  cPos.needsUpdate = true;
  const coreMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x3b2f21,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const coreSheet = new THREE.Mesh(coreGeo, coreMat);
  coreSheet.renderOrder = 0;

  group.add(coreSheet, tailInst, headInst);
  return group;
}

/**
 * Glowing translucent blue/cyan small-molecule drug ligand with fused rings,
 * glossy functional atoms, bonds, Fresnel outer aura shell, and soft glow sprite.
 */
export function buildLigandComplex(
  auraMat: THREE.ShaderMaterial,
  glowTex: THREE.CanvasTexture,
  tracker: GeometryTracker,
): { group: THREE.Group; haloSprite: THREE.Sprite } {
  const { trackGeo, trackMat } = tracker;
  const group = new THREE.Group();

  const carbonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const heteroMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.15,
      roughness: 0.1,
      metalness: 0.25,
      clearcoat: 1.0,
    }),
  );
  const bondMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0369a1,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.8,
    }),
  );

  const atomGeo = trackGeo(new THREE.SphereGeometry(0.145, 16, 12));
  const smallAtomGeo = trackGeo(new THREE.SphereGeometry(0.105, 14, 10));
  const bondGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 1, 10));

  const addBond = (a: THREE.Vector3, b: THREE.Vector3) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mesh = new THREE.Mesh(bondGeo, bondMat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(mesh);
  };

  // Primary 6-membered aromatic ring
  const ringA: THREE.Vector3[] = [];
  const rA = 0.29;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * rA - 0.14, Math.sin(a * 2) * 0.03, Math.sin(a) * rA);
    ringA.push(p);
    const atom = new THREE.Mesh(atomGeo, i % 3 === 0 ? heteroMat : carbonMat);
    atom.position.copy(p);
    atom.renderOrder = 3;
    group.add(atom);
  }
  for (let i = 0; i < 6; i++) addBond(ringA[i], ringA[(i + 1) % 6]);

  // Substituent linker + second pharmacophore tail atoms
  const ext1 = new THREE.Vector3(0.42, 0.14, 0.08);
  const ext2 = new THREE.Vector3(0.58, -0.06, -0.14);
  const ext3 = new THREE.Vector3(0.48, 0.34, 0.22);
  const ext4 = new THREE.Vector3(-0.56, 0.16, -0.12);
  const ext5 = new THREE.Vector3(-0.34, -0.18, 0.36);
  const extras = [
    { from: ringA[0], to: ext1, hetero: false },
    { from: ext1, to: ext2, hetero: true },
    { from: ext1, to: ext3, hetero: true },
    { from: ringA[3], to: ext4, hetero: true },
    { from: ringA[2], to: ext5, hetero: false },
  ];
  for (const e of extras) {
    const m = new THREE.Mesh(smallAtomGeo, e.hetero ? heteroMat : carbonMat);
    m.position.copy(e.to);
    m.renderOrder = 3;
    group.add(m);
    addBond(e.from, e.to);
  }

  // Translucent electron-cloud outer shell
  const auraGeo = trackGeo(new THREE.IcosahedronGeometry(0.62, 2));
  auraGeo.scale(1.15, 0.72, 0.88);
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.renderOrder = 7;
  group.add(auraMesh);

  // Soft additive bloom halo sprite
  const haloMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(2.3, 2.3, 1);
  haloSprite.renderOrder = 6;
  group.add(haloSprite);

  return { group, haloSprite };
}

/**
 * Y-shaped glossy lime-green monoclonal antibody (IgG) structure for biologic drugs,
 * built from composite Fc stem, disulfide hinge, twin Fab arms, and luminous paratope tips.
 */
export function buildAntibodyGroup(
  glowTex: THREE.CanvasTexture,
  tracker: GeometryTracker,
): THREE.Group {
  const { trackGeo, trackMat } = tracker;
  const igg = new THREE.Group();

  const heavyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x84cc16,
      emissive: 0x365314,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xd9f99d),
    }),
  );
  const lightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbef264,
      emissive: 0x4d7c0f,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 0.95,
    }),
  );
  const tipMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xecfccb,
      emissive: 0xa3e635,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      clearcoat: 1.0,
    }),
  );

  const lobeGeo = trackGeo(new THREE.CapsuleGeometry(0.115, 0.26, 8, 14));
  const lightGeo = trackGeo(new THREE.CapsuleGeometry(0.09, 0.22, 6, 12));
  const tipGeo = trackGeo(new THREE.SphereGeometry(0.105, 12, 10));

  // Fc vertical stem (pointing upward so the two Fab arms reach downward onto extracellular loops)
  for (const s of [-1, 1]) {
    const ch3 = new THREE.Mesh(lobeGeo, heavyMat);
    ch3.position.set(s * 0.11, 0.78, 0);
    ch3.rotation.z = -s * 0.08;
    const ch2 = new THREE.Mesh(lobeGeo, heavyMat);
    ch2.position.set(s * 0.13, 0.4, 0);
    ch2.rotation.z = s * 0.08;
    igg.add(ch3, ch2);

    // Fab arm angled down and outward (positive Z rotation swings -Y toward +X)
    const arm = new THREE.Group();
    arm.position.set(s * 0.08, 0.18, 0);
    arm.rotation.z = s * 0.56;

    const ch1 = new THREE.Mesh(lobeGeo, heavyMat);
    ch1.position.set(0, -0.22, 0);
    const vh = new THREE.Mesh(lobeGeo, heavyMat);
    vh.position.set(0, -0.58, 0);

    const cl = new THREE.Mesh(lightGeo, lightMat);
    cl.position.set(s * 0.19, -0.26, 0.04);
    const vl = new THREE.Mesh(lightGeo, lightMat);
    vl.position.set(s * 0.19, -0.60, 0.04);

    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(s * 0.08, -0.82, 0.02);

    arm.add(ch1, vh, cl, vl, tip);
    igg.add(arm);
  }

  // Hinge disulfide bridge collar
  const hinge = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.13, 0.03, 8, 20)),
    tipMat,
  );
  hinge.rotation.x = Math.PI / 2;
  hinge.position.set(0, 0.2, 0);
  igg.add(hinge);

  const halo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xa3e635,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  halo.scale.set(2.4, 2.4, 1);
  halo.renderOrder = 6;
  igg.add(halo);

  return igg;
}

/**
 * Branching intracellular electric/glowing signaling arcs radiating downward
 * from the activated receptor/G-protein interface, plus traveling pulse beads.
 */
export function buildSignalingSystem(
  arcMat: THREE.ShaderMaterial,
  glowTex: THREE.CanvasTexture,
  tracker: GeometryTracker,
): SignalingSystem {
  const { trackGeo, trackMat } = tracker;
  const group = new THREE.Group();
  const curves: THREE.CatmullRomCurve3[] = [];
  const beads: SignalingSystem['beads'] = [];

  const primaryCount = 5;
  for (let i = 0; i < primaryCount; i++) {
    const baseAng = (i / primaryCount) * Math.PI * 2 + 0.35;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 7; s++) {
      const t = s / 7;
      const spread = 0.25 + t * 2.35;
      const jitterA = (hash01(i * 41 + s * 13) - 0.5) * 0.42 * t;
      const y = -1.72 - t * 2.15 + (hash01(i * 29 + s * 7) - 0.5) * 0.14 * t;
      pts.push(new THREE.Vector3(Math.cos(baseAng + jitterA) * spread, y, Math.sin(baseAng + jitterA) * spread));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 28, 0.028, 6, false)), arcMat);
    tube.renderOrder = 6;
    group.add(tube);
    curves.push(curve);

    // Secondary branching fork off each primary arc
    const branchStart = curve.getPointAt(0.45);
    for (const side of [-1, 1]) {
      if (side === 1 && i % 2 === 1) continue;
      const bAng = baseAng + side * (0.48 + hash01(i * 19 + side) * 0.28);
      const bPts = [branchStart.clone()];
      for (let k = 1; k <= 4; k++) {
        const bt = k / 4;
        const r = 0.95 + bt * 1.45;
        bPts.push(
          new THREE.Vector3(
            branchStart.x + Math.cos(bAng + bt * 0.25 * side) * r * 0.72,
            branchStart.y - bt * 1.15 - (hash01(i * 53 + k) - 0.5) * 0.12,
            branchStart.z + Math.sin(bAng + bt * 0.25 * side) * r * 0.72,
          ),
        );
      }
      const bCurve = new THREE.CatmullRomCurve3(bPts);
      const bTube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(bCurve, 18, 0.017, 5, false)), arcMat);
      bTube.renderOrder = 6;
      group.add(bTube);
      curves.push(bCurve);
    }
  }

  // Glowing traveling pulse beads along the curves
  for (let i = 0; i < 14; i++) {
    const sm = trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: i % 3 === 0 ? 0xf0fdff : 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const sprite = new THREE.Sprite(sm);
    const sz = i % 3 === 0 ? 0.34 : 0.24;
    sprite.scale.set(sz, sz, 1);
    sprite.renderOrder = 8;
    group.add(sprite);
    beads.push({
      sprite,
      curveIdx: i % curves.length,
      phase: hash01(i * 97 + 11),
      speedMul: 0.78 + hash01(i * 61) * 0.52,
    });
  }

  return { group, curves, beads, material: arcMat };
}

/**
 * Out-of-focus drifting ambient bokeh particle field in background and foreground.
 */
export function buildAmbientBokeh(
  bokehMat: THREE.ShaderMaterial,
  tracker: GeometryTracker,
): THREE.Points {
  const count = 165;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const alphas = new Float32Array(count);
  const colors = new Float32Array(count * 3);

  const palette = [
    new THREE.Color(0xf6cf86), // warm champagne gold
    new THREE.Color(0x67d8f7), // soft cyan
    new THREE.Color(0xe8a57d), // warm muted peach-coral
    new THREE.Color(0xdbeafe), // pale ice blue
    new THREE.Color(0xcfb89a), // soft warm cream
  ];

  for (let i = 0; i < count; i++) {
    const isForeground = i < 24;
    const ang = hash01(i * 17 + 1) * Math.PI * 2;
    let x: number;
    let y: number;
    let z: number;

    if (isForeground) {
      // Push foreground bokeh softly to peripheral edges so center stays unobstructed
      const rad = 3.8 + hash01(i * 23 + 3) * 4.5;
      x = Math.cos(ang) * rad;
      y = (hash01(i * 31 + 5) - 0.5) * 6.2;
      z = 3.2 + hash01(i * 41 + 7) * 3.8;
      sizes[i] = 0.75 + hash01(i * 53) * 0.9;
      alphas[i] = 0.10 + hash01(i * 59) * 0.12;
    } else {
      const rad = 2.5 + hash01(i * 29 + 9) * 14.0;
      x = Math.cos(ang) * rad;
      y = (hash01(i * 37 + 11) - 0.5) * 12.5;
      z = -2.2 - hash01(i * 43 + 13) * 14.5;
      sizes[i] = 0.24 + hash01(i * 61) * 0.95;
      alphas[i] = 0.12 + hash01(i * 67) * 0.22;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = hash01(i * 71 + 19) * Math.PI * 2;

    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = tracker.trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const points = new THREE.Points(geo, bokehMat);
  points.renderOrder = 9;
  points.frustumCulled = false;
  return points;
}
