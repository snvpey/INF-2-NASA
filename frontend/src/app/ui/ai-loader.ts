import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { Icon } from './icon';

// Chargement d'un appel API sous forme d'étapes (port de l'AI State Loading de Kokonut UI) :
// une étape en cours avec son journal, les précédentes cochées, un chrono.
// On ne connaît pas l'avancement réel d'une requête HTTP : les étapes avancent au rythme de
// stepMs et la dernière reste « en cours » jusqu'à ce que la page retire le composant.
@Component({
  selector: 'app-ai-loader',
  imports: [Icon],
  template: `
    <div class="head">
      <span class="pulse" aria-hidden="true"></span>
      <span class="current shimmer">{{ steps()[active()] }}</span>
      <span class="time num">{{ elapsed() }}s</span>
    </div>
    <ol>
      @for (step of steps(); track $index) {
        <li [class.done]="$index < active()" [class.running]="$index === active()">
          <span class="mark" aria-hidden="true">
            @if ($index < active()) {
              <app-icon name="check" />
            } @else if ($index === active()) {
              <span class="spin"></span>
            } @else {
              <span class="dot"></span>
            }
          </span>
          <span class="label">{{ step }}</span>
          @if ($index === active() && log()) {
            <span class="log num">{{ log() }}</span>
          }
        </li>
      }
    </ol>
  `,
  host: { role: 'status', 'aria-live': 'polite' },
  styles: `
    :host {
      display: grid;
      gap: 14px;
      max-width: 440px;
      margin: 8px auto;
      padding: 18px 20px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: linear-gradient(180deg, var(--raised), var(--surface));
    }
    .head {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 500;
    }
    .pulse {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 0 0 0 var(--accent);
      animation: pulse 1.6s infinite;
    }
    .time {
      margin-left: auto;
      color: var(--faint);
    }
    .shimmer {
      background: linear-gradient(90deg, var(--muted) 0%, #fff 50%, var(--muted) 100%);
      background-size: 200% 100%;
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      animation: shimmer 1.8s linear infinite;
    }
    ol {
      display: grid;
      gap: 8px;
    }
    li {
      display: grid;
      grid-template-columns: 18px 1fr;
      align-items: center;
      column-gap: 10px;
      color: var(--faint);
      transition: color 0.3s;
      animation: rise 0.4s var(--ease-out) both;
    }
    li.running,
    li.done {
      color: var(--text);
    }
    li.done .label {
      color: var(--muted);
    }
    .mark {
      display: grid;
      place-items: center;
      width: 18px;
      height: 18px;
      color: var(--positive);
    }
    .dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--control);
    }
    .spin {
      width: 13px;
      height: 13px;
      border: 1.5px solid var(--control);
      border-top-color: var(--accent);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    .log {
      grid-column: 2;
      color: var(--faint);
      font-size: 11px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @keyframes shimmer {
      to {
        background-position: -200% 0;
      }
    }
    @keyframes pulse {
      70% {
        box-shadow: 0 0 0 8px transparent;
      }
      100% {
        box-shadow: 0 0 0 0 transparent;
      }
    }
  `,
})
export class AiLoader implements OnInit {
  readonly steps = input<string[]>(['Connexion au serveur', 'Lecture des données']);
  /** Lignes de journal qui défilent sous l'étape en cours */
  readonly logs = input<string[]>([]);
  readonly stepMs = input(900);

  protected readonly active = signal(0);
  protected readonly elapsed = signal(0);
  private readonly logIndex = signal(0);
  protected readonly log = computed(() => {
    const logs = this.logs();
    return logs.length ? logs[this.logIndex() % logs.length] : '';
  });

  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    const started = Date.now();
    const clock = setInterval(() => {
      this.elapsed.set(Math.floor((Date.now() - started) / 1000));
      this.logIndex.update((i) => i + 1);
    }, 1000);
    const stepper = setInterval(() => {
      this.active.update((i) => Math.min(i + 1, this.steps().length - 1));
    }, this.stepMs());
    this.destroyRef.onDestroy(() => {
      clearInterval(clock);
      clearInterval(stepper);
    });
  }
}
