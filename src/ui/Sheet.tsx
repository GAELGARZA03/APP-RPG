import { X } from 'lucide-react'
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { animateOut } from './animateOut'
import { useCloser } from './backStack'

/** Hojas y detalles abiertos a la vez: mientras haya alguno, la página de atrás no se desplaza. */
let openSheets = 0

/** Mientras el componente esté abierto, lo de atrás no se mueve al deslizar. */
export function useScrollLock() {
  useEffect(() => {
    openSheets += 1
    document.documentElement.style.overflow = 'hidden'
    return () => {
      openSheets -= 1
      if (openSheets === 0) document.documentElement.style.overflow = ''
    }
  }, [])
}

/**
 * Hoja inferior modal. Se cierra con el botón ✕, tocando fuera, deslizando la barrita hacia abajo, con Escape
 * o con el botón atrás (lo maneja App). Con `focusSheet`, el foco queda en la hoja en lugar del primer campo,
 * y no se abre el teclado.
 */
export function Sheet(props: { labelledBy: string; focusSheet?: boolean; onClose: () => void; children: ReactNode }) {
  const { labelledBy, focusSheet = false, onClose, children } = props
  const dialogRef = useRef<HTMLDialogElement>(null)
  const drag = useRef<{ startY: number; lastY: number; lastTime: number; velocity: number } | null>(null)
  const closing = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    if (focusSheet) dialog.focus()
  }, [focusSheet])

  useScrollLock()

  /** Baja la hoja antes de quitarla. */
  function requestClose() {
    if (closing.current) return
    closing.current = true
    animateOut(
      dialogRef.current,
      { transform: 'translateY(100%)' },
      200,
      () => {
        closing.current = false
        onClose()
      },
      true,
    )
  }
  useCloser('sheet', requestClose)

  // Mientras el dedo está abajo, la hoja se mueve directo en el DOM: sin volver a dibujar en cada movimiento.
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    drag.current = { startY: event.clientY, lastY: event.clientY, lastTime: event.timeStamp, velocity: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    const dialog = dialogRef.current
    if (!state || !dialog) return
    state.velocity = (event.clientY - state.lastY) / Math.max(event.timeStamp - state.lastTime, 8)
    state.lastY = event.clientY
    state.lastTime = event.timeStamp
    dialog.style.transition = 'none'
    dialog.style.transform = `translateY(${Math.max(0, event.clientY - state.startY)}px)`
  }
  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    const dialog = dialogRef.current
    if (!state || !dialog) return
    drag.current = null
    const cancelled = event.type === 'pointercancel'
    // Si el dedo se detuvo antes de soltar, no hubo deslizón.
    const velocity = cancelled || event.timeStamp - state.lastTime > 50 ? 0 : state.velocity
    const offset = state.lastY - state.startY
    // Se cierra si bajó bastante o con un deslizón rápido; regresarla rápido hacia arriba cancela.
    if (!cancelled && velocity > -0.2 && (offset > 90 || (velocity > 0.5 && offset > 10))) requestClose()
    else {
      dialog.style.transition = ''
      dialog.style.transform = ''
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onCancel={(event) => {
        if (event.target !== dialogRef.current) return
        event.preventDefault()
        requestClose()
      }}
      // Un toque en el fondo (fuera de la hoja) llega al propio <dialog>: cierra.
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose()
      }}
      tabIndex={-1}
      className="sheet mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md overflow-hidden rounded-t-[2rem] border border-b-0 border-white/[0.08] bg-panel p-0 text-ink outline-none transition-transform"
    >
      <div className="relative max-h-[92dvh] overflow-x-hidden overflow-y-auto overscroll-contain px-5 pt-1 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div
          aria-hidden
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="-mx-5 mb-2 flex h-7 cursor-grab touch-none items-center justify-center"
        >
          <div className="h-1 w-10 rounded-full bg-white/25" />
        </div>
        <button
          type="button"
          onClick={requestClose}
          aria-label="Cerrar"
          className="absolute top-2 right-3 z-10 grid size-10 place-items-center rounded-full text-muted active:bg-raised"
        >
          <X aria-hidden className="size-5" />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function SheetTitle({ id, icon, children }: { id: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2 pr-10 font-display text-lg font-semibold">
      {icon}
      {children}
    </h2>
  )
}
