import { Directive, ElementRef, HostListener, inject, input } from '@angular/core';
import { animate, EASE_OUT, prefersReducedMotion } from './motion';

// Bouton à particules (port du Particle Button de Kokonut UI) : au clic, une gerbe de
// points part du curseur et le bouton fait un petit rebond. S'ajoute sur n'importe quel bouton :
// <button class="btn primary" appParticles>…</button>
@Directive({ selector: '[appParticles]' })
export class Particles {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Nombre de particules par clic */
  readonly appParticles = input<number | ''>('');

  @HostListener('click', ['$event'])
  protected burst(event: MouseEvent): void {
    const el = this.host.nativeElement;
    if (prefersReducedMotion() || typeof el.animate !== 'function') return;

    animate(
      el,
      [{ transform: 'scale(1)' }, { transform: 'scale(0.94)' }, { transform: 'scale(1)' }],
      {
        duration: 320,
        easing: EASE_OUT,
      },
    );

    const rect = el.getBoundingClientRect();
    // Clic clavier (Entrée) : clientX vaut 0, on part du centre du bouton
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;
    const count = Number(this.appParticles()) || 14;

    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      const size = 3 + Math.random() * 4;
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const distance = 30 + Math.random() * 50;
      dot.className = 'particle';
      dot.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;`;
      document.body.appendChild(dot);
      const anim = dot.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          {
            transform: `translate(calc(-50% + ${Math.cos(angle) * distance}px), calc(-50% + ${
              Math.sin(angle) * distance
            }px)) scale(0)`,
            opacity: 0,
          },
        ],
        { duration: 600 + Math.random() * 300, easing: EASE_OUT },
      );
      anim.onfinish = anim.oncancel = () => dot.remove();
    }
  }
}
