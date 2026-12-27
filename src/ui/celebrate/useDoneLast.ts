import { useEffect, useState } from 'react'
import { canAnimate } from '../animateOut'

/**
 * Las tareas hechas bajan al final de su lista. Al marcar una, espera un momento para que se vea la marca
 * antes de moverla; las filas se deslizan solas a su nuevo lugar (`layoutId`).
 */
export function useDoneLast<T extends { id: string }>(items: T[] | undefined, isDone: (item: T) => boolean): T[] | undefined {
  const doneKey = items?.filter(isDone).map((item) => item.id).join('|')
  const [settled, setSettled] = useState<string>()

  useEffect(() => {
    if (doneKey === undefined) return
    if (settled === undefined || !canAnimate()) return setSettled(doneKey)
    const timer = setTimeout(() => setSettled(doneKey), 550)
    return () => clearTimeout(timer)
  }, [doneKey])

  const sunk = new Set((settled ?? doneKey ?? '').split('|'))
  return items && [...items].sort((a, b) => Number(sunk.has(a.id)) - Number(sunk.has(b.id)))
}
