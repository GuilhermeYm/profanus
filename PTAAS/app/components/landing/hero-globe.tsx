"use client";

import { useEffect, useRef } from "react";
import { LAND_MASK_B64, LAND_MASK_H, LAND_MASK_W } from "./hero-globe-data";

type Vec3 = [number, number, number];

interface Hub {
  name: string;
  lat: number;
  lon: number;
  pos: Vec3;
  phase: number;
}

interface ArcDef {
  from: number;
  to: number;
  speed: number;
  offset: number;
  altitude: number;
  points: Vec3[];
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  drift: number;
  phase: number;
}

const DEG2RAD = Math.PI / 180;

function latLonToVec3(lat: number, lon: number): Vec3 {
  const phi = (90 - lat) * DEG2RAD;
  const theta = (lon + 180) * DEG2RAD;
  const sinPhi = Math.sin(phi);
  return [
    -sinPhi * Math.cos(theta),
    Math.cos(phi),
    sinPhi * Math.sin(theta),
  ];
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

function buildLandDots(totalSamples = 11000): Float32Array {
  const mask = decodeLandMask();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const coords: number[] = [];

  for (let i = 0; i < totalSamples; i++) {
    const y = 1 - (i / (totalSamples - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;

    const lat = Math.asin(y) / DEG2RAD;
    const lon = Math.atan2(z, -x) / DEG2RAD - 180;
    const normLon = ((lon + 540) % 360) - 180;

    if (isLand(mask, lat, normLon)) {
      coords.push(x, y, z);
    }
  }
  return new Float32Array(coords);
}

const RAW_HUBS: Array<[string, number, number]> = [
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

const HUBS: Hub[] = RAW_HUBS.map(([name, lat, lon], i) => ({
  name,
  lat,
  lon,
  pos: latLonToVec3(lat, lon),
  phase: i * 0.87,
}));

const ARC_PAIRS: Array<[number, number, number, number]> = [
  [0, 1, 0.22, 0.0], // São Paulo -> New York
  [1, 3, 0.26, 0.17], // New York -> London
  [3, 0, 0.19, 0.34], // London -> São Paulo
  [2, 1, 0.28, 0.51], // SF -> NY
  [4, 7, 0.23, 0.68], // Frankfurt -> Lagos
  [0, 5, 0.21, 0.82], // São Paulo -> Madrid
  [6, 3, 0.2, 0.12], // Bogotá -> London
  [4, 10, 0.18, 0.44], // Frankfurt -> Singapore
  [10, 9, 0.25, 0.61], // Singapore -> Tokyo
  [9, 2, 0.17, 0.77], // Tokyo -> SF
  [7, 8, 0.24, 0.29], // Lagos -> Cape Town
  [10, 11, 0.22, 0.91], // Singapore -> Sydney
];

function buildArcs(): ArcDef[] {
  const segments = 36;
  return ARC_PAIRS.map(([from, to, speed, offset]) => {
    const a = HUBS[from]!.pos;
    const b = HUBS[to]!.pos;
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const omega = Math.acos(dot);
    const sinOmega = Math.sin(omega) || 1;
    const altitude = 0.14 + (omega / Math.PI) * 0.22;
    const points: Vec3[] = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const wA = Math.sin((1 - t) * omega) / sinOmega;
      const wB = Math.sin(t * omega) / sinOmega;
      const lift = 1 + Math.sin(t * Math.PI) * altitude;
      points.push([
        (a[0] * wA + b[0] * wB) * lift,
        (a[1] * wA + b[1] * wB) * lift,
        (a[2] * wA + b[2] * wB) * lift,
      ]);
    }
    return { from, to, speed, offset, altitude, points };
  });
}

function buildStars(count = 72): Star[] {
  // Deterministic pseudo-random stars so SSR/hydration and frames are stable.
  const stars: Star[] = [];
  let s = 1337;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand(),
      y: rand(),
      r: 0.6 + rand() * 1.15,
      alpha: 0.15 + rand() * 0.45,
      drift: (rand() - 0.5) * 0.008,
      phase: rand() * Math.PI * 2,
    });
  }
  return stars;
}

export function HeroGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const landDots = buildLandDots(14000);
    const arcs = buildArcs();
    const stars = buildStars(76);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 680;
    let height = 544;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Initial orientation centered over the Atlantic / Americas (lon ≈ -45°).
    let rotY = -0.78;
    let rotX = 0.24;
    let targetTiltX = 0.24;
    let velocityY = 0;
    let dragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (dragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        rotY += dx * 0.0055;
        velocityY = dx * 0.004;
        targetTiltX = Math.max(-0.55, Math.min(0.65, targetTiltX + dy * 0.004));
      } else {
        targetTiltX = 0.24 + ny * 0.1;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };
    const onPointerLeave = () => {
      if (!dragging) targetTiltX = 0.24;
    };

    if (!reducedMotion) {
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerUp);
      canvas.addEventListener("pointerleave", onPointerLeave);
    }

    const project = (
      x: number,
      y: number,
      z: number,
      cosY: number,
      sinY: number,
      cosX: number,
      sinX: number,
      cx: number,
      cy: number,
      radius: number,
    ): [number, number, number] => {
      const x1 = x * cosY + z * sinY;
      const z1 = -x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      return [cx + x1 * radius, cy - y2 * radius, z2];
    };

    const drawCrosshair = (x: number, y: number, size: number, alpha: number) => {
      ctx.strokeStyle = `rgba(255, 42, 54, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - size, y);
      ctx.lineTo(x + size, y);
      ctx.moveTo(x, y - size);
      ctx.lineTo(x, y + size);
      ctx.stroke();
    };

    const renderFrame = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.52;
      const cy = height * 0.5;
      const radius = Math.min(width, height) * 0.37;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // 1. Ambient crimson starfield / dust
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i]!;
        const sx = ((st.x + timeSec * st.drift) % 1 + 1) % 1;
        const twinkle = 0.65 + 0.35 * Math.sin(timeSec * 1.4 + st.phase);
        ctx.fillStyle = `rgba(255, 42, 54, ${(st.alpha * twinkle).toFixed(3)})`;
        ctx.fillRect(sx * width, st.y * height, st.r, st.r);
      }

      // 2. Subtle radial core glow behind globe
      const coreGlow = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius * 1.28);
      coreGlow.addColorStop(0, "rgba(255, 24, 38, 0.16)");
      coreGlow.addColorStop(0.68, "rgba(140, 10, 18, 0.07)");
      coreGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // 3. Outer tactical calibration rings & cardinal crosshairs
      ctx.save();
      ctx.translate(cx, cy);

      // Outer dashed tactical ring (slow counter-rotation)
      ctx.save();
      ctx.rotate(-timeSec * 0.035);
      ctx.strokeStyle = "rgba(255, 42, 54, 0.18)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Inner precision ring
      ctx.strokeStyle = "rgba(255, 42, 54, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.055, 0, Math.PI * 2);
      ctx.stroke();

      // Tilted orbital track ellipse
      ctx.save();
      ctx.rotate(-0.28 + Math.sin(timeSec * 0.25) * 0.03);
      ctx.strokeStyle = "rgba(255, 42, 54, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.26, radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // 4 cardinal reticles + 4 outer field crosshairs
      const retDist = radius * 1.18;
      drawCrosshair(cx, cy - retDist, 6, 0.65);
      drawCrosshair(cx, cy + retDist, 6, 0.65);
      drawCrosshair(cx - retDist, cy, 6, 0.65);
      drawCrosshair(cx + retDist, cy, 6, 0.65);

      const diagDist = radius * 1.02;
      drawCrosshair(cx - diagDist, cy - diagDist * 0.62, 4, 0.3);
      drawCrosshair(cx + diagDist, cy - diagDist * 0.62, 4, 0.3);
      drawCrosshair(cx - diagDist, cy + diagDist * 0.62, 4, 0.3);
      drawCrosshair(cx + diagDist, cy + diagDist * 0.62, 4, 0.3);

      // 4. Subtle wireframe graticule (parallels & meridians)
      ctx.strokeStyle = "rgba(255, 38, 50, 0.09)";
      ctx.lineWidth = 0.75;
      for (let lat = -60; lat <= 60; lat += 30) {
        const latRad = lat * DEG2RAD;
        const y = Math.sin(latRad);
        const rLat = Math.cos(latRad);
        ctx.beginPath();
        let started = false;
        for (let lon = 0; lon <= 360; lon += 10) {
          const lonRad = lon * DEG2RAD;
          const [px, py, pz] = project(
            Math.cos(lonRad) * rLat,
            y,
            Math.sin(lonRad) * rLat,
            cosY,
            sinY,
            cosX,
            sinX,
            cx,
            cy,
            radius,
          );
          if (pz >= -0.05) {
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      for (let lon = 0; lon < 360; lon += 30) {
        const lonRad = lon * DEG2RAD;
        ctx.beginPath();
        let started = false;
        for (let lat = -85; lat <= 85; lat += 10) {
          const latRad = lat * DEG2RAD;
          const rLat = Math.cos(latRad);
          const [px, py, pz] = project(
            Math.cos(lonRad) * rLat,
            Math.sin(latRad),
            Math.sin(lonRad) * rLat,
            cosY,
            sinY,
            cosX,
            sinX,
            cx,
            cy,
            radius,
          );
          if (pz >= -0.05) {
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // 5. Land dots (back hemisphere first, then crisp front hemisphere)
      const dotBase = Math.max(1.25, radius * 0.0074);

      // Back hemisphere pass
      ctx.fillStyle = "rgba(135, 14, 22, 0.2)";
      for (let i = 0; i < landDots.length; i += 3) {
        const x = landDots[i]!;
        const y = landDots[i + 1]!;
        const z = landDots[i + 2]!;
        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const z2 = y * sinX + z1 * cosX;
        if (z2 < 0) {
          const y2 = y * cosX - z1 * sinX;
          ctx.fillRect(cx + x1 * radius, cy - y2 * radius, dotBase * 0.9, dotBase * 0.9);
        }
      }

      // Front hemisphere pass (3 depth buckets for fast batched fill)
      const frontMid: number[] = [];
      const frontBright: number[] = [];
      ctx.fillStyle = "rgba(195, 20, 30, 0.52)";
      for (let i = 0; i < landDots.length; i += 3) {
        const x = landDots[i]!;
        const y = landDots[i + 1]!;
        const z = landDots[i + 2]!;
        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const z2 = y * sinX + z1 * cosX;
        if (z2 >= 0) {
          const y2 = y * cosX - z1 * sinX;
          const px = cx + x1 * radius;
          const py = cy - y2 * radius;
          if (z2 > 0.62) {
            frontBright.push(px, py);
          } else if (z2 > 0.25) {
            frontMid.push(px, py);
          } else {
            ctx.fillRect(px, py, dotBase, dotBase);
          }
        }
      }

      ctx.fillStyle = "rgba(235, 28, 40, 0.82)";
      for (let i = 0; i < frontMid.length; i += 2) {
        ctx.fillRect(frontMid[i]!, frontMid[i + 1]!, dotBase * 1.15, dotBase * 1.15);
      }

      ctx.fillStyle = "rgba(255, 48, 60, 0.98)";
      for (let i = 0; i < frontBright.length; i += 2) {
        ctx.fillRect(frontBright[i]!, frontBright[i + 1]!, dotBase * 1.32, dotBase * 1.32);
      }

      // 6. Sphere limb / rim highlight
      ctx.strokeStyle = "rgba(255, 42, 54, 0.58)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // 7. Great-circle attack/telemetry arcs + animated packets
      for (let a = 0; a < arcs.length; a++) {
        const arc = arcs[a]!;
        const pts = arc.points;
        const projected: Array<[number, number, number]> = new Array(pts.length);
        let anyFront = false;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i]!;
          const proj = project(p[0], p[1], p[2], cosY, sinY, cosX, sinX, cx, cy, radius);
          projected[i] = proj;
          if (proj[2] > -0.1) anyFront = true;
        }
        if (!anyFront) continue;

        // Subtle trajectory curve
        ctx.strokeStyle = "rgba(255, 42, 54, 0.24)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        let penDown = false;
        for (let i = 0; i < projected.length; i++) {
          const [px, py, pz] = projected[i]!;
          if (pz > -0.15) {
            if (!penDown) {
              ctx.moveTo(px, py);
              penDown = true;
            } else {
              ctx.lineTo(px, py);
            }
          } else {
            penDown = false;
          }
        }
        ctx.stroke();

        // Traveling pulse comet along arc
        const headT = (((timeSec * arc.speed + arc.offset) % 1) + 1) % 1;
        const tailLen = 0.24;
        const totalSegs = projected.length - 1;
        const headIdx = headT * totalSegs;
        const tailIdx = Math.max(0, (headT - tailLen) * totalSegs);
        const startI = Math.max(0, Math.floor(tailIdx));
        const endI = Math.min(totalSegs, Math.ceil(headIdx));

        for (let i = startI; i < endI; i++) {
          const p0 = projected[i]!;
          const p1 = projected[i + 1]!;
          if (p0[2] < -0.12 && p1[2] < -0.12) continue;
          const frac = Math.max(0, Math.min(1, (i - tailIdx) / Math.max(1, headIdx - tailIdx)));
          ctx.strokeStyle = `rgba(255, ${Math.round(36 + frac * 196)}, ${Math.round(48 + frac * 187)}, ${(frac * 0.92).toFixed(3)})`;
          ctx.lineWidth = 1 + frac * 1.3;
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.stroke();
        }

        // Bright head spark
        const hi = Math.max(0, Math.min(totalSegs - 1, Math.floor(headIdx)));
        const hf = headIdx - hi;
        const hp0 = projected[hi]!;
        const hp1 = projected[hi + 1]!;
        const hx = hp0[0] + (hp1[0] - hp0[0]) * hf;
        const hy = hp0[1] + (hp1[1] - hp0[1]) * hf;
        const hz = hp0[2] + (hp1[2] - hp0[2]) * hf;
        if (hz > -0.1) {
          ctx.fillStyle = "#fff2f3";
          ctx.beginPath();
          ctx.arc(hx, hy, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 8. Glowing target hubs with sonar pulse rings
      for (let i = 0; i < HUBS.length; i++) {
        const hub = HUBS[i]!;
        const [px, py, pz] = project(
          hub.pos[0],
          hub.pos[1],
          hub.pos[2],
          cosY,
          sinY,
          cosX,
          sinX,
          cx,
          cy,
          radius,
        );
        if (pz < 0.04) continue;

        const depthAlpha = Math.min(1, pz * 1.4);
        const pulse = (timeSec * 0.65 + hub.phase) % 1;
        const ringR = 3.5 + pulse * 14;
        const ringAlpha = (1 - pulse) * 0.68 * depthAlpha;

        // Expanding sonar ring
        ctx.strokeStyle = `rgba(255, 42, 54, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(px, py, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Outer crimson glow
        const nodeGlow = ctx.createRadialGradient(px, py, 0.5, px, py, 9);
        nodeGlow.addColorStop(0, `rgba(255, 245, 246, ${(0.96 * depthAlpha).toFixed(3)})`);
        nodeGlow.addColorStop(0.35, `rgba(255, 42, 54, ${(0.78 * depthAlpha).toFixed(3)})`);
        nodeGlow.addColorStop(1, "rgba(255, 24, 38, 0)");
        ctx.fillStyle = nodeGlow;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();

        // Crisp hot center dot
        ctx.fillStyle = `rgba(255, 245, 246, ${depthAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reducedMotion) {
      renderFrame(2.4);
      return () => {
        ro.disconnect();
      };
    }

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let inView = true;
    let tabVisible = !document.hidden;

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      if (!dragging) {
        rotY += (0.095 + velocityY) * dt;
        velocityY *= 0.92;
        if (Math.abs(velocityY) < 0.0005) velocityY = 0;
      }
      rotX += (targetTiltX - rotX) * Math.min(1, dt * 6);

      renderFrame(elapsed);

      if (inView && tabVisible) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId && inView && tabVisible) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    const onVisibility = () => {
      tabVisible = !document.hidden;
      if (tabVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    return () => {
      stopLoop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={544}
      aria-hidden="true"
      className="hero-globe select-none"
    />
  );
}
