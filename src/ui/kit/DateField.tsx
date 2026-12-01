// Selector de fecha propio (el nativo de Android se ve distinto al resto de la app): atajos y un calendario.
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useState } from 'react'
import { addDays, weekdayOf, type GameDay } from '../../game/gameDay'
import { Button } from './Button'
import { cn } from './cn'

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]
const WEEKDAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function shiftMonth(month: string, amount: number): string {
  const [year, number] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, number - 1 + amount, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

/** «viernes 28 de noviembre» */
export function longDay(day: GameDay): string {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function DateField(props: { value: GameDay | null; today: GameDay; onChange: (day: GameDay | null) => void }) {
  const { value, today, onChange } = props
  const [calendar, setCalendar] = useState(false)
  const [month, setMonth] = useState((value ?? today).slice(0, 7))
  const shortcuts: Array<{ label: string; day: GameDay }> = [
    { label: 'Hoy', day: today },
    { label: 'Mañana', day: addDays(today, 1) },
    { label: 'En 3 días', day: addDays(today, 3) },
    { label: 'En una semana', day: addDays(today, 7) },
  ]

  const [year, number] = month.split('-').map(Number)
  const first = `${month}-01`
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate()
  const days = Array.from({ length }, (_, index) => addDays(first, index))

  return (
    <div className="flex flex-col gap-2">
      {value && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-info/40 bg-info/[0.08] px-3 py-2 text-sm">
          <span className="flex items-center gap-2">
            <CalendarDays aria-hidden className="size-4 text-info" />
            {longDay(value)}
          </span>
          <button
            type="button"
            aria-label="Quitar fecha"
            onClick={() => onChange(null)}
            className="-m-1 grid size-8 place-items-center rounded-full text-muted active:bg-raised"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {shortcuts.map((shortcut) => (
          <button
            key={shortcut.label}
            type="button"
            aria-pressed={value === shortcut.day}
            onClick={() => {
              onChange(shortcut.day)
              setCalendar(false)
            }}
            className={cn(
              'min-h-9 rounded-full border px-3 text-sm',
              value === shortcut.day ? 'border-info bg-info/15 text-ink' : 'border-white/[0.08] bg-void/50 text-muted',
            )}
          >
            {shortcut.label}
          </button>
        ))}
        <button
          type="button"
          aria-expanded={calendar}
          onClick={() => setCalendar((open) => !open)}
          className="min-h-9 rounded-full border border-white/[0.08] bg-void/50 px-3 text-sm text-muted"
        >
          Otra fecha
        </button>
      </div>

      {calendar && (
        <div className="rounded-2xl border border-white/[0.06] bg-void/50 p-2">
          <div className="mb-1 flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mes anterior"
              disabled={month <= today.slice(0, 7)}
              onClick={() => setMonth(shiftMonth(month, -1))}
            >
              <ChevronLeft aria-hidden />
            </Button>
            <span className="font-display text-sm font-semibold">
              {MONTH_NAMES[number - 1]} {year}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mes siguiente"
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_LETTERS.map((letter) => (
              <span key={letter} aria-hidden className="text-[10px] text-muted">
                {letter}
              </span>
            ))}
            {Array.from({ length: weekdayOf(first) }, (_, index) => (
              <span key={`vacío-${index}`} />
            ))}
            {days.map((day) => (
              <button
                key={day}
                type="button"
                disabled={day < today}
                aria-label={longDay(day)}
                aria-pressed={day === value}
                onClick={() => {
                  onChange(day)
                  setCalendar(false)
                }}
                className={cn(
                  'grid aspect-square place-items-center rounded-lg text-xs font-semibold tabular-nums',
                  day === value ? 'bg-info text-void' : day < today ? 'text-muted/30' : 'active:bg-raised',
                  day === today && day !== value && 'ring-1 ring-signal/60',
                )}
              >
                {Number(day.slice(8))}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
