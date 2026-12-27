// Centro de notificaciones: los avisos que ya llegaron. Tocar uno abre lo que avisa; deslizarlo a la izquierda
// muestra «Borrar»; arriba, «Borrar todas».
import { useLiveQuery } from 'dexie-react-hooks'
import { AlarmClock, BellOff, Repeat, Sparkles, Trash2 } from 'lucide-react'
import { AnimatePresence, motion, useAnimationControls, type PanInfo } from 'motion/react'
import { useEffect, useState } from 'react'
import { db } from '../../data/appDb'
import type { InboxItem, NotificationTarget } from '../../data/db'
import { clearInbox, deleteInboxItem, getInbox, markInboxRead } from '../../data/gameStore'
import { haptic } from '../../platform/haptics'
import { Button } from '../kit/Button'
import { cn } from '../kit/cn'
import { Screen } from '../Screen'

const REVEAL = 88
/** Movimiento firme al soltar la fila: sin rebote. */
const SNAP = { type: 'spring', stiffness: 600, damping: 45 } as const

const ICONS = {
  habit: { icon: Repeat, className: 'bg-signal/15 text-signal' },
  quest: { icon: AlarmClock, className: 'bg-gold/15 text-gold' },
  nudge: { icon: Sparkles, className: 'bg-info/15 text-info' },
} as const

function timeAgo(at: number, now: number): string {
  const minutes = Math.max(0, Math.round((now - at) / 60_000))
  if (minutes < 1) return 'ahora'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.round(hours / 24)
  return days === 1 ? 'ayer' : `hace ${days} días`
}

export function InboxScreen(props: { onClose: () => void; onOpen: (target: NotificationTarget) => void }) {
  const items = useLiveQuery(() => getInbox(db), [])
  const [confirming, setConfirming] = useState(false)
  // Al abrir el centro, lo que ya llegó queda visto (se quita el número de la campana).
  useEffect(() => {
    void markInboxRead(db)
  }, [items?.length])
  const now = Date.now()

  return (
    <Screen
      title="Notificaciones"
      onClose={props.onClose}
      action={
        items && items.length > 0 ? (
          <Button
            size="sm"
            variant={confirming ? 'danger' : 'ghost'}
            onClick={() => {
              if (!confirming) return setConfirming(true)
              void clearInbox(db)
              haptic('tap')
              setConfirming(false)
            }}
          >
            <Trash2 aria-hidden />
            {confirming ? '¿Borrar todas?' : 'Borrar todas'}
          </Button>
        ) : undefined
      }
    >
      <div className="mx-auto flex max-w-md flex-col gap-2 px-4 pb-10">
        {items && items.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-muted">
            <BellOff aria-hidden className="size-10" />
            No tienes notificaciones. Aquí aparecen los avisos que te llegan, para que no se pierdan.
          </div>
        )}
        {items && items.length > 0 && (
          <p className="text-xs text-muted">Toca una para abrirla. Deslízala a la izquierda para borrarla.</p>
        )}
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {items?.map((item) => (
              <InboxRow key={item.id} item={item} now={now} onOpen={() => props.onOpen(item.target)} />
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </Screen>
  )
}

function InboxRow(props: { item: InboxItem; now: number; onOpen: () => void }) {
  const { item } = props
  const controls = useAnimationControls()
  const [open, setOpen] = useState(false)
  const kind = ICONS[item.group]
  const Icon = kind.icon

  function settle(_: unknown, info: PanInfo) {
    const reveal = info.offset.x < -REVEAL / 2 || info.velocity.x < -400
    setOpen(reveal)
    void controls.start({ x: reveal ? -REVEAL : 0, transition: SNAP })
  }

  return (
    // Sin animación al abrir (todas aparecen ya en su lugar); al borrar, la fila se va hacia la izquierda.
    <motion.li
      exit={{ opacity: 0, x: -120, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Detrás de la fila: el botón de borrar que aparece al deslizar. */}
      <button
        type="button"
        aria-label={`Borrar: ${item.title}`}
        onClick={() => void deleteInboxItem(db, item.id)}
        className="absolute inset-y-0 right-0 flex w-[88px] flex-col items-center justify-center gap-1 bg-ember text-xs font-semibold text-white"
      >
        <Trash2 aria-hidden className="size-5" />
        Borrar
      </button>
      <motion.button
        type="button"
        drag="x"
        dragConstraints={{ left: -REVEAL, right: 0 }}
        dragElastic={0.04}
        dragMomentum={false}
        dragDirectionLock
        animate={controls}
        onDragEnd={settle}
        onClick={() => {
          // Con el botón de borrar a la vista, tocar la fila solo la regresa.
          if (open) {
            setOpen(false)
            void controls.start({ x: 0, transition: SNAP })
          } else props.onOpen()
        }}
        className={cn(
          'relative flex w-full touch-pan-y items-start gap-3 rounded-2xl border bg-panel p-3 text-left',
          item.read ? 'border-white/[0.06]' : 'border-info/40',
        )}
      >
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', kind.className)}>
          <Icon aria-hidden className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className="text-sm leading-snug font-semibold">{item.title}</span>
            <span className="shrink-0 text-[11px] text-muted">{timeAgo(item.at, props.now)}</span>
          </span>
          <span className="mt-0.5 block text-sm leading-snug text-muted">{item.body}</span>
        </span>
      </motion.button>
    </motion.li>
  )
}
