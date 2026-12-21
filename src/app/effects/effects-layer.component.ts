import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { EffectId } from '../data/greetings';

interface Particle {
  id: number;
  kind: EffectId;
  glyph: string;
  color: string;
  x: number;
  delay: number;
  duration: number;
  size: number;
  dx: number;
  dy: number;
  spin: number;
}

const GLYPHS: Record<EffectId, string[]> = {
  confetti: [''],
  hearts: ['💖', '💕', '❤️'],
  stars: ['✨', '⭐', '🌟'],
  paws: ['🐾'],
};
const CONFETTI_COLORS = ['#ff6f91', '#ffd166', '#43aa8b', '#4d96ff', '#b28dff', '#ff8c61'];
const AMBIENT_PER_EFFECT = 7;

@Component({
  selector: 'app-effects-layer',
  templateUrl: './effects-layer.component.html',
  styleUrl: './effects-layer.component.scss',
})
export class EffectsLayerComponent {
  readonly effects = input<readonly EffectId[]>([]);

  /** Deterministic so server-rendered and hydrated markup match. */
  readonly ambient = computed<Particle[]>(() =>
    this.effects().flatMap((kind, e) =>
      Array.from({ length: AMBIENT_PER_EFFECT }, (_, i) => {
        const n = e * AMBIENT_PER_EFFECT + i;
        return {
          id: n,
          kind,
          glyph: GLYPHS[kind][i % GLYPHS[kind].length],
          color: CONFETTI_COLORS[n % CONFETTI_COLORS.length],
          x: (n * 37 + e * 11) % 96 + 2,
          delay: -((n * 1.7) % 9),
          duration: 7 + (n % 4) * 1.5,
          size: 14 + (n % 3) * 5,
          dx: 0,
          dy: 0,
          spin: (n % 2 ? 1 : -1) * 360,
        };
      }),
    ),
  );

  readonly burstParticles = signal<Particle[]>([]);
  private nextId = 0;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
  }

  burst(count = 46): void {
    const kinds: EffectId[] = this.effects().length ? [...this.effects()] : ['confetti'];
    const fresh = Array.from({ length: count }, (_, i): Particle => {
      const kind = kinds[i % kinds.length];
      const angle = Math.random() * Math.PI * 2;
      const power = 120 + Math.random() * 220;
      return {
        id: this.nextId++,
        kind,
        glyph: GLYPHS[kind][Math.floor(Math.random() * GLYPHS[kind].length)],
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        x: 50,
        delay: Math.random() * 0.15,
        duration: 1.4 + Math.random() * 0.9,
        size: 14 + Math.random() * 14,
        dx: Math.cos(angle) * power,
        dy: Math.sin(angle) * power * 0.7 - 80,
        spin: (Math.random() - 0.5) * 900,
      };
    });
    this.burstParticles.update((list) => [...list, ...fresh]);

    const ids = new Set(fresh.map((p) => p.id));
    const timer = setTimeout(() => {
      this.burstParticles.update((list) => list.filter((p) => !ids.has(p.id)));
      this.timers.delete(timer);
    }, 2600);
    this.timers.add(timer);
  }
}
