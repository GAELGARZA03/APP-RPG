import { Check, Coins, Flame, Shield, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useLayoutEffect, useState } from 'react'
import type { ProfileSettings } from '../data/db'
import type { Hud, WeekDay } from '../data/gameStore'
import { Avatar } from './kit/Avatar'
import { Badge } from './kit/Badge'
import { cardSurface } from './kit/Card'
import { cn } from './kit/cn'
import { ProgressBar } from './kit/controls'

export function HudCard(props: {
  hud: Hud
  title: string
  profile: ProfileSettings | undefined
  gold: number | undefined
  onOpen: () => void
  onShop: () => void
}) {
  const { hud, title, profile, onOpen } = props
  return (
    <motion.section
      aria-label="Nivel y experiencia"
      onClick={onOpen}
      whileTap={{ scale: 0.985 }}
      className={cn(cardSurface, 'cursor-pointer p-5')}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar photo={profile?.photo ?? null} name={profile?.name ?? ''} size="sm" />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate text-xs font-medium text-muted">
              <Shield aria-hidden className="size-3.5 shrink-0 text-signal" />
              {profile?.name ? `${profile.name} · Nivel ${hud.level}` : `Nivel ${hud.level}`}
            </p>
            <p className="truncate font-display text-2xl font-semibold">{title}</p>
            {props.gold !== undefined && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  props.onShop()
                }}
                aria-label={`${props.gold} de oro: abrir la tienda`}
                className="mt-1 flex min-h-8 items-center gap-1.5 rounded-full bg-gold/15 px-2.5 text-sm font-semibold text-gold tabular-nums active:bg-gold/25"
              >
                <Coins aria-hidden className="size-4" />
                {props.gold}
              </button>
            )}
          </div>
        </div>
        {/* Al subir de nivel, el número aparece con un pequeño salto. */}
        <div className="grid size-16 shrink-0 place-items-center rounded-full bg-signal/15 shadow-[0_0_30px_-6px_var(--color-signal)] ring-2 ring-signal/50">
          <motion.span
            key={hud.level}
            initial={{ scale: 1.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 18 }}
            className="font-display text-3xl font-bold text-signal"
            aria-hidden
          >
            {hud.level}
          </motion.span>
        </div>
      </div>
      <ProgressBar
        size="lg"
        value={hud.xpIntoLevel}
        max={hud.xpToNext}
        text={`${hud.xpIntoLevel} / ${hud.xpToNext} XP`}
        label="Experiencia para el siguiente nivel"
      />
    </motion.section>
  )
}

const DAY_STYLES: Record<WeekDay['status'], string> = {
  done: 'border-signal/60 bg-signal/20 text-signal',
  late: 'border-dashed border-signal/60 text-signal/80',
  missed: 'border-ember/40 text-ember/80',
  today: 'border-signal bg-void text-signal shadow-[0_0_14px_-4px_var(--color-signal)]',
  'today-done': 'border-signal bg-signal text-on-signal shadow-[0_0_18px_-4px_var(--color-signal)]',
  future: 'border-white/10',
}

const DAY_DESCRIPTIONS: Record<WeekDay['status'], string> = {
  done: 'con avance',
  late: 'con avance marcado después (cuenta para la racha, sin XP)',
  missed: 'sin avance',
  today: 'hoy, pendiente',
  'today-done': 'hoy, cumplido',
  future: 'próximo',
}

function DayIcon({ status }: { status: WeekDay['status'] }) {
  if (status === 'done' || status === 'late' || status === 'today-done')
    return <Check aria-hidden className="size-4" strokeWidth={3} />
  if (status === 'missed') return <X aria-hidden className="size-3.5" strokeWidth={3} />
  return null
}

/** Lo último que se vio de la racha: así se celebra también si el avance fue desde otra pestaña. */
let seenStreak: { streak: number; fulfilled: boolean } | null = null

/** Sube de uno en uno cada vez que la racha avanza; 0 mientras no haya nada que celebrar. */
function useIgnition(hud: Hud): number {
  const [ignition, setIgnition] = useState(0)
  useLayoutEffect(() => {
    const seen = seenStreak
    seenStreak = { streak: hud.streak, fulfilled: hud.todayFulfilled }
    if (seen && (hud.streak > seen.streak || (hud.todayFulfilled && !seen.fulfilled))) {
      setIgnition((value) => value + 1)
    }
  }, [hud.streak, hud.todayFulfilled])
  return ignition
}

export function StreakCard({ hud, week, onInfo }: { hud: Hud; week: WeekDay[] | undefined; onInfo: () => void }) {
  const ignition = useIgnition(hud)

  return (
    <motion.section
      aria-label="Racha"
      onClick={onInfo}
      whileTap={{ scale: 0.985 }}
      className={cn(cardSurface, 'cursor-pointer p-5')}
    >
      <div className="flex items-center gap-4">
        <div className="relative grid size-16 shrink-0 place-items-center rounded-2xl bg-signal/15 shadow-[0_0_34px_-8px_var(--color-signal)]">
          {ignition > 0 && (
            <motion.span
              key={`ring-${ignition}`}
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-signal"
              initial={{ scale: 1, opacity: 1 }}
              animate={{ scale: 1.9, opacity: 0 }}
              transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
            />
          )}
          <motion.span
            key={ignition}
            animate={ignition > 0 ? { scale: [1, 1.5, 1], rotate: [0, -12, 8, 0] } : { scale: 1, rotate: 0 }}
            transition={{ duration: 0.7 }}
          >
            <Flame
              aria-hidden
              className={cn('size-9 text-signal', hud.todayFulfilled && 'fill-signal/40')}
              strokeWidth={2.2}
            />
          </motion.span>
        </div>
        <div className="flex-1">
          <p className="font-display text-5xl leading-none font-bold text-signal tabular-nums">
            <motion.span
              key={ignition}
              initial={ignition > 0 ? { y: '0.6em', opacity: 0 } : false}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 380, damping: 16 }}
              className="inline-block"
            >
              {String(hud.streak).padStart(2, '0')}
            </motion.span>
          </p>
          <p className="font-display text-base font-medium text-signal/90">
            {hud.streak === 1 ? 'día de racha' : 'días de racha'}
          </p>
        </div>
        <Badge tone="info">Bono +{hud.streakBonusPercent}%</Badge>
      </div>

      {week && (
        <ol className="mt-5 grid grid-cols-7 gap-1" aria-label="Esta semana">
          {week.map((day) => {
            const isToday = day.status === 'today' || day.status === 'today-done'
            return (
              <li
                key={day.day}
                aria-label={`${day.name}: ${DAY_DESCRIPTIONS[day.status]}`}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-full py-1.5',
                  isToday && 'bg-signal/10 ring-1 ring-signal/40',
                )}
              >
                <span className={cn('text-xs font-semibold', isToday ? 'text-signal' : 'text-muted')}>{day.label}</span>
                <motion.span
                  key={isToday ? ignition : 0}
                  animate={isToday && ignition > 0 ? { scale: [1, 1.5, 1] } : { scale: 1 }}
                  transition={{ delay: 0.35, duration: 0.45 }}
                  className={cn('grid size-7 place-items-center rounded-full border-2', DAY_STYLES[day.status])}
                >
                  <DayIcon status={day.status} />
                </motion.span>
              </li>
            )
          })}
        </ol>
      )}
    </motion.section>
  )
}
