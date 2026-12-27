import { AlarmClock, ChevronRight, Link2, ListChecks } from 'lucide-react'
import { motion } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Difficulty } from '../../game/rules'
import { Badge } from './Badge'
import { cn } from './cn'
import { CheckButton, DifficultyPips } from './controls'

/**
 * Fila de misión. La casilla completa la tarea; tocar el resto de la fila abre el detalle.
 * `layoutId` permite que la fila "crezca" hasta la vista de detalle.
 */
export function TaskRow(props: {
  layoutId: string
  title: string
  difficulty: Difficulty
  xp: number
  done: boolean
  stepCount: number
  /** Objetivos ya marcados; se muestra como "2 / 3". */
  stepsDone?: number
  /** Fecha límite, si tiene. */
  due?: { label: string; overdue: boolean } | null
  /** Renglón corto bajo el título (por ejemplo, el ancla de un hábito). */
  subtitle?: string
  onToggle: () => void
  onOpen: () => void
}) {
  const { layoutId, title, difficulty, xp, done, stepCount, stepsDone = 0, onToggle, onOpen } = props
  // Un barrido de luz solo al pasar a hecha, no al pintar una que ya lo estaba.
  const wasDone = useRef(done)
  const [sweep, setSweep] = useState(0)
  useLayoutEffect(() => {
    if (done && !wasDone.current) setSweep((value) => value + 1)
    wasDone.current = done
  }, [done])

  return (
    <motion.li
      layoutId={layoutId}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 42 }}
      className={cn(
        'relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-void/50 py-2 pl-2 transition-colors',
        done ? 'border-signal/30' : 'border-white/[0.06]',
      )}
    >
      {sweep > 0 && done && (
        <motion.span
          key={sweep}
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-signal/35 to-transparent"
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 0.55, ease: [0.77, 0, 0.175, 1] }}
        />
      )}
      <CheckButton checked={done} onToggle={onToggle} label={title} />
      <motion.button
        type="button"
        onClick={onOpen}
        whileTap={{ scale: 0.98 }}
        aria-label={`Ver detalle de ${title}`}
        className="flex min-w-0 flex-1 items-center gap-2 self-stretch rounded-xl py-0.5 pr-2 text-left active:bg-white/[0.04]"
      >
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              'line-clamp-2 text-[15px] leading-snug transition-colors',
              done && 'text-muted line-through decoration-signal/70',
            )}
          >
            {title}
          </span>
          {props.subtitle && !done && (
            <span className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Link2 aria-hidden className="size-3.5 shrink-0" />
              <span className="line-clamp-1">{props.subtitle}</span>
            </span>
          )}
          {/* La fecha va en su propio renglón para que no se amontone con las etiquetas. */}
          {props.due && !done && (
            <span
              className={cn(
                'mt-0.5 flex items-center gap-1 text-xs font-semibold',
                props.due.overdue ? 'text-ember' : 'text-info',
              )}
            >
              <AlarmClock aria-hidden className="size-3.5 shrink-0" />
              {props.due.label}
            </span>
          )}
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <DifficultyPips value={difficulty} />
            <Badge tone="signal">+{xp} XP</Badge>
            {stepCount > 0 && (
              <Badge tone={stepsDone > 0 ? 'info' : 'muted'}>
                <ListChecks aria-hidden />
                {done ? stepCount : stepsDone} / {stepCount}
              </Badge>
            )}
          </span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
      </motion.button>
    </motion.li>
  )
}
