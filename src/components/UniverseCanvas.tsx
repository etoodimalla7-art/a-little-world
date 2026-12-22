import { useEffect, useRef } from 'react';
import { AsciiNode, ParkReaction, SceneId } from '../universe/types';
import { FIREWORK_COLORS, PALETTE, clamp, pick, seededRand } from '../universe/palette';
import { buildEnvelopeLayout, spawnEnvelopeNodes } from '../universe/generators/envelope';
import {
  buildGardenLayout,
  getResponsiveGardenMemories,
} from '../universe/generators/garden';
import { buildParkLayout, coasterPoint } from '../universe/generators/park';
import {
  buildBouquetLayout,
  buildFlatBillLayout,
} from '../universe/generators/bouquet';
import { buildFinaleHeartLayout } from '../universe/generators/finale';
import { FireworksEngine } from '../universe/fireworksEngine';
import { soundEngine } from '../audio/soundEngine';

export interface UniverseCanvasProps {
  scene: SceneId;
  envelopeOpen: boolean;
  bloomedMemories: Set<string>;
  activeMemoryId: string | null;
  parkReaction: ParkReaction;
  bouquetStage: 'bill' | 'bloom';
  kissBurstKey: number;
  kissed: boolean;
  onTapCanvas: (nx: number, ny: number) => void;
}

interface TargetPoint {
  char: string;
  color: string;
  tx: number;
  ty: number;
  scale: number;
  glow: number;
  tag: string;
  phase: number;
}

interface StarDot {
  x: number;
  y: number;
  char: string;
  color: string;
  phase: number;
  speed: number;
  size: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

function getSceneBackground(scene: SceneId, kissed: boolean): [string, string, string] {
  switch (scene) {
    case 'envelope':
      return ['#04050c', '#0b0d1f', '#171029'];
    case 'garden':
      return ['#060916', '#0c1626', '#16132c'];
    case 'park':
      return ['#070818', '#110f29', '#211433'];
    case 'bouquet':
      return ['#050c0d', '#091b1a', '#16192b'];
    case 'fireworks':
      return ['#040511', '#090b1f', '#120d26'];
    case 'finale':
      return kissed
        ? ['#0e0817', '#1f1024', '#2b1328']
        : ['#070716', '#140e24', '#1d1229'];
  }
}

export function UniverseCanvas({
  scene,
  envelopeOpen,
  bloomedMemories,
  activeMemoryId,
  parkReaction,
  bouquetStage,
  kissBurstKey,
  kissed,
  onTapCanvas,
}: UniverseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    scene,
    envelopeOpen,
    bloomedMemories,
    activeMemoryId,
    parkReaction,
    bouquetStage,
    kissed,
    onTapCanvas,
  });
  propsRef.current = {
    scene,
    envelopeOpen,
    bloomedMemories,
    activeMemoryId,
    parkReaction,
    bouquetStage,
    kissed,
    onTapCanvas,
  };

  const nodesRef = useRef<AsciiNode[]>([]);
  const sparksRef = useRef<SparkParticle[]>([]);
  const fireworksRef = useRef<FireworksEngine>(new FireworksEngine());
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const coasterRef = useRef({ t: 0.08, speed: 0.09, pause: 0 });
  const prevSceneRef = useRef<SceneId | null>(null);
  const prevEnvelopeOpenRef = useRef(false);
  const prevBouquetStageRef = useRef<'bill' | 'bloom'>('bill');
  const prevGardenKeyRef = useRef('');
  const prevKissKeyRef = useRef(0);
  const sceneEnteredAtRef = useRef(performance.now());
  const nextFireworkAtRef = useRef(0);

  const spawnBurst = (
    cx: number,
    cy: number,
    count: number,
    colors: readonly string[],
    chars: readonly string[] = ['*', '+', '.', 'o', '@'],
    speed = 0.24,
  ) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.04,
        char: pick(chars, i + Math.floor(Math.random() * 5)),
        color: pick(colors, i),
        life: 0,
        maxLife: 0.75 + Math.random() * 0.85,
        size: 0.8 + Math.random() * 0.55,
      });
    }
  };

  const morphNodesTo = (targets: TargetPoint[], scatter = 0.14) => {
    const existing = nodesRef.current;
    const next: AsciiNode[] = [];
    const maxLen = Math.max(existing.length, targets.length);

    for (let i = 0; i < maxLen; i++) {
      const tgt = targets[i];
      if (!tgt) {
        // Excess nodes gracefully disperse & fade out
        if (i < existing.length) {
          const old = existing[i];
          if (old.alpha > 0.06 && next.length < targets.length + 70) {
            const ang = seededRand(i * 19) * Math.PI * 2;
            next.push({
              ...old,
              tx: old.x + Math.cos(ang) * 0.25,
              ty: old.y + Math.sin(ang) * 0.25 - 0.08,
              vx: old.vx + Math.cos(ang) * scatter,
              vy: old.vy + Math.sin(ang) * scatter - 0.06,
              targetAlpha: 0,
            });
          }
        }
        continue;
      }

      if (i < existing.length) {
        const old = existing[i];
        const ang = seededRand(i * 23 + Date.now() * 0.001) * Math.PI * 2;
        next.push({
          ...old,
          char: tgt.char,
          color: tgt.color,
          tx: tgt.tx,
          ty: tgt.ty,
          vx: old.vx + Math.cos(ang) * scatter * (0.4 + Math.random() * 0.6),
          vy: old.vy + Math.sin(ang) * scatter * (0.4 + Math.random() * 0.6),
          scale: tgt.scale,
          targetAlpha: tgt.tag === 'fill' ? 0.5 : tgt.tag === 'trestle' ? 0.55 : 0.96,
          phase: tgt.phase,
          glow: tgt.glow,
          tag: tgt.tag,
        });
      } else {
        const spawnA = seededRand(i * 17) * Math.PI * 2;
        const dist = 0.18 + seededRand(i * 29) * 0.35;
        next.push({
          char: tgt.char,
          color: tgt.color,
          x: 0.5 + Math.cos(spawnA) * dist,
          y: 0.5 + Math.sin(spawnA) * dist,
          tx: tgt.tx,
          ty: tgt.ty,
          vx: Math.cos(spawnA) * scatter * 0.5,
          vy: Math.sin(spawnA) * scatter * 0.5,
          scale: tgt.scale,
          alpha: 0.04,
          targetAlpha: tgt.tag === 'fill' ? 0.5 : tgt.tag === 'trestle' ? 0.55 : 0.96,
          depth: 0.8 + seededRand(i * 7) * 0.4,
          phase: tgt.phase,
          glow: tgt.glow,
          tag: tgt.tag,
        });
      }
    }

    nodesRef.current = next;
  };

  // Trigger kiss heart supernova when kiss button is tapped
  useEffect(() => {
    if (kissBurstKey === 0 || kissBurstKey === prevKissKeyRef.current) return;
    prevKissKeyRef.current = kissBurstKey;
    const canvas = canvasRef.current;
    const aspect = canvas ? canvas.clientWidth / Math.max(1, canvas.clientHeight) : 1.4;
    morphNodesTo(buildFinaleHeartLayout(aspect, true), 0.16);
    spawnBurst(
      0.5,
      0.38,
      64,
      [PALETTE.pink, PALETTE.coral, PALETTE.gold, PALETTE.lavenderSoft, PALETTE.ivory],
      ['@', '#', '*', 'o', '+'],
      0.38,
    );
  }, [kissBurstKey]);

  // Trigger subtle sparkle bursts when user taps garden flower or bouquet
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    if (scene === 'garden' && activeMemoryId) {
      const mem = getResponsiveGardenMemories(aspect).find((m) => m.id === activeMemoryId);
      if (mem) {
        spawnBurst(
          mem.cx,
          mem.cy,
          28,
          [mem.color, mem.accent, PALETTE.ivory],
          ['*', '+', 'o', '@', '.'],
          0.22,
        );
      }
    }
  }, [activeMemoryId, scene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let aspect = width / Math.max(1, height);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      aspect = width / Math.max(1, height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fireworksRef.current.setQuality(width < 680, prefersReduced);
      // Re-sync layout for current scene on resize
      syncLayout(true);
    };

    // Ambient twinkling stardust field
    const starCount = width < 680 ? 55 : 95;
    const stars: StarDot[] = Array.from({ length: starCount }, (_, i) => ({
      x: seededRand(i * 11.3),
      y: seededRand(i * 27.1),
      char: pick(['.', ':', '*', '+'], i),
      color: pick(
        [PALETTE.ivory, PALETTE.lavenderSoft, PALETTE.pinkSoft, PALETTE.turquoiseSoft],
        i,
      ),
      phase: seededRand(i * 41.7) * Math.PI * 2,
      speed: 0.9 + seededRand(i * 19.2) * 1.4,
      size: 0.6 + seededRand(i * 5.9) * 0.45,
    }));

    const syncLayout = (soft = false) => {
      const p = propsRef.current;
      const scatter = soft || prefersReduced ? 0.01 : 0.16;

      if (p.scene === 'envelope') {
        if (nodesRef.current.length === 0) {
          nodesRef.current = spawnEnvelopeNodes(aspect);
        } else {
          morphNodesTo(buildEnvelopeLayout(aspect, p.envelopeOpen ? 1 : 0), scatter);
        }
      } else if (p.scene === 'garden') {
        morphNodesTo(
          buildGardenLayout(aspect, p.bloomedMemories, p.activeMemoryId),
          soft ? 0.01 : 0.18,
        );
      } else if (p.scene === 'park') {
        morphNodesTo(buildParkLayout(aspect), soft ? 0.01 : 0.18);
      } else if (p.scene === 'bouquet') {
        morphNodesTo(
          p.bouquetStage === 'bill'
            ? buildFlatBillLayout(aspect)
            : buildBouquetLayout(aspect),
          soft ? 0.01 : p.bouquetStage === 'bloom' ? 0.15 : 0.12,
        );
      } else if (p.scene === 'fireworks') {
        // Disperse bouquet gently upward into sky stardust!
        nodesRef.current = nodesRef.current.map((n, i) => ({
          ...n,
          tx: seededRand(i * 17),
          ty: 0.04 + seededRand(i * 31) * 0.52,
          vy: n.vy - (0.28 + Math.random() * 0.25),
          vx: n.vx + (Math.random() - 0.5) * 0.22,
          targetAlpha: i % 4 === 0 ? 0.55 : 0.08,
        }));
      } else if (p.scene === 'finale') {
        morphNodesTo(buildFinaleHeartLayout(aspect, p.kissed), soft ? 0.01 : 0.12);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX / Math.max(1, width);
      pointerRef.current.y = e.clientY / Math.max(1, height);
      pointerRef.current.active = true;
    };
    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      // Ignore taps inside interactive buttons/links/inputs/headers
      if (target?.closest('button, a, textarea, input, header')) return;

      const nx = e.clientX / Math.max(1, width);
      const ny = e.clientY / Math.max(1, height);
      pointerRef.current = { x: nx, y: ny, active: true };

      const p = propsRef.current;
      if (p.scene === 'fireworks') {
        fireworksRef.current.launch(nx, Math.min(0.55, Math.max(0.14, ny)));
        soundEngine.playShimmer();
      } else if (p.scene === 'bouquet') {
        spawnBurst(
          nx,
          ny,
          22,
          [PALETTE.gold, PALETTE.moneyBright, PALETTE.pinkSoft],
          ['$', '*', '+', '.'],
          0.22,
        );
        soundEngine.playShimmer();
      } else if (p.scene === 'envelope' && !p.envelopeOpen) {
        spawnBurst(nx, ny, 24, [PALETTE.pink, PALETTE.gold, PALETTE.lavenderSoft]);
      }

      p.onTapCanvas(nx, ny);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerdown', onPointerDown);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;
      const p = propsRef.current;

      // Detect scene / stage changes inside the animation loop cleanly
      if (prevSceneRef.current !== p.scene) {
        const previous = prevSceneRef.current;
        prevSceneRef.current = p.scene;
        sceneEnteredAtRef.current = now;

        if (p.scene === 'fireworks') {
          fireworksRef.current.clear();
          fireworksRef.current.launch(0.5, 0.28, 'heart');
          fireworksRef.current.launch(0.28, 0.32, 'chrysanthemum');
          fireworksRef.current.launch(0.72, 0.3, 'ring');
          nextFireworkAtRef.current = now + 900;
        } else if (previous === 'fireworks') {
          fireworksRef.current.clear();
        }

        if (p.scene === 'bouquet') {
          prevBouquetStageRef.current = p.bouquetStage;
        }
        syncLayout(previous === null);
      }

      if (p.scene === 'envelope' && prevEnvelopeOpenRef.current !== p.envelopeOpen) {
        prevEnvelopeOpenRef.current = p.envelopeOpen;
        morphNodesTo(buildEnvelopeLayout(aspect, p.envelopeOpen ? 1 : 0), 0.16);
        if (p.envelopeOpen) {
          spawnBurst(
            0.5,
            0.46,
            46,
            [PALETTE.pink, PALETTE.gold, PALETTE.lavender, PALETTE.turquoise],
            ['*', '+', 'o', '@'],
            0.32,
          );
        }
      }

      if (p.scene === 'bouquet' && prevBouquetStageRef.current !== p.bouquetStage) {
        prevBouquetStageRef.current = p.bouquetStage;
        morphNodesTo(
          p.bouquetStage === 'bill'
            ? buildFlatBillLayout(aspect)
            : buildBouquetLayout(aspect),
          0.18,
        );
        if (p.bouquetStage === 'bloom') {
          spawnBurst(
            0.5,
            0.48,
            42,
            [PALETTE.moneyBright, PALETTE.gold, PALETTE.moneyGreen, PALETTE.pinkSoft],
            ['$', '*', '+', 'o'],
            0.28,
          );
        }
      }

      const gardenKey = `${Array.from(p.bloomedMemories).sort().join(',')}|${p.activeMemoryId ?? ''}`;
      if (p.scene === 'garden' && prevGardenKeyRef.current !== gardenKey) {
        prevGardenKeyRef.current = gardenKey;
        morphNodesTo(
          buildGardenLayout(aspect, p.bloomedMemories, p.activeMemoryId),
          0.025,
        );
      }

      // 1. Paint rich layered midnight nebula background
      const [c0, c1, c2] = getSceneBackground(p.scene, p.kissed);
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.44,
        width * 0.04,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78,
      );
      grad.addColorStop(0, c2);
      grad.addColorStop(0.55, c1);
      grad.addColorStop(1, c0);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric aura glow pools per scene
      const auraColor =
        p.scene === 'bouquet'
          ? 'rgba(76, 224, 140, 0.08)'
          : p.scene === 'finale' && p.kissed
          ? 'rgba(255, 126, 182, 0.14)'
          : p.scene === 'garden'
          ? 'rgba(76, 232, 216, 0.07)'
          : p.scene === 'park'
          ? 'rgba(185, 155, 255, 0.09)'
          : 'rgba(255, 126, 182, 0.07)';
      const aura = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        0,
        width * 0.5,
        height * 0.48,
        Math.min(width, height) * 0.45,
      );
      aura.addColorStop(0, auraColor);
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Soft pointer halo light following cursor / finger
      if (pointerRef.current.active && !prefersReduced) {
        const px = pointerRef.current.x * width;
        const py = pointerRef.current.y * height;
        const pGlow = ctx.createRadialGradient(px, py, 0, px, py, 140);
        pGlow.addColorStop(0, 'rgba(255, 210, 230, 0.10)');
        pGlow.addColorStop(0.5, 'rgba(185, 155, 255, 0.04)');
        pGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = pGlow;
        ctx.fillRect(0, 0, width, height);
      }

      const baseFontSize = clamp(width < 680 ? width / 38 : width / 84, 10.5, 16);

      // 2. Ambient background stardust
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.globalAlpha = p.scene === 'fireworks' ? tw * 0.95 : tw * 0.52;
        ctx.fillStyle = s.color;
        ctx.font = `500 ${Math.max(8, baseFontSize * s.size)}px "JetBrains Mono", monospace`;
        ctx.fillText(s.char, s.x * width, s.y * height);
      }
      ctx.restore();

      // 3. Update & render living ASCII node morph system
      const nodes = nodesRef.current;
      const spring = prefersReduced ? 12 : 4.8;
      const damping = Math.exp(-5.4 * dt);

      const ferrisCx = aspect < 0.85 ? 0.22 : 0.18;
      const ferrisCy = aspect < 0.85 ? 0.52 : 0.5;
      const ferrisRx = aspect < 0.85 ? 0.11 : 0.088;
      const ferrisRy = ferrisRx * Math.min(1.85, Math.max(0.85, aspect));

      const wobbleX =
        p.scene === 'park' && p.parkReaction === 'pray' && !prefersReduced
          ? Math.sin(t * 28) * 0.004
          : 0;
      const tiltX =
        p.scene === 'bouquet' && pointerRef.current.active && !prefersReduced
          ? (pointerRef.current.x - 0.5) * 0.03
          : 0;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        let goalX = n.tx + wobbleX;
        let goalY = n.ty;

        // Per-scene organic living motion
        if (p.scene === 'envelope') {
          const floatY = Math.sin(t * 1.45) * 0.012;
          goalY += floatY;
          if (n.tag === 'aura') {
            goalX += Math.cos(t * 0.9 + n.phase) * 0.009;
            goalY += Math.sin(t * 1.1 + n.phase) * 0.01;
          }
          if (n.tag === 'seal') {
            goalY += Math.sin(t * 3.1) * 0.003;
          }
        } else if (p.scene === 'garden') {
          const sway = Math.sin(t * 1.3 + n.phase * 0.5) * 0.006;
          if (n.tag?.includes('flower')) {
            goalX += sway;
            goalY += Math.cos(t * 1.1 + n.phase) * 0.003;
          } else if (n.tag === 'firefly') {
            goalX += Math.sin(t * 0.75 + n.phase) * 0.038;
            goalY += Math.cos(t * 0.92 + n.phase * 1.2) * 0.025;
          } else if (n.tag === 'grass') {
            goalX += Math.sin(t * 1.7 + n.phase) * 0.004;
          }
        } else if (p.scene === 'park') {
          if (n.tag?.startsWith('ferris-rim:')) {
            const ang = n.phase + t * 0.35;
            goalX = ferrisCx + Math.cos(ang) * ferrisRx;
            goalY = ferrisCy + Math.sin(ang) * ferrisRy;
          }
        } else if (p.scene === 'bouquet') {
          const swayAmt = n.tag === 'shimmer' ? 0.012 : 0.005;
          goalX += Math.sin(t * 0.95 + n.phase * 0.4) * swayAmt + tiltX * n.depth;
          goalY += Math.cos(t * 1.15 + n.phase * 0.3) * 0.004;
          if (n.tag === 'shimmer') {
            goalY += Math.sin(t * 1.4 + n.phase) * 0.015;
          }
        } else if (p.scene === 'finale') {
          if (n.tag === 'heart' || n.tag === 'heart-core') {
            const beat = 1 + Math.sin(t * (p.kissed ? 3.4 : 2.1)) * (p.kissed ? 0.055 : 0.028);
            const hy = aspect < 0.85 ? 0.36 : 0.37;
            goalX = 0.5 + (n.tx - 0.5) * beat;
            goalY = hy + (n.ty - hy) * beat;
          } else {
            goalX += Math.sin(t * 0.8 + n.phase) * 0.012;
            goalY += Math.cos(t * 0.95 + n.phase) * 0.012;
          }
        }

        // Smooth spring convergence
        const ax = (goalX - n.x) * spring;
        const ay = (goalY - n.y) * spring;
        n.vx = (n.vx + ax * dt) * damping;
        n.vy = (n.vy + ay * dt) * damping;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.alpha += (n.targetAlpha - n.alpha) * Math.min(1, dt * 4.5);

        if (n.alpha < 0.03) continue;

        const px = n.x * width;
        const py = n.y * height;

        // Subtle interactive pointer illumination
        let boost = 0;
        if (pointerRef.current.active) {
          const dx = n.x - pointerRef.current.x;
          const dy = n.y - pointerRef.current.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.025) {
            boost = (1 - d2 / 0.025) * 0.55;
          }
        }

        const twinkle =
          n.tag === 'star' || n.tag === 'aura' || n.tag === 'shimmer' || n.tag === 'firefly'
            ? 0.65 + 0.35 * Math.sin(t * 2.5 + n.phase)
            : n.tag === 'track'
            ? 0.78 + 0.22 * Math.sin(t * 4.2 + n.phase)
            : 1;

        ctx.globalAlpha = clamp(n.alpha * twinkle + boost * 0.3, 0, 1);
        ctx.fillStyle = n.color;
        const glowBlur = (n.glow + boost) * (width < 680 ? 8 : 11);
        ctx.shadowColor = n.color;
        ctx.shadowBlur = glowBlur;
        const fs = Math.max(9, baseFontSize * n.scale * (1 + boost * 0.14));
        ctx.font = `${n.glow > 0.85 ? 700 : 600} ${fs}px "JetBrains Mono", monospace`;
        ctx.fillText(n.char, px, py);
      }
      ctx.restore();

      // 4. Park live animated coaster train + Ferris spokes
      if (p.scene === 'park') {
        const c = coasterRef.current;
        const mult =
          p.parkReaction === 'brave'
            ? 1.75
            : p.parkReaction === 'think'
            ? 0.52
            : p.parkReaction === 'pray'
            ? 1.5
            : 1.0;

        // Pause cheekily near summit when user picks "Je vais réfléchir"
        if (p.parkReaction === 'think' && c.t > 0.32 && c.t < 0.35 && c.pause < 1.6) {
          c.pause += dt;
        } else {
          if (c.t > 0.37) c.pause = 0;
          const pt = coasterPoint(c.t);
          const slopeSpeed = pt.slope > 0.18 ? 1.85 : pt.slope < -0.18 ? 0.62 : 1.0;
          c.t += 0.088 * slopeSpeed * mult * dt;
          if (c.t > 1.02) c.t = 0;
        }

        // Draw delicate rotating Ferris wheel spokes
        ctx.save();
        ctx.strokeStyle = 'rgba(185, 155, 255, 0.25)';
        ctx.lineWidth = 1;
        for (let s = 0; s < 10; s++) {
          const ang = (s / 10) * Math.PI * 2 + t * 0.35;
          ctx.beginPath();
          ctx.moveTo(ferrisCx * width, ferrisCy * height);
          ctx.lineTo(
            (ferrisCx + Math.cos(ang) * ferrisRx) * width,
            (ferrisCy + Math.sin(ang) * ferrisRy) * height,
          );
          ctx.stroke();
        }
        ctx.restore();

        // Draw 3 glowing multi-car ASCII coaster carts along the live track
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const carts = [
          { off: 0, glyph: '[@]', col: PALETTE.gold },
          { off: -0.026, glyph: '[O]', col: PALETTE.pink },
          { off: -0.052, glyph: '[o]', col: PALETTE.turquoise },
        ];
        carts.forEach((cart) => {
          const ct = c.t + cart.off;
          if (ct < 0 || ct > 1) return;
          const pos = coasterPoint(ct);
          ctx.save();
          ctx.translate(pos.x * width, (pos.y - 0.014) * height);
          ctx.rotate(pos.slope * 0.72);
          ctx.fillStyle = cart.col;
          ctx.shadowColor = cart.col;
          ctx.shadowBlur = 14;
          ctx.font = `700 ${Math.max(11, baseFontSize * 1.15)}px "JetBrains Mono", monospace`;
          ctx.fillText(cart.glyph, 0, 0);
          ctx.restore();
        });
        ctx.restore();

        // Trailing playful reaction particles from the train
        if (Math.random() < (p.parkReaction === 'brave' ? 0.55 : p.parkReaction === 'pray' ? 0.45 : 0.16)) {
          const head = coasterPoint(clamp(c.t, 0, 1));
          sparksRef.current.push({
            x: head.x,
            y: head.y - 0.016,
            vx: -0.06 + (Math.random() - 0.5) * 0.06,
            vy: -0.05 - Math.random() * 0.05,
            char:
              p.parkReaction === 'think'
                ? '?'
                : p.parkReaction === 'pray'
                ? pick(['*', '!', 'o'], Math.floor(Math.random() * 3))
                : pick(['*', '+', '.'], Math.floor(Math.random() * 3)),
            color:
              p.parkReaction === 'brave'
                ? PALETTE.gold
                : p.parkReaction === 'pray'
                ? PALETTE.pink
                : PALETTE.turquoiseSoft,
            life: 0,
            maxLife: 0.75,
            size: 0.85,
          });
        }
      }

      // 5. Fireworks spectacle engine (Scene 05)
      if (p.scene === 'fireworks') {
        if (now >= nextFireworkAtRef.current) {
          fireworksRef.current.launch();
          if (Math.random() > 0.52) {
            fireworksRef.current.launch();
          }
          nextFireworkAtRef.current = now + (prefersReduced ? 1800 : 760 + Math.random() * 680);
        }
        const booms = fireworksRef.current.update(dt, aspect);
        if (booms > 0) {
          soundEngine.playFireworkPop();
        }
        fireworksRef.current.draw(ctx, width, height, baseFontSize);
      }

      // 6. Temporary burst sparks (envelope open, bloom, bouquet sparkle, kiss explosion)
      if (sparksRef.current.length > 0) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const remaining: SparkParticle[] = [];
        for (let i = 0; i < sparksRef.current.length; i++) {
          const sp = sparksRef.current[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) continue;
          sp.vy += 0.11 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const a = 1 - sp.life / sp.maxLife;
          ctx.globalAlpha = a;
          ctx.fillStyle = sp.color;
          ctx.shadowColor = sp.color;
          ctx.shadowBlur = 10;
          ctx.font = `700 ${Math.max(10, baseFontSize * sp.size)}px "JetBrains Mono", monospace`;
          ctx.fillText(sp.char, sp.x * width, sp.y * height);
          remaining.push(sp);
        }
        sparksRef.current = remaining;
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Univers génératif en art ASCII"
      className="fixed inset-0 w-full h-full block touch-none select-none"
    />
  );
}
