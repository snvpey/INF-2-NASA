import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { hasFinePointer, prefersReducedMotion } from './motion';

const INTERACTIVE = 'a, button, [role="button"], label, select, summary, .bento-card';
const TEXT = 'input:not([type="checkbox"]):not([type="date"]), textarea';

// Curseur personnalisé (port du Cursor de Motion) : un point qui suit la souris exactement et
// un anneau qui le rattrape avec un ressort. Sur un lien ou un bouton, l'anneau grossit ;
// dans un champ texte il devient une barre. Désactivé sur tactile et en mouvement réduit.
@Component({
  selector: 'app-cursor',
  template: `<div class="ring" #ring></div>
    <div class="dot" #dot></div>`,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 100;
      pointer-events: none;
    }
    .dot,
    .ring {
      position: fixed;
      top: 0;
      left: 0;
      opacity: 0;
      border-radius: 999px;
      will-change: transform;
    }
    .dot {
      width: 6px;
      height: 6px;
      margin: -3px 0 0 -3px;
      background: #fff;
    }
    .ring {
      width: 34px;
      height: 34px;
      margin: -17px 0 0 -17px;
      border: 1px solid rgba(255, 255, 255, 0.55);
      transition:
        width 0.3s var(--spring),
        height 0.3s var(--spring),
        margin 0.3s var(--spring),
        background-color 0.2s,
        border-color 0.2s,
        border-radius 0.2s;
    }
    :host(.on) .dot,
    :host(.on) .ring {
      opacity: 1;
    }
    :host(.hover) .ring {
      width: 56px;
      height: 56px;
      margin: -28px 0 0 -28px;
      background: rgba(74, 138, 214, 0.14);
      border-color: var(--accent);
    }
    :host(.hover) .dot {
      background: var(--accent);
    }
    :host(.text) .ring {
      width: 3px;
      height: 26px;
      margin: -13px 0 0 -1.5px;
      border-radius: 2px;
      background: var(--accent);
      border-color: transparent;
    }
    :host(.text) .dot {
      opacity: 0;
    }
    :host(.down) .ring {
      width: 24px;
      height: 24px;
      margin: -12px 0 0 -12px;
    }
  `,
})
export class Cursor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly ring = viewChild.required<ElementRef<HTMLElement>>('ring');
  private readonly dot = viewChild.required<ElementRef<HTMLElement>>('dot');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (!hasFinePointer() || prefersReducedMotion()) return;
      const host = this.host.nativeElement;
      const ring = this.ring().nativeElement;
      const dot = this.dot().nativeElement;
      document.documentElement.classList.add('custom-cursor');

      const target = { x: -100, y: -100 };
      const pos = { x: -100, y: -100 };
      let frame = 0;

      const loop = () => {
        // Ressort simplifié : l'anneau parcourt 20 % de la distance restante à chaque image
        pos.x += (target.x - pos.x) * 0.2;
        pos.y += (target.y - pos.y) * 0.2;
        ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
        frame = requestAnimationFrame(loop);
      };

      const onMove = (e: PointerEvent) => {
        target.x = e.clientX;
        target.y = e.clientY;
        dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        host.classList.add('on');
        const el = e.target as Element | null;
        const isText = !!el?.closest(TEXT);
        host.classList.toggle('text', isText);
        host.classList.toggle('hover', !isText && !!el?.closest(INTERACTIVE));
      };
      const onDown = () => host.classList.add('down');
      const onUp = () => host.classList.remove('down');
      const onLeave = () => host.classList.remove('on');

      addEventListener('pointermove', onMove, { passive: true });
      addEventListener('pointerdown', onDown);
      addEventListener('pointerup', onUp);
      document.addEventListener('pointerleave', onLeave);
      frame = requestAnimationFrame(loop);

      destroyRef.onDestroy(() => {
        cancelAnimationFrame(frame);
        removeEventListener('pointermove', onMove);
        removeEventListener('pointerdown', onDown);
        removeEventListener('pointerup', onUp);
        document.removeEventListener('pointerleave', onLeave);
        document.documentElement.classList.remove('custom-cursor');
      });
    });
  }
}
