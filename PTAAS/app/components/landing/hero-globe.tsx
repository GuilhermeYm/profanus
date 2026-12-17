"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { LAND_MASK_B64, LAND_MASK_H, LAND_MASK_W } from "./hero-globe-data";

const DEG2RAD = Math.PI / 180;
const GLOBE_R = 1.0;

function latLonToVec3(latDeg: number, lonDeg: number, r = GLOBE_R): THREE.Vector3 {
  const lat = latDeg * DEG2RAD;
  const lon = lonDeg * DEG2RAD;
  return new THREE.Vector3(
    r * Math.cos(lat) * Math.sin(lon),
    r * Math.sin(lat),
    r * Math.cos(lat) * Math.cos(lon),
  );
}

function decodeLandMask(): Uint8Array {
  const bin = atob(LAND_MASK_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function isLand(mask: Uint8Array, lat: number, lon: number): boolean {
  const row = Math.min(
    LAND_MASK_H - 1,
    Math.max(0, Math.floor(((90 - lat) / 180) * LAND_MASK_H)),
  );
  const col = Math.min(
    LAND_MASK_W - 1,
    Math.max(0, Math.floor(((lon + 180) / 360) * LAND_MASK_W)),
  );
  const idx = row * LAND_MASK_W + col;
  return (((mask[idx >> 3] ?? 0) >> (idx & 7)) & 1) === 1;
}

function sampleLandPoints(totalSamples = 28000): THREE.Vector3[] {
  const mask = decodeLandMask();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const points: THREE.Vector3[] = [];

  for (let i = 0; i < totalSamples; i++) {
    const uy = 1 - (i / (totalSamples - 1)) * 2;
    const ringR = Math.sqrt(Math.max(0, 1 - uy * uy));
    const theta = goldenAngle * i;
    const ux = Math.cos(theta) * ringR;
    const uz = Math.sin(theta) * ringR;

    const lat = Math.asin(uy) / DEG2RAD;
    const lon = Math.atan2(ux, uz) / DEG2RAD;

    if (isLand(mask, lat, lon)) {
      points.push(new THREE.Vector3(ux, uy, uz));
    }
  }
  return points;
}

const RAW_HUBS: ReadonlyArray<readonly [string, number, number]> = [
  ["São Paulo", -23.55, -46.63],
  ["New York", 40.71, -74.0],
  ["San Francisco", 37.77, -122.42],
  ["London", 51.51, -0.13],
  ["Frankfurt", 50.11, 8.68],
  ["Madrid", 40.42, -3.7],
  ["Bogotá", 4.71, -74.07],
  ["Lagos", 6.52, 3.38],
  ["Cape Town", -33.92, 18.42],
  ["Tokyo", 35.68, 139.69],
  ["Singapore", 1.35, 103.82],
  ["Sydney", -33.87, 151.21],
];

const ROUTES: ReadonlyArray<readonly [number, number]> = [
  [0, 1],  // São Paulo -> New York
  [1, 3],  // New York -> London
  [3, 0],  // London -> São Paulo
  [0, 5],  // São Paulo -> Madrid
  [6, 1],  // Bogotá -> New York
  [4, 7],  // Frankfurt -> Lagos
  [2, 1],  // San Francisco -> New York
  [5, 6],  // Madrid -> Bogotá
  [7, 8],  // Lagos -> Cape Town
  [4, 10], // Frankfurt -> Singapore
  [10, 9], // Singapore -> Tokyo
  [9, 2],  // Tokyo -> San Francisco
  [10, 11],// Singapore -> Sydney
  [3, 4],  // London -> Frankfurt
];

const CORE_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORE_FRAG = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.7);
    float rim = pow(1.0 - ndv, 7.2);
    vec3 core = vec3(0.020, 0.014, 0.022);
    vec3 limb = vec3(0.30, 0.028, 0.052);
    vec3 edge = vec3(1.0, 0.165, 0.212);
    vec3 col = mix(core, limb, fresnel) + edge * rim * 0.62;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const CORONA_VERT = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CORONA_FRAG = `
  uniform float uOpacity;
  varying vec3 vNormal;
  void main() {
    float intensity = pow(clamp(0.64 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 2.7);
    vec3 col = mix(vec3(0.55, 0.035, 0.075), vec3(1.0, 0.165, 0.212), intensity);
    gl_FragColor = vec4(col * intensity * uOpacity, intensity * uOpacity);
  }
`;

const DOTS_VERT = `
  uniform vec3 uWavePos[3];
  uniform float uWaveProg[3];
  varying vec2 vUv;
  varying float vFacing;
  varying float vShock;
  void main() {
    vUv = uv;
    vec3 instCenter = normalize((instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);

    float shock = 0.0;
    for (int i = 0; i < 3; i++) {
      float p = uWaveProg[i];
      if (p > 0.001 && p < 0.999) {
        float dist = distance(instCenter, uWavePos[i]);
        float radius = p * 0.44;
        float band = 1.0 - smoothstep(0.0, 0.085, abs(dist - radius));
        shock = max(shock, band * (1.0 - p));
      }
    }
    vShock = shock;

    vec3 scaledPos = position * (1.0 + shock * 0.55);
    vec4 worldLocal = instanceMatrix * vec4(scaledPos, 1.0);
    vec4 mvPos = modelViewMatrix * worldLocal;
    vec3 viewNormal = normalize(normalMatrix * instCenter);
    vFacing = clamp(dot(viewNormal, normalize(-mvPos.xyz)), 0.0, 1.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DOTS_FRAG = `
  varying vec2 vUv;
  varying float vFacing;
  varying float vShock;
  void main() {
    float d = length(vUv - vec2(0.5));
    float disc = smoothstep(0.5, 0.30, d);
    if (disc < 0.02) discard;

    vec3 limbCol = vec3(0.60, 0.06, 0.105);
    vec3 frontCol = vec3(1.0, 0.185, 0.235);
    vec3 flashCol = vec3(1.0, 0.90, 0.92);
    vec3 col = mix(limbCol, frontCol, smoothstep(0.06, 0.78, vFacing));
    col = mix(col, flashCol, clamp(vShock * 0.85, 0.0, 1.0));
    float alpha = disc * (0.44 + 0.54 * smoothstep(0.0, 0.65, vFacing) + vShock * 0.35);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const ARC_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ARC_FRAG = `
  uniform float uHead;
  uniform float uTail;
  uniform float uGhost;
  varying vec2 vUv;
  void main() {
    float t = vUv.x;
    float ghostAlpha = uGhost * 0.14 * sin(t * 3.14159265);

    float span = max(0.001, uHead - uTail);
    float inFront = smoothstep(uHead + 0.015, uHead - 0.025, t);
    float inBack = smoothstep(uTail - 0.01, uTail + span * 0.55, t);
    float pulse = inFront * inBack * step(0.002, span);

    float tipHeat = smoothstep(uHead - 0.14, uHead - 0.01, t) * pulse;
    vec3 baseRed = vec3(0.98, 0.14, 0.20);
    vec3 hotTip = vec3(1.0, 0.84, 0.86);
    vec3 col = mix(baseRed, hotTip, tipHeat * 0.82);

    float alpha = clamp(ghostAlpha + pulse * 0.94, 0.0, 1.0);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col * (0.9 + tipHeat * 0.8), alpha);
  }
`;

const DUST_VERT = `
  attribute float aSize;
  uniform float uDpr;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uDpr * (2.6 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DUST_FRAG = `
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float alpha = smoothstep(0.5, 0.08, d) * 0.45;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(1.0, 0.20, 0.26, alpha);
  }
`;

function buildGraticuleGeometry(radius: number): THREE.BufferGeometry {
  const verts: number[] = [];
  const pushArc = (lat0: number, lon0: number, lat1: number, lon1: number) => {
    const a = latLonToVec3(lat0, lon0, radius);
    const b = latLonToVec3(lat1, lon1, radius);
    verts.push(a.x, a.y, a.z, b.x, b.y, b.z);
  };
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let lon = -180; lon < 180; lon += 6) {
      pushArc(lat, lon, lat, lon + 6);
    }
  }
  for (let lon = -180; lon < 180; lon += 30) {
    for (let lat = -84; lat < 84; lat += 6) {
      pushArc(lat, lon, lat + 6, lon);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  return geo;
}

function buildOrbitalRing(radius: number, segments = 128): THREE.BufferGeometry {
  const verts: number[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    verts.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  return geo;
}

function createFlightCurve(from: THREE.Vector3, to: THREE.Vector3): THREE.CubicBezierCurve3 {
  const dist = from.distanceTo(to);
  const lift = 1.0 + Math.min(0.42, 0.12 + dist * 0.21);
  const c1 = from.clone().lerp(to, 0.32).normalize().multiplyScalar(GLOBE_R * lift);
  const c2 = from.clone().lerp(to, 0.68).normalize().multiplyScalar(GLOBE_R * lift);
  return new THREE.CubicBezierCurve3(
    from.clone().normalize().multiplyScalar(GLOBE_R * 1.005),
    c1,
    c2,
    to.clone().normalize().multiplyScalar(GLOBE_R * 1.005),
  );
}

export function HeroGlobe() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1360 / 1088, 0.1, 20);
    camera.position.set(0, 0, 3.18);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Track disposable resources for clean unmount
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // 1. Solid obsidian planetary core with GLSL Fresnel rim light
    const coreGeo = new THREE.SphereGeometry(0.996, 64, 64);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERT,
      fragmentShader: CORE_FRAG,
      depthWrite: true,
    });
    geometries.push(coreGeo);
    materials.push(coreMat);
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // 2. Outer atmospheric Fresnel corona (additive BackSide shell)
    const coronaGeo = new THREE.SphereGeometry(1.16, 64, 64);
    const coronaUniforms = { uOpacity: { value: reducedMotion ? 0.85 : 0.0 } };
    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: CORONA_VERT,
      fragmentShader: CORONA_FRAG,
      uniforms: coronaUniforms,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    geometries.push(coronaGeo);
    materials.push(coronaMat);
    scene.add(new THREE.Mesh(coronaGeo, coronaMat));

    // 3. Subtle 3D graticule lines
    const graticuleGeo = buildGraticuleGeometry(1.001);
    const graticuleMat = new THREE.LineBasicMaterial({
      color: 0xff2a36,
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
    });
    geometries.push(graticuleGeo);
    materials.push(graticuleMat);
    globeGroup.add(new THREE.LineSegments(graticuleGeo, graticuleMat));

    // 4. Two tilted 3D orbital gimbal rings + ambient dust particles
    const ring1Geo = buildOrbitalRing(1.15);
    const ring1Mat = new THREE.LineBasicMaterial({
      color: 0xff2a36,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const ring1 = new THREE.LineLoop(ring1Geo, ring1Mat);
    ring1.rotation.set(0.42, 0.2, 0.24);
    geometries.push(ring1Geo);
    materials.push(ring1Mat);
    scene.add(ring1);

    const ring2Geo = buildOrbitalRing(1.22);
    const ring2Mat = new THREE.LineBasicMaterial({
      color: 0xff2a36,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
    });
    const ring2 = new THREE.LineLoop(ring2Geo, ring2Mat);
    ring2.rotation.set(-0.58, -0.3, -0.18);
    geometries.push(ring2Geo);
    materials.push(ring2Mat);
    scene.add(ring2);

    // Deterministic ambient dust field
    const dustCount = 96;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSize = new Float32Array(dustCount);
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < dustCount; i++) {
      const r = 1.24 + rand() * 0.75;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      dustPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      dustPos[i * 3 + 1] = r * Math.cos(phi);
      dustPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      dustSize[i] = 1.4 + rand() * 2.2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("aSize", new THREE.BufferAttribute(dustSize, 1));
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: { uDpr: { value: dpr } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(dustGeo);
    materials.push(dustMat);
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // 5. High-res 50m InstancedMesh tangential continent discs (1 draw call)
    const landPoints = sampleLandPoints(28000);
    const dotGeo = new THREE.CircleGeometry(0.0078, 6);
    const wavePositions = [
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 0, 1),
    ];
    const waveProgs = [0, 0, 0];
    const dotsUniforms = {
      uWavePos: { value: wavePositions },
      uWaveProg: { value: waveProgs },
    };
    const dotMat = new THREE.ShaderMaterial({
      vertexShader: DOTS_VERT,
      fragmentShader: DOTS_FRAG,
      uniforms: dotsUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    geometries.push(dotGeo);
    materials.push(dotMat);

    const instancedDots = new THREE.InstancedMesh(dotGeo, dotMat, landPoints.length);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < landPoints.length; i++) {
      const p = landPoints[i]!;
      dummy.position.set(p.x * 1.003, p.y * 1.003, p.z * 1.003);
      dummy.lookAt(p.x * 2, p.y * 2, p.z * 2);
      dummy.updateMatrix();
      instancedDots.setMatrixAt(i, dummy.matrix);
    }
    instancedDots.instanceMatrix.needsUpdate = true;
    globeGroup.add(instancedDots);

    // 6. Surface-tangent hub beacons & GSAP-pulsed impact rings
    const hubVectors = RAW_HUBS.map(([, lat, lon]) => latLonToVec3(lat, lon, GLOBE_R));
    const pinGeo = new THREE.CircleGeometry(0.014, 16);
    const pinMat = new THREE.MeshBasicMaterial({
      color: 0xffd2d6,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const haloGeo = new THREE.RingGeometry(0.017, 0.025, 24);
    geometries.push(pinGeo, haloGeo);
    materials.push(pinMat);

    const hubRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
    for (let i = 0; i < hubVectors.length; i++) {
      const pos = hubVectors[i]!;
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.copy(pos).multiplyScalar(1.006);
      pin.lookAt(pos.x * 2, pos.y * 2, pos.z * 2);
      globeGroup.add(pin);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff2a36,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      materials.push(ringMat);
      const ringMesh = new THREE.Mesh(haloGeo, ringMat);
      ringMesh.position.copy(pos).multiplyScalar(1.007);
      ringMesh.lookAt(pos.x * 2, pos.y * 2, pos.z * 2);
      ringMesh.scale.setScalar(0.4);
      globeGroup.add(ringMesh);
      hubRings.push({ mesh: ringMesh, mat: ringMat });
    }

    // 7. Volumetric 3D TubeGeometry arcs driven by GSAP timelines (zero ball heads)
    const arcItems = ROUTES.map(([fromIdx, toIdx]) => {
      const curve = createFlightCurve(hubVectors[fromIdx]!, hubVectors[toIdx]!);
      const geo = new THREE.TubeGeometry(curve, 64, 0.0046, 6, false);
      const uniforms = {
        uHead: { value: 0 },
        uTail: { value: 0 },
        uGhost: { value: 0 },
      };
      const mat = new THREE.ShaderMaterial({
        vertexShader: ARC_VERT,
        fragmentShader: ARC_FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
      });
      geometries.push(geo);
      materials.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      globeGroup.add(mesh);
      return { fromIdx, toIdx, uniforms };
    });

    // Centered over Atlantic / Americas (+38° Y, +10° X)
    const baseRotY = 0.66;
    const baseRotX = 0.18;
    globeGroup.rotation.set(baseRotX, baseRotY, 0);

    // Reduced-motion static high-DPI render
    if (reducedMotion) {
      [0, 1, 2, 3].forEach((idx) => {
        const arc = arcItems[idx]!;
        arc.uniforms.uTail.value = 0.15;
        arc.uniforms.uHead.value = 0.92;
        arc.uniforms.uGhost.value = 0.25;
      });
      renderer.render(scene, camera);
      return () => {
        ro.disconnect();
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        renderer.dispose();
        canvas.remove();
      };
    }

    // 8. GSAP Choreography (Entrance + Staggered Pentest Telemetry Flights + GPU Shockwave)
    const spinState = {
      introYaw: -0.52,
      spinY: 0,
      dragY: 0,
      tiltX: 0,
      tiltZ: 0,
    };

    let waveCursor = 0;
    const triggerShockwave = (hubIdx: number) => {
      const slot = waveCursor % 3;
      waveCursor += 1;
      wavePositions[slot]!.copy(hubVectors[hubIdx]!).normalize();
      const proxy = { p: 0.001 };
      gsap.to(proxy, {
        p: 1,
        duration: 1.15,
        ease: "power2.out",
        onUpdate: () => {
          waveProgs[slot] = proxy.p;
        },
        onComplete: () => {
          waveProgs[slot] = 0;
        },
      });
    };

    const pulseHub = (hubIdx: number, strong = false) => {
      const ring = hubRings[hubIdx];
      if (!ring) return;
      gsap.killTweensOf([ring.mesh.scale, ring.mat]);
      ring.mesh.scale.setScalar(0.35);
      ring.mat.opacity = strong ? 0.95 : 0.72;
      gsap.to(ring.mesh.scale, {
        x: strong ? 2.8 : 2.1,
        y: strong ? 2.8 : 2.1,
        duration: strong ? 0.95 : 0.7,
        ease: "expo.out",
      });
      gsap.to(ring.mat, {
        opacity: 0,
        duration: strong ? 0.95 : 0.7,
        ease: "power2.out",
      });
    };

    const timelines: gsap.core.Timeline[] = [];
    const pendingCalls: gsap.core.Tween[] = [];
    let alive = true;

    // GSAP Entrance
    const introTl = gsap.timeline();
    introTl
      .fromTo(
        globeGroup.scale,
        { x: 0.88, y: 0.88, z: 0.88 },
        { x: 1, y: 1, z: 1, duration: 1.65, ease: "expo.out" },
        0,
      )
      .to(spinState, { introYaw: 0, duration: 1.85, ease: "expo.out" }, 0)
      .to(coronaUniforms.uOpacity, { value: 0.9, duration: 1.4, ease: "power2.out" }, 0.15);
    timelines.push(introTl);

    // 4 staggered flight lanes cycling smoothly through all 14 global routes
    const activeLanes = 4;
    for (let lane = 0; lane < activeLanes; lane++) {
      let routeCursor = lane;
      const launchNext = () => {
        const route = arcItems[routeCursor % arcItems.length]!;
        routeCursor += activeLanes;

        const tl = gsap.timeline({
          onComplete: () => {
            const idx = timelines.indexOf(tl);
            if (idx >= 0) timelines.splice(idx, 1);
            if (alive) {
              const delayCall = gsap.delayedCall(0.25 + (lane % 2) * 0.2, launchNext);
              pendingCalls.push(delayCall);
            }
          },
        });
        timelines.push(tl);

        tl.call(() => pulseHub(route.fromIdx, false), undefined, 0)
          .fromTo(
            route.uniforms.uGhost,
            { value: 0 },
            { value: 0.9, duration: 0.5, ease: "power2.out" },
            0,
          )
          .fromTo(
            route.uniforms.uHead,
            { value: 0 },
            { value: 1, duration: 1.32, ease: "power2.inOut" },
            0,
          )
          .fromTo(
            route.uniforms.uTail,
            { value: 0 },
            { value: 1, duration: 1.0, ease: "power2.in" },
            0.46,
          )
          .call(
            () => {
              pulseHub(route.toIdx, true);
              triggerShockwave(route.toIdx);
            },
            undefined,
            1.16,
          )
          .to(
            route.uniforms.uGhost,
            { value: 0, duration: 0.65, ease: "power2.inOut" },
            1.1,
          );
      };

      const initialDelay = gsap.delayedCall(0.25 + lane * 0.52, launchNext);
      pendingCalls.push(initialDelay);
    }

    // 9. GSAP quickTo pointer parallax & drag-to-spin with momentum
    const tiltXTo = gsap.quickTo(spinState, "tiltX", { duration: 0.7, ease: "power3.out" });
    const tiltZTo = gsap.quickTo(spinState, "tiltZ", { duration: 0.7, ease: "power3.out" });

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragVel = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      dragVel = 0;
      container.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        spinState.dragY += dx * 0.0055;
        dragVel = dx * 0.0045;
        tiltXTo(Math.max(-0.45, Math.min(0.45, spinState.tiltX + dy * 0.004)));
      } else {
        tiltXTo(ny * 0.1);
        tiltZTo(-nx * 0.04);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (container.hasPointerCapture(e.pointerId)) {
        container.releasePointerCapture(e.pointerId);
      }
      if (Math.abs(dragVel) > 0.001) {
        gsap.to(spinState, {
          dragY: spinState.dragY + dragVel * 28,
          duration: 1.1,
          ease: "power3.out",
        });
      }
    };
    const onPointerLeave = () => {
      if (!dragging) {
        tiltXTo(0);
        tiltZTo(0);
      }
    };

    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointercancel", onPointerUp);
    container.addEventListener("pointerleave", onPointerLeave);

    // 10. Render loop + IntersectionObserver + visibility pause
    let rafId = 0;
    let inView = true;
    let tabVisible = !document.hidden;
    let lastTs = performance.now();

    const setAnimationsActive = (active: boolean) => {
      timelines.forEach((tl) => (active ? tl.resume() : tl.pause()));
      pendingCalls.forEach((dc) => (active ? dc.resume() : dc.pause()));
    };

    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
      lastTs = now;

      if (!dragging) {
        spinState.spinY += 0.085 * dt;
      }

      globeGroup.rotation.y = baseRotY + spinState.introYaw + spinState.spinY + spinState.dragY;
      globeGroup.rotation.x = baseRotX + spinState.tiltX;
      globeGroup.rotation.z = spinState.tiltZ;

      ring1.rotation.z += 0.045 * dt;
      ring2.rotation.z -= 0.032 * dt;
      dustPoints.rotation.y += 0.015 * dt;

      renderer.render(scene, camera);

      if (inView && tabVisible) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!alive || rafId || !inView || !tabVisible) return;
      setAnimationsActive(true);
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setAnimationsActive(false);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const onVisibility = () => {
      tabVisible = !document.hidden;
      if (tabVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    return () => {
      alive = false;
      stopLoop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointercancel", onPointerUp);
      container.removeEventListener("pointerleave", onPointerLeave);
      timelines.forEach((tl) => tl.kill());
      pendingCalls.forEach((dc) => dc.kill());
      gsap.killTweensOf(spinState);
      gsap.killTweensOf(globeGroup.scale);
      gsap.killTweensOf(coronaUniforms.uOpacity);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  if (fallback) {
    return (
      <img
        src="/globo.webp"
        width={1360}
        height={1088}
        alt=""
        fetchPriority="high"
        className="hero-globe pointer-events-none select-none"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="hero-globe select-none"
    />
  );
}
