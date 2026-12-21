import { Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';

/** Served from src/app/music (see the "assets" entry in angular.json). */
const TRACKS = ['music/sound1.mp3', 'music/sound2.mp3'];

/**
 * Events that count as a user gesture, which browsers require before audio may play.
 * On touch screens `pointerdown` does NOT count (only `pointerup`/`touchend`/`click` do), so listen to all of them.
 */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

/**
 * Background music, on by default: starts with a random track, then alternates between the two forever.
 * It tries to start right away; if the browser blocks autoplay, it starts on the very first tap or key press.
 */
@Component({
  selector: 'app-music-player',
  template: `
    <button type="button" class="music" [class.waiting]="waiting()" (click)="toggle()"
            [attr.aria-label]="soundOn() ? 'Mute music' : 'Play music'" [attr.aria-pressed]="soundOn()">
      {{ soundOn() ? '🔊' : '🔇' }}
    </button>
  `,
  styles: `
    .music {
      position: fixed;
      top: 0.8rem;
      right: 0.8rem;
      z-index: 6;
      width: 2.6rem;
      height: 2.6rem;
      border-radius: 50%;
      border: 1px solid rgba(255, 183, 208, 0.55);
      background: rgba(30, 14, 34, 0.55);
      backdrop-filter: blur(4px);
      font-size: 1.15rem;
      line-height: 1;
      cursor: pointer;
      transition: transform 0.15s;
      &:hover { transform: scale(1.08); }
      &:focus-visible { outline: 3px solid #ffb7d0; outline-offset: 2px; }
      // Sound is on but the browser is still waiting for the first tap.
      &.waiting { animation: ping 1.6s ease-out infinite; }
    }
    @keyframes ping {
      0% { box-shadow: 0 0 0 0 rgba(255, 140, 185, 0.6); }
      100% { box-shadow: 0 0 0 14px rgba(255, 140, 185, 0); }
    }
  `,
})
export class MusicPlayerComponent {
  /** The visitor's choice: music is on unless they mute it. */
  readonly soundOn = signal(true);
  /** Sound is on, but the browser hasn't allowed playback yet. */
  readonly waiting = signal(false);

  private audio: HTMLAudioElement | undefined;
  private track = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const audio = (this.audio = new Audio());
      audio.preload = 'auto';
      audio.volume = 0.6;
      this.track = Math.floor(Math.random() * TRACKS.length);
      audio.src = TRACKS[this.track];

      // When one song finishes, play the other one; this repeats forever.
      const onEnded = () => {
        this.track = (this.track + 1) % TRACKS.length;
        audio.src = TRACKS[this.track];
        this.play();
      };
      audio.addEventListener('ended', onEnded);

      // Keep trying on every gesture until playback really starts, then stop listening.
      const unlock = () => {
        if (this.soundOn() && audio.paused) this.play().then((ok) => ok && removeUnlock());
      };
      const removeUnlock = () => GESTURES.forEach((type) => document.removeEventListener(type, unlock, true));
      GESTURES.forEach((type) => document.addEventListener(type, unlock, true));

      this.play().then((ok) => ok && removeUnlock());

      destroyRef.onDestroy(() => {
        removeUnlock();
        audio.removeEventListener('ended', onEnded);
        audio.pause();
        audio.removeAttribute('src');
      });
    });
  }

  toggle(): void {
    const audio = this.audio;
    if (!audio) return;
    // While waiting for the first gesture, this click is that gesture: just let it start the music.
    if (this.waiting()) {
      this.play();
      return;
    }
    this.soundOn.update((on) => !on);
    if (this.soundOn()) this.play();
    else audio.pause();
  }

  /** Resolves to whether playback actually started (the browser may refuse without a gesture). */
  private play(): Promise<boolean> {
    const audio = this.audio;
    if (!audio) return Promise.resolve(false);
    return audio.play().then(
      () => {
        this.waiting.set(false);
        return true;
      },
      () => {
        this.waiting.set(this.soundOn());
        return false;
      },
    );
  }
}
