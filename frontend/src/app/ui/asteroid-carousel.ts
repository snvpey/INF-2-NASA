import { DecimalPipe } from '@angular/common';
import { Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AsteroidSummary } from '../core/models';
import { Icon } from './icon';

// Doivent rester égales aux valeurs du CSS ci-dessous (largeur de carte, écart, pas des points)
const CARD_W = 280;
const GAP = 16;
const DOT_STEP = 14;

// Carrousel d'astéroïdes (port du « Carousel pagination scaling » de Motion) : défilement par
// cartes avec aimantation, la carte au centre est à pleine taille, les autres rétrécissent.
// Sous le carrousel, les points de pagination grossissent près de la carte active et la rangée
// glisse pour garder le point actif au centre.
@Component({
  selector: 'app-asteroid-carousel',
  imports: [RouterLink, DecimalPipe, Icon],
  template: `
    <div class="viewport">
      <div
        class="track"
        #track
        tabindex="0"
        role="region"
        aria-roledescription="carrousel"
        [attr.aria-label]="label()"
        (scroll)="onScroll()"
        (keydown.arrowRight)="$event.preventDefault(); go(active() + 1)"
        (keydown.arrowLeft)="$event.preventDefault(); go(active() - 1)"
      >
        @for (a of asteroids(); track a.id; let i = $index) {
          <article
            class="card"
            [class.current]="i === active()"
            [style.--d]="distance(i)"
            [attr.aria-label]="i + 1 + ' sur ' + asteroids().length + ' : ' + a.name"
          >
            <div class="orbit" aria-hidden="true">
              <span class="ring"></span>
              <span
                class="body"
                [style.width.px]="bodySize(a)"
                [style.height.px]="bodySize(a)"
              ></span>
            </div>
            <span class="idx num">{{ (i + 1).toString().padStart(2, '0') }}</span>
            <h3>{{ a.name }}</h3>
            <dl>
              <div>
                <dt>Diamètre max</dt>
                <dd class="num">{{ a.diameterMaxKm * 1000 | number: '1.0-0' }} m</dd>
              </div>
              <div>
                <dt>Magnitude</dt>
                <dd class="num">{{ a.absoluteMagnitude | number: '1.1-1' }}</dd>
              </div>
            </dl>
            <footer>
              @if (a.hazardous) {
                <span class="pill neg">Dangereux</span>
              } @else {
                <span class="pill">Sans danger</span>
              }
              <a
                class="open"
                [routerLink]="['/asteroids', a.id]"
                [attr.tabindex]="i === active() ? 0 : -1"
              >
                Ouvrir <app-icon name="arrow" />
              </a>
            </footer>
          </article>
        }
      </div>
    </div>

    <div class="controls">
      <button
        class="nav"
        type="button"
        aria-label="Précédent"
        [disabled]="active() === 0"
        (click)="go(active() - 1)"
      >
        <app-icon name="arrow" class="flip" />
      </button>
      <div class="dots-window" aria-hidden="true">
        <div class="dots" [style.transform]="'translateX(' + dotsOffset() + 'px)'">
          @for (a of asteroids(); track a.id; let i = $index) {
            <span
              class="dot"
              [class.on]="i === active()"
              [style.transform]="'scale(' + dotScale(i) + ')'"
              (click)="go(i)"
            ></span>
          }
        </div>
      </div>
      <button
        class="nav"
        type="button"
        aria-label="Suivant"
        [disabled]="active() === asteroids().length - 1"
        (click)="go(active() + 1)"
      >
        <app-icon name="arrow" />
      </button>
      <span class="count num">{{ active() + 1 }} / {{ asteroids().length }}</span>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 14px;
    }
    .viewport {
      position: relative;
      margin: 0 calc(var(--card-pad) * -1);
      mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
    }
    .track {
      display: flex;
      gap: 16px;
      padding: 8px calc(50% - 140px);
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
      &::-webkit-scrollbar {
        display: none;
      }
    }
    .card {
      position: relative;
      flex: 0 0 280px;
      display: grid;
      gap: 10px;
      padding: 18px;
      overflow: hidden;
      scroll-snap-align: center;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: linear-gradient(160deg, var(--raised), var(--surface) 60%);
      transform: scale(calc(1 - min(var(--d), 3) * 0.07));
      opacity: calc(1 - min(var(--d), 3) * 0.22);
      transition:
        transform 0.5s var(--spring),
        opacity 0.4s,
        border-color 0.3s;
      &.current {
        border-color: var(--control);
      }
    }
    .orbit {
      position: absolute;
      top: -30px;
      right: -30px;
      width: 130px;
      height: 130px;
      display: grid;
      place-items: center;
      .ring {
        position: absolute;
        inset: 0;
        border: 1px dashed rgba(255, 255, 255, 0.12);
        border-radius: 50%;
        animation: spin 30s linear infinite;
      }
      .body {
        border-radius: 46% 54% 50% 50%;
        background: radial-gradient(circle at 35% 30%, #c9c3b8, #5d5850 60%, #2a2723);
        box-shadow: inset -4px -4px 8px rgba(0, 0, 0, 0.6);
      }
    }
    .idx {
      color: var(--faint);
    }
    h3 {
      max-width: 75%;
      font-size: 16px;
      font-weight: 600;
      line-height: 20px;
    }
    dl {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      dt {
        color: var(--faint);
        font-size: 11px;
      }
      dd {
        font-size: 15px;
      }
    }
    footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 4px;
    }
    .open {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 500;
      font-size: var(--fs-small);
      &:hover {
        color: var(--accent);
      }
    }
    .controls {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    .nav {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border: 1px solid var(--control);
      border-radius: 50%;
      background: none;
      cursor: pointer;
      &:disabled {
        opacity: 0.35;
        cursor: default;
      }
      &:not(:disabled):hover {
        background: var(--raised);
      }
    }
    .flip {
      transform: rotate(180deg);
    }
    .dots-window {
      width: 98px;
      overflow: hidden;
    }
    .dots {
      display: flex;
      padding-left: 42px;
      transition: transform 0.45s var(--spring);
    }
    .dot {
      flex: 0 0 14px;
      height: 8px;
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: transform 0.45s var(--spring);
      &::before {
        content: '';
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: var(--control);
        transition:
          width 0.3s var(--spring),
          background-color 0.3s;
      }
      &.on::before {
        width: 12px;
        background: #fff;
      }
    }
    .count {
      min-width: 52px;
      color: var(--faint);
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  `,
})
export class AsteroidCarousel {
  readonly asteroids = input.required<AsteroidSummary[]>();
  readonly label = input('Astéroïdes');

  protected readonly active = signal(0);
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly maxDiameter = computed(() =>
    Math.max(0.001, ...this.asteroids().map((a) => a.diameterMaxKm)),
  );
  /** La rangée de points glisse pour garder le point actif au centre de la fenêtre */
  protected readonly dotsOffset = computed(() => -this.active() * DOT_STEP);

  protected distance(i: number): number {
    return Math.abs(i - this.active());
  }

  protected dotScale(i: number): number {
    return Math.max(0.35, 1 - this.distance(i) * 0.22);
  }

  /** Taille du caillou dessiné : proportionnelle (en racine) au diamètre, entre 14 et 56 px */
  protected bodySize(a: AsteroidSummary): number {
    return Math.round(14 + 42 * Math.sqrt(a.diameterMaxKm / this.maxDiameter()));
  }

  protected onScroll(): void {
    const el = this.track().nativeElement;
    const i = Math.round(el.scrollLeft / (CARD_W + GAP));
    this.active.set(Math.min(Math.max(i, 0), this.asteroids().length - 1));
  }

  protected go(i: number): void {
    const target = Math.min(Math.max(i, 0), this.asteroids().length - 1);
    this.active.set(target);
    this.track().nativeElement.scrollTo?.({ left: target * (CARD_W + GAP), behavior: 'smooth' });
  }
}
