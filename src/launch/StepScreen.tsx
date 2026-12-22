import { ArrowLeft } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useBack } from '../ui/backStack'
import { Button } from '../ui/kit/Button'

/** Una pantalla del inicio: regreso y avance arriba, contenido en medio y el botón principal siempre abajo. */
export function StepScreen(props: {
  title: string
  hint?: ReactNode
  /** De 0 a 1; sin valor no se muestra la barra. */
  progress?: number
  onBack?: () => void
  footer?: ReactNode
  children?: ReactNode
}) {
  const { onBack } = props
  useBack(onBack !== undefined, () => onBack?.())

  return (
    <motion.main
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      className="mx-auto flex h-dvh max-w-md flex-col"
    >
      <header className="flex min-h-14 shrink-0 items-center gap-2 px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        {onBack && (
          <Button variant="ghost" size="icon" aria-label="Volver" onClick={onBack}>
            <ArrowLeft aria-hidden />
          </Button>
        )}
        {props.progress !== undefined && (
          <div
            role="progressbar"
            aria-label="Avance"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(props.progress * 100)}
            className="mr-13 h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
          >
            <div
              className="h-full rounded-full bg-signal transition-[width] duration-300"
              style={{ width: `${props.progress * 100}%` }}
            />
          </div>
        )}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-6">
        <h1 className="font-display text-2xl leading-tight font-semibold text-balance">{props.title}</h1>
        {props.hint && <p className="mt-1.5 text-sm text-muted">{props.hint}</p>}
        <div className="mt-5 flex flex-col gap-3">{props.children}</div>
      </div>
      {props.footer && (
        <footer className="flex shrink-0 flex-col gap-2 border-t border-white/[0.06] px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          {props.footer}
        </footer>
      )}
    </motion.main>
  )
}
