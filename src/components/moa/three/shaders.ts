import * as THREE from 'three';

export interface RibbonShaderUniforms {
  uTime: { value: number };
  uStateTint: { value: THREE.Color };
  uStateMix: { value: number };
  uPocketPos: { value: THREE.Vector3 };
  uPocketGlow: { value: number };
  uPocketColor: { value: THREE.Color };
  uKeyDir: { value: THREE.Vector3 };
  uRimDir: { value: THREE.Vector3 };
  uLockMix: { value: number };
}

export interface BilayerShaderUniforms {
  uTime: { value: number };
  uAmplitude: { value: number };
}

/**
 * Radial studio backdrop dome rendered behind the molecular assembly.
 * Deep warm charcoal/slate with a gentle warm amber key wash (upper right)
 * and cool slate-cyan depth haze (lower left) melting into FogExp2.
 */
export function createBackdropDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x1f1b1d) },
      uMidColor: { value: new THREE.Color(0x14161b) },
      uBottomColor: { value: new THREE.Color(0x0f151e) },
      uWarmGlow: { value: new THREE.Color(0x3a2c22) },
      uCoolGlow: { value: new THREE.Color(0x142b3a) },
      uKeyDir: { value: new THREE.Vector3(0.62, 0.58, 0.52).normalize() },
      uRimDir: { value: new THREE.Vector3(-0.68, -0.15, -0.71).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      uniform vec3 uWarmGlow;
      uniform vec3 uCoolGlow;
      uniform vec3 uKeyDir;
      uniform vec3 uRimDir;
      varying vec3 vWorldDir;

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 base = mix(uBottomColor, uMidColor, smoothstep(0.05, 0.52, h));
        base = mix(base, uTopColor, smoothstep(0.52, 0.96, h));

        float warm = pow(max(dot(d, uKeyDir), 0.0), 3.0) * 0.55;
        float cool = pow(max(dot(d, uRimDir), 0.0), 2.6) * 0.52;
        vec3 col = base + uWarmGlow * warm + uCoolGlow * cool;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Glossy, crystal-clear outer solvent-accessible molecular surface shell.
 * Dual-lobe Fresnel rim glow (warm champagne-gold key + cool cyan rim),
 * subsurface-scattering backlit translucency, crisp glossy dual speculars,
 * and active binding-pocket emerald proximity glow.
 * Keeps center alpha ultra-low so the coiled amber/gold ribbons pop clearly.
 */
export function createFresnelGlassMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uCoreTint: { value: new THREE.Color(0x8fa7b8) },
      uWarmRim: { value: new THREE.Color(0xffe1ad) },
      uCoolRim: { value: new THREE.Color(0x67e8f9) },
      uSssColor: { value: new THREE.Color(0xf4976c) },
      uKeyDir: { value: new THREE.Vector3(0.62, 0.68, 0.4).normalize() },
      uRimDir: { value: new THREE.Vector3(-0.7, 0.25, -0.66).normalize() },
      uPocketPos: { value: new THREE.Vector3(0, 0.95, 0) },
      uPocketRadius: { value: 1.55 },
      uPocketGlow: { value: 0.0 },
      uPocketColor: { value: new THREE.Color(0x34d399) },
      uStateTint: { value: new THREE.Color(0xffffff) },
      uStateMix: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        float breathe = 1.0 + sin(uTime * 1.15 + position.y * 1.4) * 0.008;
        vec3 displaced = position * breathe;
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uCoreTint;
      uniform vec3 uWarmRim;
      uniform vec3 uCoolRim;
      uniform vec3 uSssColor;
      uniform vec3 uKeyDir;
      uniform vec3 uRimDir;
      uniform vec3 uPocketPos;
      uniform float uPocketRadius;
      uniform float uPocketGlow;
      uniform vec3 uPocketColor;
      uniform vec3 uStateTint;
      uniform float uStateMix;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);

        // Dual-lobe Fresnel: broad translucent veil + razor-crisp glass rim
        float fresnelSoft = pow(1.0 - ndotv, 2.05);
        float fresnelSharp = pow(1.0 - ndotv, 4.8);

        // Directional rim color blend (warm gold toward key, cool cyan toward back/rim)
        float keySide = clamp(dot(N, uKeyDir) * 0.55 + 0.45, 0.0, 1.0);
        float rimSide = clamp(dot(N, uRimDir) * 0.65 + 0.35, 0.0, 1.0);
        vec3 rimColor = mix(uCoolRim * 1.08, uWarmRim * 1.12, keySide / max(keySide + rimSide, 0.001));
        rimColor = mix(rimColor, uStateTint, uStateMix * 0.35);

        // Subsurface-style forward/wrap scattering (gives organic wet biomolecular feel)
        vec3 Hback = normalize(uKeyDir + N * 0.48);
        float sss = pow(clamp(dot(V, -Hback), 0.0, 1.0), 2.8) * 0.38;
        float wrapDiff = clamp((dot(N, uKeyDir) + 0.55) / 1.55, 0.0, 1.0);

        // Crisp glossy wet-glass specular lobes
        vec3 Hkey = normalize(uKeyDir + V);
        vec3 Hrim = normalize(uRimDir + V);
        float specKey = pow(max(dot(N, Hkey), 0.0), 96.0) * 1.15;
        float specBroad = pow(max(dot(N, Hkey), 0.0), 18.0) * 0.14;
        float specRim = pow(max(dot(N, Hrim), 0.0), 48.0) * 0.62;

        // Subtle binding-pocket proximity emerald highlight
        float pDist = distance(vLocalPos, uPocketPos);
        float pocketMask = smoothstep(uPocketRadius, 0.15, pDist) * uPocketGlow;

        vec3 col = uCoreTint * (0.16 + 0.18 * wrapDiff);
        col += rimColor * (fresnelSoft * 0.52 + fresnelSharp * 0.95);
        col += uSssColor * (sss + fresnelSoft * 0.12);
        col += uWarmRim * (specKey + specBroad) + uCoolRim * specRim;
        col += uPocketColor * pocketMask * (0.45 + 0.85 * fresnelSoft);

        // Crystal-clear center so inner coiled helices remain crisp & vivid
        float alpha = 0.045
          + fresnelSoft * 0.28
          + fresnelSharp * 0.46
          + specKey * 0.68
          + specRim * 0.28
          + pocketMask * 0.26;
        alpha = clamp(alpha, 0.0, 0.88) * uOpacity;

        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Subtle back-face subsurface depth liner drawn inside the outer glass shell
 * (renderOrder < front shell) to impart authentic thick-glass optical depth.
 */
export function createInnerGlassBackMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uTint: { value: new THREE.Color(0x4b6b82) },
      uWarmSss: { value: new THREE.Color(0xc96f4a) },
      uPocketPos: { value: new THREE.Vector3(0, 0.95, 0) },
      uPocketGlow: { value: 0.0 },
      uPocketColor: { value: new THREE.Color(0x10b981) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        float breathe = 1.0 + sin(uTime * 1.15 + position.y * 1.4) * 0.008;
        vec4 wp = modelMatrix * vec4(position * breathe, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uTint;
      uniform vec3 uWarmSss;
      uniform vec3 uPocketPos;
      uniform float uPocketGlow;
      uniform vec3 uPocketColor;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vec3 N = -normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float rim = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.4);
        float pMask = smoothstep(1.6, 0.2, distance(vLocalPos, uPocketPos)) * uPocketGlow;
        vec3 col = mix(uTint, uWarmSss, 0.35) * (0.45 + rim * 0.7) + uPocketColor * pMask * 0.5;
        float alpha = (0.04 + rim * 0.14 + pMask * 0.14) * uOpacity;
        if (alpha < 0.006) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * In-silico / docking triangular wireframe overlay on the sculpted molecular shell.
 */
export function createWireframeOverlayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    wireframe: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.0 },
      uBaseColor: { value: new THREE.Color(0x93d5f6) },
      uPocketPos: { value: new THREE.Vector3(0, 0.95, 0) },
      uPocketRadius: { value: 1.75 },
      uPocketGlow: { value: 0.0 },
      uPocketColor: { value: new THREE.Color(0x4ade80) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = position;
        float breathe = 1.0 + sin(uTime * 1.15 + position.y * 1.4) * 0.008;
        vec3 pushed = (position + normal * 0.012) * breathe;
        vec4 wp = modelMatrix * vec4(pushed, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uBaseColor;
      uniform vec3 uPocketPos;
      uniform float uPocketRadius;
      uniform float uPocketGlow;
      uniform vec3 uPocketColor;
      uniform float uTime;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float facing = clamp(abs(dot(N, V)), 0.0, 1.0);
        float scan = 0.85 + 0.15 * sin(vLocalPos.y * 5.0 - uTime * 2.2);
        float pMask = smoothstep(uPocketRadius, 0.2, distance(vLocalPos, uPocketPos)) * uPocketGlow;
        vec3 col = mix(uBaseColor * scan, uPocketColor * 1.45, clamp(pMask * 1.15, 0.0, 1.0));
        float alpha = (0.18 + (1.0 - facing) * 0.28 + pMask * 0.45) * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Rich PBR ribbon material for inner coiled alpha-helices with warm amber/gold/coral
 * vertex colors, clearcoat gloss, and injected subsurface-scattering + Fresnel rim glow
 * via onBeforeCompile so it retains full PBR lighting, RoomEnvironment reflections,
 * and GPU morph targets (for helix unfolding).
 */
export function createRibbonMaterial(): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: RibbonShaderUniforms;
} {
  const uniforms: RibbonShaderUniforms = {
    uTime: { value: 0 },
    uStateTint: { value: new THREE.Color(0xfbbf24) },
    uStateMix: { value: 0 },
    uPocketPos: { value: new THREE.Vector3(0, 0.95, 0) },
    uPocketGlow: { value: 0 },
    uPocketColor: { value: new THREE.Color(0x34d399) },
    uKeyDir: { value: new THREE.Vector3(0.62, 0.68, 0.4).normalize() },
    uRimDir: { value: new THREE.Vector3(-0.7, 0.25, -0.66).normalize() },
    uLockMix: { value: 0 },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    sheen: 0.45,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0xffe4b5),
    envMapIntensity: 1.15,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vPmWorldPos;
        varying vec3 vPmWorldNormal;
        `,
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */ `
        #include <worldpos_vertex>
        vec4 pmWp = modelMatrix * vec4(transformed, 1.0);
        vPmWorldPos = pmWp.xyz;
        vPmWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTime;
        uniform vec3 uStateTint;
        uniform float uStateMix;
        uniform vec3 uPocketPos;
        uniform float uPocketGlow;
        uniform vec3 uPocketColor;
        uniform vec3 uKeyDir;
        uniform vec3 uRimDir;
        uniform float uLockMix;
        varying vec3 vPmWorldPos;
        varying vec3 vPmWorldNormal;
        `,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        // Blend subtle conformation tint while preserving warm coral/amber/gold hierarchy
        diffuseColor.rgb = mix(diffuseColor.rgb, uStateTint, uStateMix * 0.42);
        // Slightly desaturated crystalline gold sheen when rigidly locked
        float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luma) * vec3(1.12, 0.92, 0.86), uLockMix * 0.35);
        `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        vec3 pmN = normalize(vPmWorldNormal);
        vec3 pmV = normalize(cameraPosition - vPmWorldPos);
        float pmRim = pow(1.0 - clamp(abs(dot(pmN, pmV)), 0.0, 1.0), 2.5);
        float pmWrap = clamp((dot(pmN, uKeyDir) + 0.6) / 1.6, 0.0, 1.0);
        // Warm subsurface glow so ribbons stay luminous through the glass shell
        vec3 sss = diffuseColor.rgb * (0.20 + 0.16 * pmWrap) + vec3(0.98, 0.58, 0.30) * pmRim * 0.28;
        // Cool subtle cyan edge catch from rim light
        float coolCatch = clamp(dot(pmN, uRimDir) * 0.5 + 0.5, 0.0, 1.0);
        sss += vec3(0.28, 0.78, 0.95) * pmRim * coolCatch * 0.18;
        // Soft emerald bounce inside active binding pocket (world-space)
        float pmPocket = smoothstep(1.45, 0.18, distance(vPmWorldPos, uPocketPos)) * uPocketGlow;
        sss += uPocketColor * pmPocket * 0.62;
        totalEmissiveRadiance += sss;
        `,
      );
  };

  material.customProgramCacheKey = () => 'pm-ribbon-sss-v1';
  return { material, uniforms };
}

/**
 * Adds GPU-driven gentle organic undulation & breathing motion to an InstancedMesh
 * phospholipid bilayer material (zero per-frame JS matrix updates).
 */
export function attachBilayerWaveShader(
  material: THREE.MeshStandardMaterial,
  sharedUniforms: BilayerShaderUniforms,
  isTail: boolean,
): void {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sharedUniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute float aPhase;
        attribute float aSide;
        uniform float uTime;
        uniform float uAmplitude;
        `,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float waveA = sin(uTime * 1.15 + aPhase);
        float waveB = cos(uTime * 0.78 + aPhase * 1.7);
        float bob = (waveA * 0.65 + waveB * 0.35) * uAmplitude;
        float breathe = sin(uTime * 0.9 + aPhase * 0.5) * 0.025 * aSide;
        ${
          isTail
            ? `
        // Bottom-leaflet tails use instance scale.y = -1; multiply by aSide so both leaflets wave in sync
        transformed.y += (bob + breathe) * aSide;
        // Pin top of tail (y = +0.38) cleanly to lipid head; sway only toward inner hydrophobic tip (y = -0.40)
        float tipWeight = clamp((0.38 - position.y) / 0.78, 0.0, 1.0);
        float tipEase = tipWeight * tipWeight;
        transformed.x += sin(uTime * 1.85 + aPhase * 2.3 + position.y * 5.0) * 0.036 * tipEase;
        transformed.z += cos(uTime * 1.55 + aPhase * 1.9 + position.y * 5.0) * 0.030 * tipEase;
        `
            : `
        transformed.y += bob + breathe;
        `
        }
        `,
      );
  };
  material.customProgramCacheKey = () => (isTail ? 'pm-bilayer-tail-v1' : 'pm-bilayer-head-v1');
}

/**
 * Translucent glowing cyan/blue outer Fresnel electron-cloud shell for the drug ligand.
 */
export function createLigandAuraMaterial(tintHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(tintHex) },
      uCore: { value: new THREE.Color(0xe0f7ff) },
      uIntensity: { value: 0.72 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uCore;
      uniform float uIntensity;
      uniform float uTime;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float fres = pow(1.0 - clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.9);
        float pulse = 0.88 + 0.12 * sin(uTime * 3.1);
        vec3 col = mix(uColor, uCore, fres * 0.55) * uIntensity * pulse;
        float alpha = (0.14 + fres * 0.72) * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Branching intracellular electrical signaling arc shader with animated energy pulses.
 */
export function createElectricArcMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uColor: { value: new THREE.Color(0x38bdf8) },
      uCoreColor: { value: new THREE.Color(0xf0fdff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      uniform vec3 uCoreColor;
      varying vec2 vUv;

      void main() {
        // Taper gracefully near both ends of each branch
        float endFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        // Multiple traveling electrical pulse packets moving outward (uv.x: 0 -> 1)
        float p1 = fract(vUv.x * 1.45 - uTime * 1.25);
        float p2 = fract(vUv.x * 1.45 - uTime * 1.25 + 0.5);
        float bolt1 = smoothstep(0.0, 0.08, p1) * smoothstep(0.36, 0.08, p1);
        float bolt2 = smoothstep(0.0, 0.06, p2) * smoothstep(0.28, 0.06, p2) * 0.75;
        float energy = clamp(0.16 + bolt1 * 1.15 + bolt2, 0.0, 1.5);

        vec3 col = mix(uColor, uCoreColor, clamp(energy * 0.65, 0.0, 1.0));
        float alpha = endFade * energy * uIntensity * 0.92;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * (1.0 + energy * 0.5), alpha);
      }
    `,
  });
}

/**
 * Procedural soft radial bokeh lens-disc texture (128x128, zero external files).
 */
export function createBokehTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.52)');
    grad.addColorStop(0.58, 'rgba(255,255,255,0.34)');
    grad.addColorStop(0.78, 'rgba(255,255,255,0.62)');
    grad.addColorStop(0.90, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft exponential radial glow sprite texture for pocket halo, beacons, and pulse nodes.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
    grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.22, 'rgba(255,255,255,0.68)');
    grad.addColorStop(0.52, 'rgba(255,255,255,0.18)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0.03)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * GPU-drifting out-of-focus ambient bokeh particle material.
 */
export function createBokehMaterial(bokehTex: THREE.CanvasTexture, pixelRatio: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uMap: { value: bokehTex },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute float aAlpha;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * 0.18 + aPhase) * 0.55;
        p.y += cos(uTime * 0.14 + aPhase * 1.37) * 0.42;
        p.z += sin(uTime * 0.12 + aPhase * 0.73) * 0.25;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(1.5, -mv.z);
        gl_PointSize = clamp((aSize * uPixelRatio * 290.0) / dist, 4.0, 140.0);
        // Gentle shimmer + fade particles that approach the very near clipping plane
        float nearFade = smoothstep(1.8, 3.8, dist);
        vAlpha = aAlpha * nearFade * (0.78 + 0.22 * sin(uTime * 0.65 + aPhase * 2.1));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float a = tex.a * vAlpha;
        if (a < 0.005) discard;
        gl_FragColor = vec4(vColor * tex.rgb, a);
      }
    `,
  });
}
