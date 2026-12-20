// «Tu racha»: calendario de los días con avance, el bono que tenías cada día y la regla en tres renglones.
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronLeft, ChevronRight, Flame, X, Zap } from 'lucide-react'
import { useId, useState } from 'react'
import { db } from '../data/appDb'
import { getStreakHistory, type StreakDay } from '../data/gameStore'
import { addDays, weekdayOf, type GameDay } from '../game/gameDay'
import { Button } from './kit/Button'
import { cn } from './kit/cn'
import { Sheet, SheetTitle } from './Sheet'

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
const STATUS_TEXT: Record<StreakDay['status'], string> = {
  xp: 'Con avance',
  late: 'Marcado después (cuenta, sin XP)',
  none: 'Sin avance',
  future: '',
}

function shiftMonth(month: string, amount: number): string {
  const [year, number] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, number - 1 + amount, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function dayName(day: GameDay) {
  const [year, month, date] = day.split('-').map(Number)
  const text = new Date(year, month - 1, date).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function StreakSheet({ today, onClose }: { today: GameDay; onClose: () => void }) {
  const titleId = useId()
  const history = useLiveQuery(() => getStreakHistory(db, today), [today])
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState<GameDay>(today)

  return (
    <Sheet labelledBy={titleId} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <SheetTitle id={titleId} icon={<Flame aria-hidden className="size-5 text-signal" />}>
          Tu racha
        </SheetTitle>
        {history && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-white/[0.06] bg-void/50 p-3">
                <p className="text-xs text-muted">Racha</p>
                <p className="font-display text-2xl font-bold text-signal tabular-nums">
                  {history.streak} {history.streak === 1 ? 'día' : 'días'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.06] bg-void/50 p-3">
                <p className="text-xs text-muted">Bono de hoy</p>
                <p className="font-display text-2xl font-bold text-info tabular-nums">+{history.bonusPercent} %</p>
              </div>
            </div>

            <Calendar
              history={history.days}
              first={history.first}
              month={month}
              today={today}
              selected={selected}
              onSelect={setSelected}
              onMonth={(amount) => setMonth(shiftMonth(month, amount))}
            />
            <DayDetail day={history.days.get(selected)} />
            <RecentBonus history={history.days} today={today} />
          </>
        )}

        <ul className="flex flex-col gap-2 text-sm">
          <Rule icon={<Flame aria-hidden className="size-4 text-signal" />}>
            <strong>Racha:</strong> días seguidos con algún avance. Un día sin nada la reinicia.
          </Rule>
          <Rule icon={<Zap aria-hidden className="size-4 text-info" />}>
            <strong>Bono:</strong> +5 % de XP por día, hasta +50 %. Un día sin nada lo parte a la mitad, redondeado
            hacia abajo en pasos de 5 % (35 % → 15 %).
          </Rule>
          <Rule icon={<Check aria-hidden className="size-4 text-signal/80" />}>
            <strong>Punteado:</strong> lo marcaste después. Cuenta para la racha, pero sin XP.
          </Rule>
        </ul>
      </div>
    </Sheet>
  )
}

function Rule({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 rounded-xl bg-void/40 p-2.5 leading-snug">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{children}</span>
    </li>
  )
}

function Calendar(props: {
  history: Map<GameDay, StreakDay>
  first: GameDay
  month: string
  today: GameDay
  selected: GameDay
  onSelect: (day: GameDay) => void
  onMonth: (amount: -1 | 1) => void
}) {
  const { history, month, today } = props
  const [year, number] = month.split('-').map(Number)
  const firstOfMonth = `${month}-01`
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate()
  const days = Array.from({ length }, (_, index) => addDays(firstOfMonth, index))

  return (
    <section aria-label="Calendario de la racha" className="rounded-2xl border border-white/[0.06] bg-void/50 p-2">
      <header className="mb-1 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Mes anterior"
          disabled={month <= props.first.slice(0, 7)}
          onClick={() => props.onMonth(-1)}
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
          disabled={month >= today.slice(0, 7)}
          onClick={() => props.onMonth(1)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </header>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_LETTERS.map((letter) => (
          <span key={letter} aria-hidden className="text-[10px] text-muted">
            {letter}
          </span>
        ))}
        {Array.from({ length: weekdayOf(firstOfMonth) }, (_, index) => (
          <span key={`vacío-${index}`} />
        ))}
        {days.map((day) => {
          const entry = history.get(day)
          const status = day > today ? 'future' : (entry?.status ?? 'future')
          const pending = day === today && status === 'none'
          return (
            <button
              key={day}
              type="button"
              disabled={!entry || day > today}
              aria-label={`${dayName(day)}: ${STATUS_TEXT[status] || 'sin datos'}`}
              aria-pressed={day === props.selected}
              onClick={() => props.onSelect(day)}
              className={cn(
                'grid aspect-square place-items-center rounded-lg border text-xs font-semibold tabular-nums',
                status === 'xp' && 'border-signal bg-signal text-on-signal',
                status === 'late' && 'border-dashed border-signal/70 text-signal',
                status === 'none' && !pending && 'border-ember/30 text-ember/80',
                (status === 'future' || pending) && 'border-white/[0.06] text-muted/50',
                day === props.selected && 'ring-2 ring-info/70',
              )}
            >
              {status === 'none' && !pending ? <X aria-hidden className="size-3.5" /> : Number(day.slice(8))}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function DayDetail({ day }: { day: StreakDay | undefined }) {
  if (!day) return null
  return (
    <p className="rounded-xl bg-raised/60 px-3 py-2 text-sm">
      <strong>{dayName(day.day)}:</strong> {STATUS_TEXT[day.status] || 'todavía sin avance'} · racha {day.streak} · bono
      ese día +{day.bonusPercent} %
    </p>
  )
}

/** Los últimos 7 días: cómo fue cambiando el bono hasta el de hoy. */
function RecentBonus({ history, today }: { history: Map<GameDay, StreakDay>; today: GameDay }) {
  const days = Array.from({ length: 7 }, (_, index) => history.get(addDays(today, index - 6))).filter(
    (entry): entry is StreakDay => entry !== undefined,
  )
  if (days.length < 2) return null
  return (
    <section aria-label="Cómo cambió tu bono" className="flex flex-col gap-1">
      <p className="text-xs font-medium text-muted">Cómo llegaste al bono de hoy</p>
      <ol className="flex gap-1">
        {days.map((entry) => (
          <li
            key={entry.day}
            className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-void/40 py-1.5 text-[11px] tabular-nums"
          >
            <span className="text-muted">{WEEKDAY_LETTERS[weekdayOf(entry.day)]}</span>
            {entry.status === 'none' ? (
              <X aria-hidden className={cn('size-3.5', entry.day === today ? 'text-muted/50' : 'text-ember')} />
            ) : (
              <Check aria-hidden className="size-3.5 text-signal" />
            )}
            <span className="font-semibold text-info">{entry.bonusPercent}%</span>
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-muted">
        El porcentaje es el bono que tenías ese día. Lo que haces hoy sube el de mañana.
      </p>
    </section>
  )
}
