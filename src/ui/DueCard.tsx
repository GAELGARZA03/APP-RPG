// «Por vencer»: misiones (sueltas o de campaña) con fecha límite cercana, de la más urgente a la menos.
import { useLiveQuery } from 'dexie-react-hooks'
import { AlarmClock, ChevronRight, Flag } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { db } from '../data/appDb'
import { completeQuest, getDueQuests, type DueQuest, type Outcome, type TaskRef } from '../data/gameStore'
import type { GameDay } from '../game/gameDay'
import { Badge } from './kit/Badge'
import { cn } from './kit/cn'
import { CheckButton, DifficultyPips } from './kit/controls'

const MAX_SHOWN = 5

export function DueCard(props: {
  today: GameDay
  onOpen: (ref: TaskRef) => void
  onOutcome: (outcome: Outcome, ref: TaskRef, fromDetail: boolean) => void
}) {
  // La urgencia cambia con la hora: se recalcula cada 5 minutos además de cuando cambian los datos.
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 5 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])
  const due = useLiveQuery(() => getDueQuests(db, props.today, new Date()), [props.today, tick])
  if (!due || due.length === 0) return null

  const overdue = due.some((item) => item.overdue)
  return (
    <motion.section
      aria-label="Misiones por vencer"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-3xl border p-4',
        overdue ? 'border-ember/50 bg-ember/[0.07]' : 'border-gold/40 bg-gold/[0.06]',
      )}
    >
      <header className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-sm font-semibold tracking-wide uppercase">
          <AlarmClock aria-hidden className={cn('size-4', overdue ? 'text-ember' : 'text-gold')} />
          Por vencer
        </h2>
        <Badge tone={overdue ? 'ember' : 'muted'}>{due.length}</Badge>
      </header>
      <ul className="flex flex-col gap-1">
        {due.slice(0, MAX_SHOWN).map((item) => (
          <DueRow key={item.quest.id} item={item} onOpen={props.onOpen} onOutcome={props.onOutcome} />
        ))}
      </ul>
      {due.length > MAX_SHOWN && (
        <p className="mt-2 text-[11px] text-muted">Y {due.length - MAX_SHOWN} más en Misiones.</p>
      )}
    </motion.section>
  )
}

function DueRow(props: {
  item: DueQuest
  onOpen: (ref: TaskRef) => void
  onOutcome: (outcome: Outcome, ref: TaskRef, fromDetail: boolean) => void
}) {
  const { item } = props
  const ref: TaskRef = { kind: 'sideQuest', id: item.quest.id }
  return (
    <li className="flex items-center gap-3 py-1">
      <CheckButton
        checked={false}
        label={item.quest.title}
        onToggle={() => void completeQuest(db, item.quest.id).then((outcome) => props.onOutcome(outcome, ref, false))}
      />
      <button
        type="button"
        onClick={() => props.onOpen(ref)}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-xl py-0.5 text-left active:bg-white/[0.04]"
      >
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] leading-snug">{item.quest.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className={cn('text-xs font-semibold', item.overdue ? 'text-ember' : 'text-gold')}>{item.label}</span>
            <DifficultyPips value={item.quest.difficulty} />
            {item.campaign && (
              <Badge className="max-w-full shrink [&_svg]:shrink-0">
                <Flag aria-hidden />
                <span className="min-w-0 truncate">{item.campaign}</span>
              </Badge>
            )}
          </span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
      </button>
    </li>
  )
}
