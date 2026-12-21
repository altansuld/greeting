import { Component, DestroyRef, ElementRef, NgZone, afterNextRender, inject, input, viewChild } from '@angular/core';
import { BlossomTreeRenderer } from './blossom-tree.renderer';

/** Full-screen night scene where a cherry blossom tree grows, blooms and sheds petals. */
@Component({
  selector: 'app-blossom-tree',
  template: '<canvas #canvas aria-hidden="true"></canvas>',
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 0;
      background: #040205;
      pointer-events: none;
    }
    canvas { display: block; width: 100%; height: 100%; }
    // Darkens the scene behind the open card so its text stays readable.
    :host::after {
      content: '';
      position: absolute;
      inset: 0;
      background: rgba(4, 2, 6, 0.45);
      opacity: 0;
      transition: opacity 0.9s ease;
    }
    :host(.dimmed)::after { opacity: 1; }
  `,
  host: { '[class.dimmed]': 'dimmed()' },
})
export class BlossomTreeComponent {
  readonly dimmed = input(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);

    // Canvas work only happens in the browser, outside change detection.
    afterNextRender(() =>
      zone.runOutsideAngular(() => {
        const renderer = new BlossomTreeRenderer(this.canvas().nativeElement);
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let t = 0;
        let last = performance.now();
        let frame = 0;

        const fit = () => {
          renderer.resize(host.clientWidth, host.clientHeight, devicePixelRatio || 1);
          // Without motion, jump straight to the tree in full bloom.
          if (reducedMotion) renderer.render(renderer.fullBloomAt + 1, 0);
        };

        const tick = (now: number) => {
          // Clamp the step so a backgrounded tab doesn't make the petals jump.
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          t += dt;
          renderer.render(t, dt);
          frame = requestAnimationFrame(tick);
        };

        let resizeTimer: ReturnType<typeof setTimeout> | undefined;
        const observer = new ResizeObserver(() => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(fit, 120);
        });

        fit();
        observer.observe(host);
        if (!reducedMotion) frame = requestAnimationFrame(tick);

        destroyRef.onDestroy(() => {
          cancelAnimationFrame(frame);
          clearTimeout(resizeTimer);
          observer.disconnect();
        });
      }),
    );
  }
}
