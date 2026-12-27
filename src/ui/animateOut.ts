/** Curva de salida: arranca rápido y frena suave. */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** Falso en las pruebas (sin Web Animations) y con «reducir movimiento». */
export function canAnimate(): boolean {
  return (
    typeof Element !== 'undefined' &&
    'animate' in Element.prototype &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Anima la salida de un panel y después llama a `done`, que lo quita. Sin Web Animations (pruebas) o con
 * «reducir movimiento», lo quita de inmediato. Si el panel sigue ahí después, se deshace la animación
 * para que no quede invisible.
 */
export function animateOut(
  element: HTMLElement | null,
  to: Keyframe,
  duration: number,
  done: () => void,
  backdrop = false,
) {
  if (!element?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return done()
  const options = { duration, easing: EASE_OUT, fill: 'forwards' } as const
  const animations = [element.animate([to], options)]
  if (backdrop) animations.push(element.animate([{ opacity: 0 }], { ...options, pseudoElement: '::backdrop' }))
  animations[0].onfinish = () => {
    // Si ya lo quitaron por otro lado, no se cierra dos veces.
    if (!element.isConnected) return
    done()
    setTimeout(() => animations.forEach((animation) => animation.cancel()), 50)
  }
}
