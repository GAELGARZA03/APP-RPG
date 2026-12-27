import { Trophy } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useBack } from '../backStack'
import { Button } from '../kit/Button'

export type LevelUp = { from: number; to: number; unlocked: string[] }

const SPARKS = Array.from({ length: 18 }, (_, index) => index * 20)
const EASE_OUT = [0.23, 1, 0.32, 1] as const

/** Subir de nivel: el número anterior da paso al nuevo, con destellos y lo que se desbloqueó. */
export function LevelUpCelebration({ levelUp, onClose }: { levelUp: LevelUp; onClose: () => void }) {
  const [shown, setShown] = useState(levelUp.from)
  const button = useRef<HTMLButtonElement>(null)
  useBack(true, onClose)

  useEffect(() => {
    button.current?.focus()
    const timer = setTimeout(() => setShown(levelUp.to), 450)
    return () => clearTimeout(timer)
  }, [levelUp.to])

  const arrived = shown === levelUp.to

  return (
    <motion.div
      role="alertdialog"
      aria-modal="true"
      aria-label={`¡Subiste al nivel ${levelUp.to}!`}
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-black/85 px-6 text-center backdrop-blur-sm"
    >
      <div className="relative grid size-44 place-items-center">
        {arrived && (
          <>
            {[0, 0.18].map((delay) => (
              <motion.span
                key={delay}
                aria-hidden
                className="absolute inset-4 rounded-full border-2 border-signal"
                initial={{ scale: 0.8, opacity: 0.9 }}
                animate={{ scale: 2.2, opacity: 0 }}
                transition={{ duration: 0.9, delay, ease: EASE_OUT }}
              />
            ))}
            {SPARKS.map((angle, index) => {
              const distance = index % 2 ? 120 : 155
              return (
                <motion.span
                  key={angle}
                  aria-hidden
                  className={index % 3 ? 'absolute size-2 rounded-full bg-signal' : 'absolute size-2.5 rounded-full bg-gold'}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{
                    x: Math.cos((angle * Math.PI) / 180) * distance,
                    y: Math.sin((angle * Math.PI) / 180) * distance,
                    opacity: 0,
                    scale: 0.4,
                  }}
                  transition={{ duration: 0.9, ease: EASE_OUT }}
                />
              )
            })}
          </>
        )}
        <motion.div
          animate={arrived ? { scale: [1, 1.18, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="relative grid size-36 place-items-center overflow-hidden rounded-full bg-panel shadow-[0_0_60px_-8px_var(--color-signal)] ring-4 ring-signal"
        >
          <AnimatePresence initial={false}>
            <motion.span
              key={shown}
              initial={{ y: 70, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -70, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="absolute font-display text-7xl font-bold text-signal tabular-nums"
            >
              {shown}
            </motion.span>
          </AnimatePresence>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.3, ease: EASE_OUT }}
        className="flex flex-col items-center gap-3"
      >
        <h2 className="font-display text-3xl font-bold">¡Subiste al nivel {levelUp.to}!</h2>
        {levelUp.unlocked.length > 0 && (
          <p className="flex items-center gap-2 rounded-2xl border border-signal/40 bg-signal/10 px-4 py-3 text-sm">
            <Trophy aria-hidden className="size-5 shrink-0 text-signal" />
            Desbloqueaste: {levelUp.unlocked.join(', ')}
          </p>
        )}
      </motion.div>

      <Button ref={button} variant="primary" size="lg" onClick={onClose}>
        Seguir
      </Button>
    </motion.div>
  )
}
