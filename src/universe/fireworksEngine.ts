import { BurstShape, FireworkParticle } from './types';
import { FIREWORK_COLORS, PALETTE, brightnessToChar } from './palette';

const SHAPES: BurstShape[] = ['chrysanthemum', 'willow', 'ring', 'heart', 'sparkle'];

export class FireworksEngine {
  public particles: FireworkParticle[] = [];
  private shapeIdx = 0;
  private maxParticles = 520;

  public setQuality(isMobile: boolean, reducedMotion: boolean) {
    if (reducedMotion) {
      this.maxParticles = 120;
    } else if (isMobile) {
      this.maxParticles = 340;
    } else {
      this.maxParticles = 620;
    }
  }

  public clear() {
    this.particles = [];
  }

  public launch(targetX?: number, targetY?: number, shapeOverride?: BurstShape) {
    const startX = targetX !== undefined ? targetX : 0.14 + Math.random() * 0.72;
    const goalY = targetY !== undefined ? targetY : 0.16 + Math.random() * 0.32;
    const vy = -(0.52 + (0.95 - goalY) * 0.45);
    const vx = (Math.random() - 0.5) * 0.08;
    const color =
      FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const shape =
      shapeOverride ?? SHAPES[this.shapeIdx++ % SHAPES.length];

    this.particles.push({
      x: startX,
      y: 0.96,
      vx,
      vy,
      color,
      life: 0,
      maxLife: Math.max(0.55, Math.min(1.05, (0.96 - goalY) / Math.abs(vy))),
      size: 1.2,
      gravity: 0.18,
      drag: 0.992,
      trail: [],
      isRocket: true,
      shape,
    });
  }

  public explode(
    x: number,
    y: number,
    baseColor: string,
    shape: BurstShape,
    aspect: number,
  ) {
    if (this.particles.length > this.maxParticles) return;
    const aspectScale = Math.min(1.85, Math.max(0.85, aspect));
    const secondary =
      FIREWORK_COLORS[
        (FIREWORK_COLORS.indexOf(baseColor as (typeof FIREWORK_COLORS)[number]) + 2) %
          FIREWORK_COLORS.length
      ] ?? PALETTE.gold;

    const count =
      this.maxParticles < 200 ? 28 : this.maxParticles < 400 ? 52 : 76;

    for (let i = 0; i < count; i++) {
      let vx = 0;
      let vy = 0;
      let life = 1.4 + Math.random() * 0.9;
      let gravity = 0.13;
      let drag = 0.972;
      let color = i % 3 === 0 ? secondary : baseColor;

      if (shape === 'heart') {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        const speed = 0.0115 + Math.random() * 0.0025;
        vx = hx * speed;
        vy = hy * speed * aspectScale * 0.85;
        color = i % 4 === 0 ? PALETTE.goldSoft : i % 2 === 0 ? PALETTE.pink : PALETTE.coral;
        gravity = 0.04;
        drag = 0.968;
        life = 1.7 + Math.random() * 0.5;
      } else if (shape === 'ring') {
        const a = (i / count) * Math.PI * 2;
        const isInner = i % 3 === 0;
        const spd = isInner ? 0.11 : 0.21;
        vx = Math.cos(a) * spd;
        vy = Math.sin(a) * spd * aspectScale * 0.88;
        color = isInner ? PALETTE.gold : baseColor;
        gravity = 0.07;
        drag = 0.965;
        life = 1.5 + Math.random() * 0.4;
      } else if (shape === 'willow') {
        const a = Math.random() * Math.PI * 2;
        const spd = 0.08 + Math.random() * 0.14;
        vx = Math.cos(a) * spd;
        vy = Math.sin(a) * spd * aspectScale * 0.82 - 0.04;
        color = i % 3 === 0 ? PALETTE.ivory : PALETTE.goldSoft;
        gravity = 0.21;
        drag = 0.955;
        life = 2.0 + Math.random() * 0.8;
      } else if (shape === 'sparkle') {
        const a = Math.random() * Math.PI * 2;
        const spd = 0.06 + Math.random() * 0.24;
        vx = Math.cos(a) * spd;
        vy = Math.sin(a) * spd * aspectScale * 0.85;
        color = FIREWORK_COLORS[i % FIREWORK_COLORS.length];
        gravity = 0.1;
        drag = 0.96;
        life = 1.1 + Math.random() * 0.85;
      } else {
        // Chrysanthemum
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
        const spd = 0.13 + Math.random() * 0.11;
        vx = Math.cos(a) * spd;
        vy = Math.sin(a) * spd * aspectScale * 0.85;
      }

      this.particles.push({
        x,
        y,
        vx,
        vy,
        color,
        life: 0,
        maxLife: life,
        size: 0.72 + Math.random() * 0.58,
        gravity,
        drag,
        trail: [],
      });
    }
  }

  public update(dt: number, aspect: number): number {
    let explosions = 0;
    const alive: FireworkParticle[] = [];

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life += dt;

      if (p.trail.length > (p.isRocket ? 6 : 4)) {
        p.trail.shift();
      }
      p.trail.push({ x: p.x, y: p.y });

      p.vy += p.gravity * dt;
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.life >= p.maxLife) {
        if (p.isRocket) {
          this.explode(p.x, p.y, p.color, p.shape ?? 'chrysanthemum', aspect);
          explosions += 1;
        }
        continue;
      }

      if (p.y > 1.18 || p.x < -0.1 || p.x > 1.1) continue;
      alive.push(p);
    }

    this.particles = alive;
    return explosions;
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    baseFontSize: number,
  ) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const progress = p.life / p.maxLife;
      const fade = Math.max(0, 1 - Math.pow(progress, 1.45));

      // Draw soft glowing ASCII trail dots
      for (let t = 0; t < p.trail.length; t++) {
        const tp = p.trail[t];
        const tAlpha = ((t + 1) / (p.trail.length + 1)) * fade * 0.45;
        if (tAlpha < 0.04) continue;
        ctx.globalAlpha = tAlpha;
        ctx.fillStyle = p.color;
        ctx.font = `600 ${Math.max(8, baseFontSize * p.size * 0.72)}px "JetBrains Mono", monospace`;
        ctx.fillText(p.isRocket ? '|' : '.', tp.x * w, tp.y * h);
      }

      // Draw bright head glyph scaled by brightness
      const px = p.x * w;
      const py = p.y * h;
      const ch = p.isRocket ? '^' : brightnessToChar(fade);
      ctx.globalAlpha = fade;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = fade > 0.5 ? 12 : 5;
      ctx.font = `700 ${Math.max(10, baseFontSize * p.size)}px "JetBrains Mono", monospace`;
      ctx.fillText(ch, px, py);
    }

    ctx.restore();
  }
}
