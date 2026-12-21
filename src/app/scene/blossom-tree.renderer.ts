/**
 * Canvas renderer for the home-page cherry blossom tree: branches grow with a green glow,
 * then pink blossoms bloom in glowing clusters and petals drift down to the ground.
 * Framework-free so it can run outside Angular change detection.
 */

interface Branch {
  x1: number; y1: number; cx: number; cy: number; x2: number; y2: number;
  width: number; start: number; end: number;
}
interface Tip { x: number; y: number; t: number; spread: number }
interface Blossom { x: number; y: number; size: number; sprite: number; alpha: number; bloomAt: number; phase: number }
interface Petal {
  x: number; y: number; vy: number; vx: number; sway: number; freq: number; phase: number;
  rot: number; spin: number; size: number; landY: number; landedAt: number;
}
interface Star { x: number; y: number; r: number; phase: number; speed: number }
interface Rock { x: number; y: number; rx: number; ry: number; shade: string }

const MAX_DEPTH = 7;
const BLOSSOM_COLORS = ['#ffe3ee', '#ffc2d9', '#ffa6c6', '#ff8db6', '#ffd6e6', '#ff76a8'];
const BARK = '#2e1b26';
const GLOW_STROKE = '#c9ffd9';
const GLOW_SHADOW = '#3dff8a';
/** How long a branch keeps glowing after it has finished growing, in seconds. */
const GLOW_FADE = 1.6;

/** Small seeded PRNG so a resize rebuilds the very same tree. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutBack = (v: number) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2);
};

function makeSprite(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.12, color);
  grad.addColorStop(0.35, color + '66');
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export class BlossomTreeRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly sprites = BLOSSOM_COLORS.map(makeSprite);
  private readonly bg = document.createElement('canvas');
  private readonly barkLayer = document.createElement('canvas');
  private barkBaked = false;

  private w = 0;
  private h = 0;
  private dpr = 1;
  private groundY = 0;
  private scale = 1;
  private canopyX = 0;
  private canopyY = 0;
  private canopyR = 0;

  private branches: Branch[] = [];
  private blossoms: Blossom[] = [];
  private petals: Petal[] = [];
  private stars: Star[] = [];
  private rocks: Rock[] = [];
  private growEnd = 0;
  private bloomStart = 0;
  private bloomEnd = 0;
  private maxPetals = 40;
  private petalRng = Math.random;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly seed = (Math.random() * 1e9) | 0) {
    this.ctx = canvas.getContext('2d')!;
  }

  /** Seconds until the tree is in full bloom. */
  get fullBloomAt(): number {
    return this.bloomEnd;
  }

  resize(width: number, height: number, dpr: number): void {
    this.w = Math.max(1, width);
    this.h = Math.max(1, height);
    this.dpr = Math.min(2, Math.max(1, dpr));
    for (const c of [this.canvas, this.bg, this.barkLayer]) {
      c.width = Math.round(this.w * this.dpr);
      c.height = Math.round(this.h * this.dpr);
    }
    this.build();
    this.paintBackground();
    this.barkBaked = false;
    this.petals = [];
  }

  /** Draws the scene at `t` seconds since the animation started; `dt` advances the falling petals. */
  render(t: number, dt: number): void {
    const { ctx, w, h, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(this.bg, 0, 0, w, h);

    const bloom = clamp01((t - this.bloomStart) / Math.max(0.1, this.bloomEnd - this.bloomStart));
    this.drawStars(t);
    this.drawHalo(bloom);
    this.drawBranches(t);
    this.drawRocks();
    this.drawBlossoms(t);
    this.updatePetals(t, dt, bloom);
    this.drawPetals(t);
  }

  // ---------- Scene construction ----------

  private build(): void {
    const rng = mulberry32(this.seed);
    const rand = (a = 0, b = 1) => a + (b - a) * rng();
    const gauss = () => (rng() + rng() + rng() - 1.5) / 1.5;

    // Grow the tree in unit space (trunk length 1, base at 0,0) and fit it to the screen afterwards.
    const branches: Branch[] = [];
    const tips: Tip[] = [];
    const grow = (x: number, y: number, angle: number, len: number, width: number, depth: number, start: number) => {
      const x2 = x + Math.cos(angle) * len;
      const y2 = y + Math.sin(angle) * len;
      const bend = rand(-0.16, 0.16) * len;
      const cx = (x + x2) / 2 - Math.sin(angle) * bend;
      const cy = (y + y2) / 2 + Math.cos(angle) * bend;
      const end = start + 0.2 + 0.75 * len;
      branches.push({ x1: x, y1: y, cx, cy, x2, y2, width, start, end });
      // Blossom anchors: big soft puffs around the mid-level forks, tight clusters at the twigs.
      if (depth === 3 || depth === 4) tips.push({ x: x2, y: y2, t: end, spread: depth === 3 ? 0.5 : 0.38 });
      if (depth >= 5) tips.push({ x: (x + x2) / 2, y: (y + y2) / 2, t: (start + end) / 2, spread: 0.22 });
      if (depth === MAX_DEPTH) {
        tips.push({ x: x2, y: y2, t: end, spread: 0.2 });
        return;
      }
      const n = depth === 0 ? 3 : rng() < 0.3 ? 3 : 2;
      const spread = depth === 0 ? 0.7 : depth === 1 ? 0.55 : 0.42;
      for (let i = 0; i < n; i++) {
        let a = angle + (i - (n - 1) / 2) * spread + rand(-0.2, 0.2);
        a += (-Math.PI / 2 - a) * (depth === 0 ? 0.04 : 0.16);
        grow(x2, y2, a, len * rand(0.72, 0.82), width * 0.62, depth + 1, end - 0.05);
      }
    };
    grow(0, 0, -Math.PI / 2 + rand(-0.05, 0.05), 0.85, 0.2, 0, 0.25);

    const area = this.w * this.h;
    const count = Math.round(Math.min(2600, Math.max(1500, area / 420)));
    const totalWeight = tips.reduce((sum, tip) => sum + tip.spread, 0);
    const blossoms: Blossom[] = [];
    let carry = 0;
    for (const tip of tips) {
      carry += (count * tip.spread) / totalWeight;
      for (; carry >= 1; carry--) {
        blossoms.push({
          x: tip.x + gauss() * tip.spread,
          y: tip.y + gauss() * tip.spread,
          size: rand(0.6, 1.5),
          sprite: (rng() * BLOSSOM_COLORS.length) | 0,
          alpha: rand(0.3, 0.85),
          bloomAt: tip.t - 0.3 + rand(0, 1.8),
          phase: rand(0, Math.PI * 2),
        });
      }
    }

    // Fit: the bounding box of branches + blossoms goes between the title area and the ground.
    let minX = 0, maxX = 0, minY = 0;
    for (const b of blossoms) {
      minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x); minY = Math.min(minY, b.y);
    }
    this.groundY = this.h * 0.83;
    const topLimit = this.h * 0.17;
    const fitY = (this.groundY - topLimit) / -minY;
    const k = Math.min((this.w * 0.86) / (maxX - minX), fitY);
    // On tall portrait screens stretch the tree upwards a little so it doesn't sit in empty sky.
    const ky = Math.min(k * 1.35, fitY);
    const baseX = this.w / 2 - ((minX + maxX) / 2) * k;
    const baseY = this.groundY + 6;
    this.scale = k;

    this.branches = branches.map((b) => ({
      x1: baseX + b.x1 * k, y1: baseY + b.y1 * ky,
      cx: baseX + b.cx * k, cy: baseY + b.cy * ky,
      x2: baseX + b.x2 * k, y2: baseY + b.y2 * ky,
      width: Math.max(0.8, b.width * k), start: b.start, end: b.end,
    }));
    const dot = Math.max(1.5, k * 0.016);
    this.blossoms = blossoms.map((b) => ({ ...b, x: baseX + b.x * k, y: baseY + b.y * ky, size: b.size * dot }));
    // Paint back-to-front by bloom time so late blossoms pop on top.
    this.blossoms.sort((a, b) => a.bloomAt - b.bloomAt);

    this.growEnd = Math.max(...branches.map((b) => b.end));
    this.bloomStart = this.blossoms[0]?.bloomAt ?? 0;
    this.bloomEnd = Math.max(...this.blossoms.map((b) => b.bloomAt)) + 0.6;
    this.maxPetals = Math.round(Math.min(90, Math.max(35, count / 28)));
    this.petalRng = mulberry32(this.seed ^ 0x9e3779b9);

    let sx = 0, sy = 0;
    for (const b of this.blossoms) { sx += b.x; sy += b.y; }
    this.canopyX = sx / this.blossoms.length;
    this.canopyY = sy / this.blossoms.length;
    this.canopyR = Math.max((maxX - minX) * k * 0.6, -minY * ky * 0.5);

    this.stars = Array.from({ length: Math.round(Math.min(140, area / 9000)) }, () => ({
      x: rand(0, this.w), y: rand(0, this.groundY * 0.95), r: rand(0.4, 1.3),
      phase: rand(0, Math.PI * 2), speed: rand(0.6, 2),
    }));

    const rockShades = ['#3a2d38', '#463744', '#2f242e', '#524150'];
    this.rocks = Array.from({ length: 9 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const rx = rand(0.09, 0.2) * k;
      return {
        x: baseX + side * rand(0.06, 0.75) * k,
        y: baseY + rand(0.02, 0.14) * k,
        rx, ry: rx * rand(0.5, 0.7),
        shade: rockShades[i % rockShades.length],
      };
    }).sort((a, b) => a.y - b.y);
  }

  private paintBackground(): void {
    const g = this.bg.getContext('2d')!;
    const { w, h, groundY } = this;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const sky = g.createRadialGradient(this.canopyX, this.canopyY, 0, this.canopyX, this.canopyY, Math.max(w, h) * 0.8);
    sky.addColorStop(0, '#1e1024');
    sky.addColorStop(0.5, '#0e0712');
    sky.addColorStop(1, '#040205');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    g.beginPath();
    g.moveTo(0, groundY + h * 0.03);
    g.quadraticCurveTo(w / 2, groundY - h * 0.03, w, groundY + h * 0.03);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
    const ground = g.createLinearGradient(0, groundY - h * 0.03, 0, h);
    ground.addColorStop(0, '#22161f');
    ground.addColorStop(1, '#09060a');
    g.fillStyle = ground;
    g.fill();
  }

  // ---------- Drawing ----------

  private drawStars(t: number): void {
    const { ctx } = this;
    ctx.fillStyle = '#ffffff';
    for (const s of this.stars) {
      ctx.globalAlpha = 0.15 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  }

  private drawHalo(bloom: number): void {
    if (bloom <= 0) return;
    const { ctx } = this;
    const r = this.canopyR * 1.3;
    const halo = ctx.createRadialGradient(this.canopyX, this.canopyY, 0, this.canopyX, this.canopyY, r);
    halo.addColorStop(0, `rgba(255, 110, 170, ${0.22 * bloom})`);
    halo.addColorStop(0.55, `rgba(255, 90, 150, ${0.08 * bloom})`);
    halo.addColorStop(1, 'rgba(255, 90, 150, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(this.canopyX - r, this.canopyY - r, r * 2, r * 2);

    // Pink light spilling onto the ground under the tree.
    const gx = this.w / 2;
    const gy = this.groundY + this.h * 0.04;
    const gr = this.canopyR * 1.1;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(1, 0.22);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
    pool.addColorStop(0, `rgba(255, 140, 190, ${0.2 * bloom})`);
    pool.addColorStop(1, 'rgba(255, 140, 190, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(-gr, -gr, gr * 2, gr * 2);
    ctx.restore();
  }

  private drawBranches(t: number): void {
    const { ctx } = this;
    if (this.barkBaked) {
      ctx.drawImage(this.barkLayer, 0, 0, this.w, this.h);
      return;
    }

    ctx.lineCap = 'round';
    ctx.strokeStyle = BARK;
    for (const b of this.branches) {
      if (t <= b.start) continue;
      this.strokeBranch(ctx, b, clamp01((t - b.start) / (b.end - b.start)), b.width);
    }

    ctx.strokeStyle = GLOW_STROKE;
    ctx.shadowColor = GLOW_SHADOW;
    ctx.shadowBlur = 10;
    for (const b of this.branches) {
      if (t <= b.start || t >= b.end + GLOW_FADE) continue;
      ctx.globalAlpha = t < b.end ? 1 : 1 - (t - b.end) / GLOW_FADE;
      this.strokeBranch(ctx, b, clamp01((t - b.start) / (b.end - b.start)), Math.max(0.8, b.width * 0.45));
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // Once nothing grows or glows any more, cache the bark and stop re-stroking every frame.
    if (t > this.growEnd + GLOW_FADE) {
      const g = this.barkLayer.getContext('2d')!;
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.clearRect(0, 0, this.w, this.h);
      g.lineCap = 'round';
      g.strokeStyle = BARK;
      for (const b of this.branches) this.strokeBranch(g, b, 1, b.width);
      this.barkBaked = true;
    }
  }

  /** Strokes the first `p` (0..1) of a branch's quadratic curve. */
  private strokeBranch(g: CanvasRenderingContext2D, b: Branch, p: number, width: number): void {
    const qx = b.x1 + (b.cx - b.x1) * p;
    const qy = b.y1 + (b.cy - b.y1) * p;
    const rx = b.cx + (b.x2 - b.cx) * p;
    const ry = b.cy + (b.y2 - b.cy) * p;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(b.x1, b.y1);
    g.quadraticCurveTo(qx, qy, qx + (rx - qx) * p, qy + (ry - qy) * p);
    g.stroke();
  }

  private drawRocks(): void {
    const { ctx } = this;
    for (const r of this.rocks) {
      ctx.fillStyle = r.shade;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, Math.PI, 0);
      ctx.lineTo(r.x + r.rx, r.y + r.ry * 0.25);
      ctx.lineTo(r.x - r.rx, r.y + r.ry * 0.25);
      ctx.fill();
    }
  }

  private drawBlossoms(t: number): void {
    const { ctx, sprites } = this;
    const swayAmp = this.scale * 0.012;
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.blossoms) {
      const age = t - b.bloomAt;
      if (age <= 0) break; // sorted by bloomAt
      const grow = age < 0.6 ? easeOutBack(age / 0.6) : 1;
      const flash = age < 0.6 ? 1 + (1 - age / 0.6) * 0.8 : 1;
      const twinkle = 0.85 + 0.15 * Math.sin(t * 1.7 + b.phase);
      const size = b.size * 6 * grow;
      const lift = (this.groundY - b.y) / this.h;
      const x = b.x + Math.sin(t * 0.9 + b.y * 0.02) * swayAmp * lift;
      ctx.globalAlpha = Math.min(1, b.alpha * twinkle * flash);
      ctx.drawImage(sprites[b.sprite], x - size / 2, b.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private updatePetals(t: number, dt: number, bloom: number): void {
    const rand = this.petalRng;
    // Blossoms are sorted by bloomAt: binary-search how many have fully opened.
    let lo = 0, hi = this.blossoms.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.blossoms[mid].bloomAt < t - 0.6) lo = mid + 1; else hi = mid;
    }
    const bloomed = lo;
    if (bloom > 0.15 && bloomed > 0 && dt > 0) {
      const rate = (this.maxPetals / 7) * bloom; // petals per second
      let spawn = rate * dt;
      while (spawn > 0 && this.petals.length < this.maxPetals) {
        if (spawn < 1 && rand() > spawn) break;
        spawn--;
        const src = this.blossoms[(rand() * bloomed) | 0];
        const s = this.scale;
        this.petals.push({
          x: src.x, y: src.y,
          vy: s * (0.12 + rand() * 0.16), vx: s * (rand() - 0.4) * 0.12,
          sway: s * (0.05 + rand() * 0.12), freq: 0.8 + rand() * 1.2, phase: rand() * Math.PI * 2,
          rot: rand() * Math.PI, spin: (rand() - 0.5) * 4,
          size: Math.max(1.6, s * 0.018 * (0.7 + rand() * 0.6)),
          landY: this.groundY + (rand() - 0.2) * this.h * 0.12,
          landedAt: -1,
        });
      }
    }

    for (const p of this.petals) {
      if (p.landedAt >= 0) continue;
      p.y += p.vy * dt;
      p.x += (p.vx + Math.cos(t * p.freq + p.phase) * p.sway) * dt;
      p.rot += p.spin * dt;
      if (p.y >= p.landY) {
        p.y = p.landY;
        p.landedAt = t;
      }
    }
    this.petals = this.petals.filter((p) => p.landedAt < 0 || t - p.landedAt < 3);
  }

  private drawPetals(t: number): void {
    const { ctx, dpr } = this;
    for (const p of this.petals) {
      const fade = p.landedAt < 0 ? 1 : 1 - (t - p.landedAt) / 3;
      ctx.globalAlpha = 0.85 * fade;
      ctx.globalCompositeOperation = 'lighter';
      const g = p.size * 5;
      ctx.drawImage(this.sprites[2], p.x - g / 2, p.y - g / 2, g, g);
      ctx.globalCompositeOperation = 'source-over';
      const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
      ctx.setTransform(cos * dpr, sin * dpr, -sin * dpr, cos * dpr, p.x * dpr, p.y * dpr);
      ctx.fillStyle = '#ffc9dd';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.globalAlpha = 1;
  }
}
