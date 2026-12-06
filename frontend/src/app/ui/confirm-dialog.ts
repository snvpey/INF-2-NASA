import {
  afterNextRender,
  ApplicationRef,
  Component,
  createComponent,
  ElementRef,
  EnvironmentInjector,
  inject,
  Injectable,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Particles } from './particles';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Bouton de confirmation en rouge (suppression) */
  danger?: boolean;
}

// Dialogue de confirmation (port du Base Dialog de Motion) : le fond se floute, la boîte
// arrive à l'échelle avec un léger ressort et repart dans l'autre sens à la fermeture.
@Component({
  selector: 'app-confirm-dialog',
  imports: [Particles],
  template: `
    <div class="backdrop" [class.closing]="closing()" (click)="close(false)"></div>
    <div
      class="dialog"
      [class.closing]="closing()"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      (keydown.escape)="close(false)"
    >
      <h2 id="confirm-title">{{ options().title }}</h2>
      @if (options().message) {
        <p id="confirm-message">{{ options().message }}</p>
      }
      <div class="actions">
        <button class="btn" type="button" data-cancel (click)="close(false)">
          {{ options().cancelLabel ?? 'Annuler' }}
        </button>
        <button
          #confirmBtn
          class="btn"
          [class.primary]="!options().danger"
          [class.danger-solid]="options().danger"
          type="button"
          data-confirm
          appParticles
          (click)="close(true)"
        >
          {{ options().confirmLabel ?? 'Confirmer' }}
        </button>
      </div>
    </div>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 50;
      display: grid;
      place-items: center;
      padding: 16px;
    }
    .backdrop {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.55);
      backdrop-filter: blur(6px);
      animation: fade 0.25s ease both;
    }
    .dialog {
      position: relative;
      display: grid;
      gap: 10px;
      width: min(420px, 100%);
      padding: 22px;
      border: 1px solid var(--control);
      border-radius: 12px;
      background: var(--surface);
      box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
      animation: pop 0.42s var(--spring) both;
    }
    h2 {
      font-size: 17px;
      font-weight: 600;
    }
    p {
      color: var(--muted);
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 10px;
    }
    .closing.backdrop {
      animation: fade 0.2s ease reverse both;
    }
    .closing.dialog {
      animation: pop-out 0.2s ease-in both;
    }
    @keyframes fade {
      from {
        opacity: 0;
      }
    }
    @keyframes pop {
      from {
        opacity: 0;
        transform: translateY(10px) scale(0.9);
        filter: blur(4px);
      }
    }
    @keyframes pop-out {
      to {
        opacity: 0;
        transform: translateY(6px) scale(0.95);
        filter: blur(2px);
      }
    }
  `,
})
export class ConfirmDialogView {
  readonly options = input.required<ConfirmOptions>();
  readonly closed = output<boolean>();
  protected readonly closing = signal(false);
  private readonly confirmBtn = viewChild<ElementRef<HTMLButtonElement>>('confirmBtn');

  constructor() {
    afterNextRender(() => this.confirmBtn()?.nativeElement.focus());
  }

  protected close(result: boolean): void {
    if (this.closing()) return;
    this.closing.set(true);
    // On laisse jouer l'animation de sortie (et les particules du bouton) avant de détruire
    setTimeout(() => this.closed.emit(result), result ? 260 : 200);
  }
}

// Ouvre le dialogue depuis n'importe quel composant : `if (await confirm.ask({...})) …`.
// Le composant est créé à la volée et attaché à <body>, comme une modale classique.
@Injectable({ providedIn: 'root' })
export class ConfirmDialog {
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);

  ask(options: ConfirmOptions): Promise<boolean> {
    const previousFocus = document.activeElement as HTMLElement | null;
    const ref = createComponent(ConfirmDialogView, { environmentInjector: this.injector });
    ref.setInput('options', options);
    this.appRef.attachView(ref.hostView);
    document.body.appendChild(ref.location.nativeElement);
    // Premier rendu tout de suite : les boutons existent dès le retour de ask()
    ref.changeDetectorRef.detectChanges();

    return new Promise((resolve) => {
      const sub = ref.instance.closed.subscribe((result) => {
        sub.unsubscribe();
        this.appRef.detachView(ref.hostView);
        ref.destroy();
        previousFocus?.focus?.();
        resolve(result);
      });
    });
  }
}
