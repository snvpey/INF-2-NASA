import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivityService } from '../core/activity';
import { CurrentUserService } from '../core/current-user';
import { NotificationFeed } from '../core/notification-feed';
import { Snackbar } from '../core/snackbar';

// Island de statut (port du Status Island de Kokonut UI), en bas de l'écran.
// Au repos : une petite pilule (état du back, notifications non lues).
// Pendant une requête : elle s'élargit et affiche la tâche en cours.
// Pour un message (ex-snackbar) : elle s'ouvre sur le texte, en rouge si c'est une erreur.
// Au survol : la liste de tout ce qui tourne. La taille suit le contenu avec un ressort.
@Component({
  selector: 'app-status-island',
  template: `
    <div
      class="island"
      [class.err]="message()?.error"
      [class.open]="expanded()"
      [style.width.px]="size().w"
      [style.height.px]="size().h"
      (mouseenter)="hover.set(true)"
      (mouseleave)="hover.set(false)"
      (focusin)="hover.set(true)"
      (focusout)="hover.set(false)"
    >
      <div class="content" #content>
        @if (message(); as msg) {
          <div class="row snack" [class.err]="msg.error" role="status" aria-live="polite">
            <span class="icon" [class.bad]="msg.error" aria-hidden="true">{{
              msg.error ? '!' : '✓'
            }}</span>
            <span class="text">{{ msg.text }}</span>
            <button type="button" class="link" (click)="snackbar.dismiss()">Fermer</button>
          </div>
        } @else if (activity.busy()) {
          <div class="row">
            <span class="spin" aria-hidden="true"></span>
            <span class="text">{{ activity.running().at(-1)?.label }}</span>
            @if (activity.running().length > 1) {
              <span class="more num">+{{ activity.running().length - 1 }}</span>
            }
          </div>
        } @else {
          <div class="row idle">
            <span class="led" [class.off]="!online()" aria-hidden="true"></span>
            <span class="text mono">{{ online() ? 'NeoWs · en ligne' : 'Back injoignable' }}</span>
            @if (feed.unread()) {
              <span class="badge" [attr.aria-label]="feed.unread() + ' non lue(s)'">{{
                feed.unread()
              }}</span>
            }
          </div>
        }

        @if (expanded()) {
          <div class="details">
            @for (a of activity.running(); track a.id) {
              <div class="task">
                <span class="spin small" aria-hidden="true"></span>
                <span class="grow">{{ a.label }}</span>
                <span class="num faint">{{ secondsSince(a.startedAt) }}s</span>
              </div>
            } @empty {
              <div class="task faint">Aucune requête en cours</div>
            }
            <div class="task faint">
              <span class="grow">Utilisateur</span>
              <span>{{ currentUser.current()?.name ?? 'aucun' }}</span>
            </div>
            <div class="task faint">
              <span class="grow">Notifications</span>
              <span>{{ feed.unread() }} non lue(s)</span>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      position: fixed;
      left: 50%;
      bottom: 20px;
      z-index: 45;
      transform: translateX(-50%);
      max-width: calc(100vw - 24px);
    }
    .island {
      overflow: hidden;
      max-width: calc(100vw - 24px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 22px;
      background: rgba(6, 6, 8, 0.92);
      backdrop-filter: blur(14px);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
      transition:
        width 0.5s var(--spring),
        height 0.5s var(--spring),
        background-color 0.3s,
        border-color 0.3s;
      &.err {
        background: rgba(44, 16, 24, 0.95);
        border-color: #5a2a35;
      }
    }
    .content {
      /* max-content : la largeur mesurée est celle du contenu, pas celle (animée) de l'island */
      display: block;
      width: max-content;
      min-width: 150px;
      max-width: min(480px, calc(100vw - 26px));
      padding: 8px 14px;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 26px;
      white-space: nowrap;
      animation: swap 0.35s var(--ease-out) both;
    }
    .text {
      overflow: hidden;
      text-overflow: ellipsis;
      font-weight: 500;
    }
    .mono {
      color: var(--muted);
      font: 11px var(--mono);
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }
    .led {
      width: 7px;
      height: 7px;
      flex: none;
      border-radius: 50%;
      background: var(--positive);
      box-shadow: 0 0 10px var(--positive);
      &.off {
        background: var(--negative);
        box-shadow: 0 0 10px var(--negative);
      }
    }
    .icon {
      display: grid;
      place-items: center;
      width: 18px;
      height: 18px;
      flex: none;
      border-radius: 50%;
      background: var(--positive);
      color: #000;
      font-size: 11px;
      font-weight: 700;
      &.bad {
        background: var(--negative);
        color: #fff;
      }
    }
    .link {
      margin-left: 6px;
      color: var(--muted);
    }
    .snack.err .text {
      color: #ffd7de;
    }
    .badge,
    .more {
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--negative);
      color: #fff;
      font: 11px/18px var(--mono);
      text-align: center;
    }
    .more {
      background: var(--raised);
      color: var(--muted);
    }
    .spin {
      width: 14px;
      height: 14px;
      flex: none;
      border: 1.5px solid var(--control);
      border-top-color: var(--accent);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      &.small {
        width: 11px;
        height: 11px;
      }
    }
    .details {
      display: grid;
      gap: 6px;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      animation: swap 0.35s var(--ease-out) both;
    }
    .task {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      white-space: nowrap;
    }
    .grow {
      flex: 1;
    }
    .faint {
      color: var(--faint);
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @keyframes swap {
      from {
        opacity: 0;
        transform: translateY(4px);
        filter: blur(3px);
      }
    }
  `,
})
export class StatusIsland {
  protected readonly snackbar = inject(Snackbar);
  protected readonly activity = inject(ActivityService);
  protected readonly feed = inject(NotificationFeed);
  protected readonly currentUser = inject(CurrentUserService);

  protected readonly message = this.snackbar.message;
  protected readonly hover = signal(false);
  protected readonly expanded = computed(() => this.hover() && !this.message());
  /** Back joignable : le dernier polling des notifications a réussi (ou pas d'utilisateur) */
  protected readonly online = computed(
    () => this.currentUser.currentId() === null || this.feed.available(),
  );
  protected readonly size = signal({ w: 150, h: 44 });
  private readonly now = signal(Date.now());
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Chrono des tâches affichées au survol
    const clock = setInterval(() => this.now.set(Date.now()), 1000);
    destroyRef.onDestroy(() => clearInterval(clock));

    afterNextRender(() => {
      const el = this.content().nativeElement;
      const measure = () => this.size.set({ w: el.offsetWidth + 2, h: el.offsetHeight + 2 });
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected secondsSince(startedAt: number): number {
    return Math.max(0, Math.floor((this.now() - startedAt) / 1000));
  }
}
