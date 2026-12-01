// Fecha límite de una misión, desde su detalle: sin tener que entrar a «Editar».
import { AlarmClock } from 'lucide-react'
import { useId, useState } from 'react'
import { db } from '../data/appDb'
import type { QuestDue } from '../data/db'
import { updateSideQuest } from '../data/gameStore'
import { gameDayOf, type GameDay } from '../game/gameDay'
import { Button } from './kit/Button'
import { DateField } from './kit/DateField'
import { TimeField } from './kit/TimeField'
import { Sheet, SheetTitle } from './Sheet'

export function DueSheet(props: { questId: string; due?: QuestDue; onClose: () => void }) {
  const titleId = useId()
  const [day, setDay] = useState<GameDay | null>(props.due?.day ?? null)
  const [time, setTime] = useState(props.due?.time ?? '')
  const [busy, setBusy] = useState(false)

  async function save(due: QuestDue | null) {
    setBusy(true)
    await updateSideQuest(db, props.questId, { due })
    props.onClose()
  }

  return (
    <Sheet labelledBy={titleId} onClose={props.onClose}>
      <div className="flex flex-col gap-4">
        <SheetTitle id={titleId} icon={<AlarmClock aria-hidden className="size-5 text-info" />}>
          Fecha límite
        </SheetTitle>
        <p className="text-sm text-muted">
          Aparece en Hoy cuando falten 2 días o menos y te avisa según el nivel de avisos que elegiste.
        </p>
        <DateField value={day} today={gameDayOf(new Date())} onChange={setDay} />
        {day && (
          <div className="flex items-center justify-between gap-3 text-sm">
            Hora (opcional)
            <TimeField
              label="Hora límite"
              value={time}
              onChange={setTime}
              onClear={() => setTime('')}
              placeholder="Todo el día"
            />
          </div>
        )}
        <div className="flex gap-2">
          {props.due && (
            <Button disabled={busy} onClick={() => void save(null)} className="flex-1">
              Quitar fecha
            </Button>
          )}
          <Button
            variant="primary"
            disabled={busy || !day}
            onClick={() => void save({ day: day!, ...(/^\d{2}:\d{2}$/.test(time) ? { time } : {}) })}
            className="flex-1"
          >
            Guardar
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
