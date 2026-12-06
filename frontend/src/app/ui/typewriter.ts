import { Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { prefersReducedMotion } from './motion';

// Texte tapé lettre par lettre, effacé, puis le mot suivant (port du Type Writer de Kokonut UI).
// Les lecteurs d'écran lisent la liste complète, pas les lettres qui défilent.
@Component({
  selector: 'app-typewriter',
  template: `
    <span class="sr-only">{{ words().join(', ') }}</span>
    <span aria-hidden="true" class="text">{{ shown() }}</span
    ><span aria-hidden="true" class="caret"></span>
  `,
  styles: `
    :host {
      display: inline;
      white-space: nowrap;
    }
    .caret {
      display: inline-block;
      width: 0.08em;
      height: 0.9em;
      margin-left: 0.06em;
      vertical-align: -0.08em;
      background: var(--accent);
      animation: blink 1s steps(1) infinite;
    }
    @keyframes blink {
      50% {
        opacity: 0;
      }
    }
  `,
})
export class Typewriter implements OnInit {
  readonly words = input.required<string[]>();
  readonly typeMs = input(70);
  readonly deleteMs = input(35);
  readonly holdMs = input(1800);

  protected readonly shown = signal('');
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  ngOnInit(): void {
    if (prefersReducedMotion()) {
      this.shown.set(this.words()[0] ?? '');
      return;
    }
    this.tick(0, 0, false);
  }

  private tick(wordIndex: number, length: number, deleting: boolean): void {
    const words = this.words();
    if (!words.length) return;
    const word = words[wordIndex % words.length];
    this.shown.set(word.slice(0, length));

    if (!deleting && length === word.length) {
      this.timer = setTimeout(() => this.tick(wordIndex, length, true), this.holdMs());
    } else if (deleting && length === 0) {
      this.timer = setTimeout(() => this.tick(wordIndex + 1, 0, false), 300);
    } else {
      const next = deleting ? length - 1 : length + 1;
      this.timer = setTimeout(
        () => this.tick(wordIndex, next, deleting),
        deleting ? this.deleteMs() : this.typeMs(),
      );
    }
  }
}
