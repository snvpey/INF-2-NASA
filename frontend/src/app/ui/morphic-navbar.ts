import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { Icon } from './icon';

export interface NavbarItem {
  path: string;
  label: string;
}

/** Au-delà de ce scroll, la barre se replie sur le lien actif (option compact) */
const FOLD_AFTER_PX = 80;

// Barre de navigation qui se scinde autour du lien actif (port du Split Nav / Morphic Navbar de
// Kokonut UI) : les liens forment des groupes collés, le lien actif s'en détache en pilule blanche
// et les coins se reforment en ressort quand on change de page. En mode compact, la barre se
// replie sur le lien actif au scroll et se rouvre au survol.
@Component({
  selector: 'app-morphic-navbar',
  imports: [RouterLink, Icon],
  template: `
    <nav class="bar" aria-label="Navigation principale" [class.folded]="folded()">
      @for (item of items(); track item.path; let i = $index) {
        <a
          class="seg"
          [routerLink]="item.path"
          [class.active]="i === active()"
          [class.start]="i === 0 || i === active() || i === active() + 1"
          [class.end]="i === items().length - 1 || i === active() || i === active() - 1"
          [class.split]="i !== 0 && (i === active() || i === active() + 1)"
          [attr.aria-current]="i === active() ? 'page' : null"
          >{{ item.label }}</a
        >
      }
      @if (folded()) {
        <span class="more" aria-hidden="true"><app-icon name="chevron" /></span>
      }
    </nav>
  `,
  styles: `
    :host {
      display: block;
    }
    .bar {
      display: flex;
      align-items: center;
    }
    .seg {
      display: inline-flex;
      align-items: center;
      height: 34px;
      max-width: 200px;
      padding: 0 14px;
      overflow: hidden;
      white-space: nowrap;
      background: rgba(255, 255, 255, 0.06);
      color: var(--muted);
      font-family: var(--mono);
      font-size: 11.5px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border-radius: 3px;
      transition:
        margin 0.5s var(--spring),
        border-radius 0.5s var(--spring),
        background-color 0.3s,
        color 0.3s,
        max-width 0.45s var(--ease-out),
        padding 0.45s var(--ease-out),
        opacity 0.3s;
      &:hover {
        color: var(--text);
        background: rgba(255, 255, 255, 0.11);
      }
      & + & {
        margin-left: 2px;
      }
      &.start {
        border-top-left-radius: 999px;
        border-bottom-left-radius: 999px;
      }
      &.end {
        border-top-right-radius: 999px;
        border-bottom-right-radius: 999px;
      }
      &.split {
        margin-left: 10px;
      }
      &.active {
        background: #fff;
        color: #000;
      }
    }
    .more {
      display: grid;
      place-items: center;
      width: 28px;
      height: 34px;
      margin-left: 4px;
      color: var(--muted);
    }
    .folded .seg:not(.active) {
      max-width: 0;
      padding: 0;
      margin-left: 0;
      opacity: 0;
    }
    .folded .seg.active {
      margin-left: 0;
    }
    .bar.folded:hover,
    .bar.folded:focus-within {
      .seg:not(.active) {
        max-width: 200px;
        padding: 0 14px;
        opacity: 1;
      }
      .seg + .seg {
        margin-left: 2px;
      }
      .seg.split {
        margin-left: 10px;
      }
      .more {
        display: none;
      }
    }
  `,
})
export class MorphicNavbar {
  readonly items = input.required<NavbarItem[]>();
  /** Replier la barre sur le lien actif quand on scrolle */
  readonly compact = input(false);

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  private readonly scrolled = signal(false);

  /** Index du lien actif : le plus long chemin qui préfixe l'URL (/asteroids/123 → Astéroïdes) */
  protected readonly active = computed(() => {
    const url = this.url().split(/[?#]/)[0];
    let best = -1;
    let bestLength = -1;
    this.items().forEach((item, i) => {
      const match =
        item.path === '/' ? url === '/' : url === item.path || url.startsWith(item.path + '/');
      if (match && item.path.length > bestLength) {
        best = i;
        bestLength = item.path.length;
      }
    });
    return best;
  });
  protected readonly folded = computed(
    () => this.compact() && this.scrolled() && this.active() >= 0,
  );

  constructor() {
    const onScroll = () => this.scrolled.set(scrollY > FOLD_AFTER_PX);
    addEventListener('scroll', onScroll, { passive: true });
    inject(DestroyRef).onDestroy(() => removeEventListener('scroll', onScroll));
  }
}
