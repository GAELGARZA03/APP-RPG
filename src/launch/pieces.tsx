import { Check, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cardSurface } from '../ui/kit/Card'
import { cn } from '../ui/kit/cn'

/** Opciones cortas en fila; se elige una. */
export function Chips<T extends string>(props: {
  label: string
  options: readonly T[]
  value: T | null
  onChange: (value: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={props.label} className="flex flex-wrap gap-2">
      {props.options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={option === props.value}
          onClick={() => props.onChange(option)}
          className={cn(
            'min-h-11 rounded-full border px-4 text-sm font-medium transition-colors',
            option === props.value
              ? 'border-signal bg-signal/15 text-signal'
              : 'border-white/[0.08] bg-raised text-ink active:border-signal/60',
          )}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

/** Tarjeta grande que se elige tocándola. */
export function OptionCard(props: {
  icon?: LucideIcon
  title: ReactNode
  text?: ReactNode
  selected?: boolean
  onClick: () => void
}) {
  const Icon = props.icon
  return (
    <button
      type="button"
      aria-pressed={props.selected}
      onClick={props.onClick}
      className={cn(
        cardSurface,
        'flex w-full items-center gap-3 rounded-2xl p-4 text-left transition-colors active:border-signal/60',
        props.selected && 'border-signal bg-signal/10',
      )}
    >
      {Icon && (
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-signal/15 text-signal">
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{props.title}</span>
        {props.text && <span className="mt-0.5 block text-sm text-muted">{props.text}</span>}
      </span>
      {props.selected && <Check aria-hidden className="size-5 shrink-0 text-signal" strokeWidth={3} />}
    </button>
  )
}

/** Pregunta con su control debajo. */
export function Question({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">
        {label}
        {hint && <span className="ml-1.5 text-xs font-normal text-muted">{hint}</span>}
      </h2>
      {children}
    </section>
  )
}
