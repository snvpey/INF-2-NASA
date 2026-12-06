import { Component, input } from '@angular/core';

export type IconName =
  | 'orbit'
  | 'image'
  | 'eye'
  | 'heart'
  | 'bell'
  | 'users'
  | 'list'
  | 'home'
  | 'logout'
  | 'chevron'
  | 'arrow'
  | 'check'
  | 'sync';

// Icônes au trait, en currentColor (même dessin que l'ancienne barre latérale).
@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      @switch (name()) {
        @case ('orbit') {
          <circle cx="12" cy="12" r="3" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-24 12 12)" />
        }
        @case ('image') {
          <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
          <path d="M3.5 16l5-5 4 4 3-3 5 5" />
          <circle cx="15.5" cy="9" r="1.3" />
        }
        @case ('eye') {
          <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
          <circle cx="12" cy="12" r="2.8" />
        }
        @case ('heart') {
          <path
            d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.4 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z"
          />
        }
        @case ('bell') {
          <path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 1.5h-15z" />
          <path d="M10 20.5a2 2 0 004 0" />
        }
        @case ('users') {
          <circle cx="9" cy="8.5" r="3.2" />
          <path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5" />
          <path d="M15.5 5.6a3 3 0 010 5.8M17.5 14.8c1.8.6 3 2.2 3.5 4.7" />
        }
        @case ('list') {
          <path d="M5 4.5h14v15H5z" />
          <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" />
        }
        @case ('home') {
          <path d="M4 11l8-6.5 8 6.5M6 9.5V19h12V9.5" />
        }
        @case ('logout') {
          <path d="M14 5h5v14h-5M10 8l-4 4 4 4M6 12h10" />
        }
        @case ('chevron') {
          <path d="M8 10l4 4 4-4" />
        }
        @case ('arrow') {
          <path d="M5 12h14M13 6l6 6-6 6" />
        }
        @case ('check') {
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        }
        @case ('sync') {
          <path d="M19 8a7.5 7.5 0 00-13.5 1M5 16a7.5 7.5 0 0013.5-1" />
          <path d="M19 4v4h-4M5 20v-4h4" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 16px;
      height: 16px;
      flex: none;
    }
    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
}
