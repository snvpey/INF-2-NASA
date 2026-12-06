// Petites aides partagées par les animations.

/** Courbe « ressort » (overshoot léger), équivalent CSS d'un spring Motion */
export const SPRING = 'cubic-bezier(0.34, 1.4, 0.64, 1)';
/** Sortie douce, pour les fondus et les glissements */
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Vrai sur un écran avec souris (pas de curseur perso ni de survol sur tactile) */
export function hasFinePointer(): boolean {
  return (
    typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches
  );
}

/** Element.animate n'existe pas dans jsdom (tests) : on ignore l'animation dans ce cas */
export function animate(
  el: Element,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  if (typeof el.animate !== 'function' || prefersReducedMotion()) return null;
  return el.animate(keyframes, options);
}
