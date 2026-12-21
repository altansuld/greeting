import { Component, DestroyRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { EffectId } from './data/greetings';
import { dealCard, firstCard, openingCard } from './data/random-card';
import { PoodleGirlComponent } from './scene/poodle-girl.component';
import { BlossomTreeComponent } from './scene/blossom-tree.component';
import { MusicPlayerComponent } from './music/music-player.component';
import { EffectsLayerComponent } from './effects/effects-layer.component';

@Component({
  selector: 'app-root',
  imports: [PoodleGirlComponent, EffectsLayerComponent, BlossomTreeComponent, MusicPlayerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  readonly effects: readonly EffectId[] = ['confetti', 'hearts', 'stars'];

  readonly card = signal(firstCard());
  readonly opened = signal(false);

  private readonly effectsLayer = viewChild.required(EffectsLayerComponent);
  private burstTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // Pick a random quote and style only in the browser so the prerendered HTML stays deterministic.
    afterNextRender(() => this.card.set(openingCard()));
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.burstTimer);
    });
  }

  openCard(): void {
    this.opened.set(true);
    this.burstSoon(450);
  }

  closeCard(): void {
    this.opened.set(false);
  }

  anotherCard(): void {
    this.card.update(dealCard);
    this.burstSoon(250);
  }

  celebrate(count?: number): void {
    this.effectsLayer().burst(count);
  }

  private burstSoon(delayMs: number): void {
    clearTimeout(this.burstTimer);
    this.burstTimer = setTimeout(() => this.celebrate(), delayMs);
  }
}
