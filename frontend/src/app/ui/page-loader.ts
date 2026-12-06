import { Component, DestroyRef, inject, signal } from '@angular/core';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';

/** En dessous de ce délai, la navigation est instantanée : pas de loader qui clignote */
const SHOW_AFTER_MS = 120;
/** Au premier chargement, le loader reste au moins ce temps (écran d'intro) */
const INTRO_MS = 900;

// Chargement des pages (port du Loader de Kokonut UI) : anneaux concentriques qui tournent
// en sens inverse, avec le nom de la page en cours de chargement.
@Component({
  selector: 'app-page-loader',
  template: `
    @if (visible()) {
      <div class="veil" [class.leaving]="leaving()" role="status" aria-live="polite">
        <div class="rings" aria-hidden="true">
          <span class="ring r1"></span>
          <span class="ring r2"></span>
          <span class="ring r3"></span>
          <span class="core"></span>
        </div>
        <p class="title">{{ label() }}</p>
        <p class="sub">SpaceWatch · données NASA</p>
      </div>
    }
  `,
  styles: `
    .veil {
      position: fixed;
      inset: 0;
      z-index: 60;
      display: grid;
      place-content: center;
      justify-items: center;
      gap: 6px;
      background: rgba(5, 5, 7, 0.82);
      backdrop-filter: blur(10px);
      animation: fade-in 0.25s ease both;
    }
    .veil.leaving {
      animation: fade-out 0.35s ease both;
    }
    .rings {
      position: relative;
      width: 88px;
      height: 88px;
      margin-bottom: 18px;
    }
    .ring {
      position: absolute;
      border-radius: 50%;
      border: 1.5px solid transparent;
    }
    .r1 {
      inset: 0;
      border-top-color: var(--accent);
      border-right-color: var(--accent);
      animation: spin 1.4s linear infinite;
    }
    .r2 {
      inset: 12px;
      border-bottom-color: #fff;
      border-left-color: rgba(255, 255, 255, 0.4);
      animation: spin 1.1s linear infinite reverse;
    }
    .r3 {
      inset: 24px;
      border-top-color: rgba(255, 255, 255, 0.6);
      animation: spin 0.8s linear infinite;
    }
    .core {
      position: absolute;
      inset: 38px;
      border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 0 24px var(--accent);
      animation: breathe 1.4s ease-in-out infinite;
    }
    .title {
      font-family: var(--mono);
      font-size: 13px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }
    .sub {
      color: var(--faint);
      font-size: var(--fs-small);
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @keyframes breathe {
      50% {
        transform: scale(0.6);
        opacity: 0.6;
      }
    }
    @keyframes fade-in {
      from {
        opacity: 0;
      }
    }
    @keyframes fade-out {
      to {
        opacity: 0;
      }
    }
  `,
})
export class PageLoader {
  protected readonly visible = signal(true);
  protected readonly leaving = signal(false);
  protected readonly label = signal('Initialisation');

  private showTimer?: ReturnType<typeof setTimeout>;
  private hideTimer?: ReturnType<typeof setTimeout>;
  private introDone = false;
  private readonly bootAt = Date.now();

  constructor() {
    const router = inject(Router);
    const sub = router.events.subscribe((e) => {
      if (e instanceof NavigationStart) {
        clearTimeout(this.showTimer);
        if (!this.introDone) return;
        this.showTimer = setTimeout(() => {
          this.label.set('Chargement · ' + pageName(e.url));
          this.show();
        }, SHOW_AFTER_MS);
      } else if (
        e instanceof NavigationEnd ||
        e instanceof NavigationCancel ||
        e instanceof NavigationError
      ) {
        clearTimeout(this.showTimer);
        const wait = this.introDone ? 0 : Math.max(0, INTRO_MS - (Date.now() - this.bootAt));
        this.introDone = true;
        setTimeout(() => this.hide(), wait);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      sub.unsubscribe();
      clearTimeout(this.showTimer);
      clearTimeout(this.hideTimer);
    });
  }

  private show(): void {
    clearTimeout(this.hideTimer);
    this.leaving.set(false);
    this.visible.set(true);
  }

  private hide(): void {
    if (!this.visible()) return;
    this.leaving.set(true);
    this.hideTimer = setTimeout(() => this.visible.set(false), 350);
  }
}

function pageName(url: string): string {
  const names: Record<string, string> = {
    '': 'Accueil',
    asteroids: 'Astéroïdes',
    apod: 'Photo du jour',
    watchlist: 'Watchlist',
    favorites: 'Favoris',
    notifications: 'Notifications',
    users: 'Utilisateurs',
    audit: "Journal d'audit",
    login: 'Connexion',
  };
  const first = url.split(/[/?#]/).filter(Boolean)[0] ?? '';
  return names[first] ?? 'Page';
}
