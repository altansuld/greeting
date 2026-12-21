import { Component, DestroyRef, inject, signal } from '@angular/core';

@Component({
  selector: 'app-poodle-girl',
  templateUrl: './poodle-girl.component.html',
  styleUrl: './poodle-girl.component.scss',
})
export class PoodleGirlComponent {
  readonly jumping = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  petPoodle(): void {
    clearTimeout(this.timer);
    this.jumping.set(false);
    // Restart the jump animation on rapid clicks by toggling on the next frame.
    requestAnimationFrame(() => {
      this.jumping.set(true);
      this.timer = setTimeout(() => this.jumping.set(false), 1100);
    });
  }
}
