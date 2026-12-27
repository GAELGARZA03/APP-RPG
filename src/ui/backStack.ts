import { useEffect, useRef } from 'react'

/**
 * Pila de acciones para el botón atrás de Android. La pantalla u hoja abierta más reciente
 * responde primero; App recurre a su propia lógica solo si la pila está vacía.
 */
const stack: Array<{ current: () => void }> = []

/** Ejecuta la acción más reciente. Devuelve `false` si no había ninguna. */
export function runBack(): boolean {
  const top = stack[stack.length - 1]
  if (!top) return false
  top.current()
  return true
}

/** Mientras `active` sea verdadero, el botón atrás ejecuta `handler` en lugar de salir. */
export function useBack(active: boolean, handler: () => void) {
  const ref = useRef(handler)
  ref.current = handler

  useEffect(() => {
    if (!active) return
    stack.push(ref)
    return () => {
      const index = stack.indexOf(ref)
      if (index !== -1) stack.splice(index, 1)
    }
  }, [active])
}

/** Paneles que saben cerrarse con animación, por tipo; el botón atrás cierra el más reciente. */
type Panel = 'sheet' | 'detail' | 'screen'
const closers: Record<Panel, Array<{ current: () => void }>> = { sheet: [], detail: [], screen: [] }

export function runCloser(panel: Panel): boolean {
  const list = closers[panel]
  const top = list[list.length - 1]
  if (!top) return false
  top.current()
  return true
}

export function useCloser(panel: Panel, close: () => void) {
  const ref = useRef(close)
  ref.current = close

  useEffect(() => {
    const list = closers[panel]
    list.push(ref)
    return () => {
      const index = list.indexOf(ref)
      if (index !== -1) list.splice(index, 1)
    }
  }, [panel])
}
