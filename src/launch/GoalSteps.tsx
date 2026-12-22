// Metas: elegirlas por área o escribirlas, hacerlas concretas y ponerlas en orden.
import { ChevronDown, ChevronUp, Pencil, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui/kit/Button'
import { cardSurface } from '../ui/kit/Card'
import { cn } from '../ui/kit/cn'
import { Input, Textarea } from '../ui/kit/controls'
import {
  AREAS,
  formatNumber,
  IDEAS,
  ideaParts,
  ideaTitle,
  isConcrete,
  MAX_GOALS,
  versionsFor,
  WHENS,
  type Area,
  type Goal,
  type Idea,
  type Version,
} from './goals'
import { Chips, OptionCard, Question } from './pieces'
import { StepScreen } from './StepScreen'

export function IdeasStep(props: {
  goals: Goal[]
  area: Area
  onArea: (area: Area) => void
  onIdea: (idea: Idea) => void
  onOpen: (goal: Goal) => void
  onOwn: () => void
  onBack: () => void
  onDone: () => void
}) {
  const { goals, area } = props
  const full = goals.length >= MAX_GOALS
  const activeTab = useRef<HTMLButtonElement>(null)

  // Las áreas no caben todas: al volver de una meta, la elegida debe quedar a la vista.
  useEffect(() => {
    activeTab.current?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [area])

  return (
    <StepScreen
      title="¿Qué quieres lograr?"
      hint={
        full
          ? `Ya tienes ${MAX_GOALS}, el máximo. Toca una para cambiarla.`
          : `Elige hasta ${MAX_GOALS}. Llevas ${goals.length}.`
      }
      progress={0.5}
      onBack={props.onBack}
      footer={
        <Button variant="primary" size="lg" disabled={goals.length === 0} onClick={props.onDone}>
          Siguiente
        </Button>
      }
    >
      <div
        role="tablist"
        aria-label="Áreas"
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
      >
        {AREAS.map(({ id, label }) => {
          const count = goals.filter((goal) => goal.area === id).length
          return (
            <button
              key={id}
              ref={id === area ? activeTab : undefined}
              type="button"
              role="tab"
              aria-selected={id === area}
              onClick={() => props.onArea(id)}
              className={cn(
                'flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors',
                id === area ? 'border-signal bg-signal/15 text-signal' : 'border-white/[0.08] bg-raised',
              )}
            >
              {label}
              {count > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-signal text-[11px] font-bold text-on-signal">
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="flex flex-col gap-2.5">
        {goals
          .filter((goal) => goal.ideaId === null && goal.area === area)
          .map((goal) => (
            <OptionCard key={goal.id} title={goal.title} selected onClick={() => props.onOpen(goal)} />
          ))}
        {IDEAS.filter((idea) => idea.area === area).map((idea) => {
          const goal = goals.find((candidate) => candidate.ideaId === idea.id)
          const [before, after] = ideaParts(idea)
          if (goal) return <OptionCard key={idea.id} title={goal.title} selected onClick={() => props.onOpen(goal)} />
          return (
            <button
              key={idea.id}
              type="button"
              disabled={full}
              onClick={() => props.onIdea(idea)}
              className={cn(
                cardSurface,
                'min-h-14 w-full rounded-2xl px-4 py-3 text-left font-medium active:border-signal/60 disabled:opacity-40',
              )}
            >
              {before}
              {after !== undefined && (
                <>
                  <span
                    aria-label="tu respuesta"
                    className="mx-0.5 inline-block w-10 border-b-2 border-signal align-baseline"
                  >
                    &nbsp;
                  </span>
                  {after}
                </>
              )}
            </button>
          )
        })}
        <Button variant="dashed" disabled={full} onClick={props.onOwn} className="min-h-14 rounded-2xl">
          <Pencil aria-hidden />
          Escribir la mía
        </Button>
      </div>
    </StepScreen>
  )
}

/** La meta escrita por el jugador: si es general, primero elige qué significa para él. */
export function OwnGoalStep(props: { onBack: () => void; onDone: (version: Version) => void }) {
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const [choice, setChoice] = useState<number | null>(null)
  const [own, setOwn] = useState('')
  const versions = versionsFor(text)
  const OWN = versions.length

  if (!asking) {
    return (
      <StepScreen
        title="Escribe tu meta"
        hint="Como te salga. Si es muy general, te ayudamos a hacerla concreta."
        progress={0.6}
        onBack={props.onBack}
        footer={
          <Button
            variant="primary"
            size="lg"
            disabled={text.trim().length < 3}
            onClick={() => {
              if (!isConcrete(text)) return setAsking(true)
              const area = versions[0].area
              props.onDone({ label: '', title: text.trim(), area, path: versions[0].path })
            }}
          >
            Siguiente
          </Button>
        }
      >
        <Textarea
          autoFocus
          aria-label="Tu meta"
          maxLength={120}
          placeholder="Tener un buen físico"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </StepScreen>
    )
  }

  const chosen = choice === null ? null : choice === OWN ? own.trim() : versions[choice].title
  return (
    <StepScreen
      title={text.trim()}
      hint="Cada quien lo ve distinto. ¿Cuál se parece más a lo tuyo?"
      progress={0.65}
      onBack={() => setAsking(false)}
      footer={
        <Button
          variant="primary"
          size="lg"
          disabled={!chosen}
          onClick={() => {
            const version = versions[choice === OWN ? 0 : choice!]
            props.onDone(choice === OWN ? { ...version, title: `${text.trim()}: ${own.trim()}` } : version)
          }}
        >
          Usar esta
        </Button>
      }
    >
      {versions.map((version, index) => (
        <OptionCard
          key={version.label}
          title={version.label}
          text={version.title}
          selected={choice === index}
          onClick={() => setChoice(index)}
        />
      ))}
      <OptionCard title="Otra: lo sabré cuando…" selected={choice === OWN} onClick={() => setChoice(OWN)} />
      {choice === OWN && (
        <Input
          autoFocus
          aria-label="Lo sabré cuando"
          maxLength={80}
          placeholder="pueda cargar mi propio peso"
          value={own}
          onChange={(event) => setOwn(event.target.value)}
        />
      )}
    </StepScreen>
  )
}

/** Los detalles que vuelven concreta una meta. Solo la cantidad es obligatoria. */
export function GoalStep(props: {
  goal: Goal
  isNew: boolean
  onBack: () => void
  onSave: (goal: Goal) => void
  onRemove: () => void
}) {
  const [goal, setGoal] = useState(props.goal)
  const idea = IDEAS.find(({ id }) => id === goal.ideaId)
  const ready = !idea?.ask || goal.value.trim() !== ''
  const preview = idea ? ideaTitle(idea, goal.value.trim() || '…') : goal.title

  function setValue(text: string) {
    if (!idea) return
    const value = idea.numeric ? formatNumber(text) : text
    setGoal({ ...goal, value, title: ideaTitle(idea, value) })
  }

  return (
    <StepScreen
      title={preview}
      hint="Entre más claro, mejor sale tu plan."
      progress={0.7}
      onBack={props.onBack}
      footer={
        <>
          <Button variant="primary" size="lg" disabled={!ready} onClick={() => props.onSave(goal)}>
            Guardar meta
          </Button>
          {!props.isNew && (
            <Button variant="ghost" onClick={props.onRemove}>
              Quitar esta meta
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-6">
        {idea?.ask && (
          <Question label={idea.ask}>
            <Input
              autoFocus={props.isNew}
              aria-label={idea.ask}
              inputMode={idea.numeric ? 'numeric' : 'text'}
              autoComplete="off"
              maxLength={60}
              placeholder={idea.example}
              value={goal.value}
              onChange={(event) => setValue(event.target.value)}
            />
          </Question>
        )}
        <Question label="¿Cómo estás hoy con esto?" hint="Opcional">
          <Input
            aria-label="Cómo estás hoy"
            autoComplete="off"
            maxLength={80}
            placeholder="Apenas voy empezando"
            value={goal.today}
            onChange={(event) => setGoal({ ...goal, today: event.target.value })}
          />
        </Question>
        <Question label="¿Para cuándo?">
          <Chips
            label="Para cuándo"
            options={WHENS}
            value={goal.when}
            onChange={(when) => setGoal({ ...goal, when })}
          />
        </Question>
        <Question label="¿Por qué la quieres?" hint="Opcional">
          <Textarea
            aria-label="Por qué la quieres"
            maxLength={160}
            placeholder="Para vivir por mi cuenta y ayudar en mi casa"
            value={goal.why}
            onChange={(event) => setGoal({ ...goal, why: event.target.value })}
          />
        </Question>
      </div>
    </StepScreen>
  )
}

export function OrderStep(props: {
  goals: Goal[]
  onChange: (goals: Goal[]) => void
  onOpen: (goal: Goal) => void
  onAdd: () => void
  onBack: () => void
  onDone: () => void
}) {
  const { goals } = props
  const left = MAX_GOALS - goals.length

  function move(index: number, by: -1 | 1) {
    const next = [...goals]
    ;[next[index], next[index + by]] = [next[index + by], next[index]]
    props.onChange(next)
  }

  return (
    <StepScreen
      title="Esto es lo que vas a lograr"
      hint="Ponlas en orden: las primeras pesan más en tu plan."
      progress={0.85}
      onBack={props.onBack}
      footer={
        <Button variant="primary" size="lg" disabled={goals.length === 0} onClick={props.onDone}>
          Armar mi historia
        </Button>
      }
    >
      <ol className="flex flex-col gap-2.5">
        {goals.map((goal, index) => (
          <motion.li
            key={goal.id}
            layout
            transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            className={cn(cardSurface, 'flex items-center gap-1 rounded-2xl p-2 pl-4')}
          >
            <span className="w-5 shrink-0 font-display text-lg font-semibold text-signal">{index + 1}</span>
            <button type="button" onClick={() => props.onOpen(goal)} className="min-h-11 min-w-0 flex-1 px-1 text-left">
              <span className="block font-medium">{goal.title}</span>
              <span className="block text-xs text-muted">
                {[goal.today && `Hoy: ${goal.today}`, goal.when ?? 'Sin fecha'].filter(Boolean).join(' · ')}
              </span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Subir ${goal.title}`}
              disabled={index === 0}
              onClick={() => move(index, -1)}
              className="w-9"
            >
              <ChevronUp aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Bajar ${goal.title}`}
              disabled={index === goals.length - 1}
              onClick={() => move(index, 1)}
              className="w-9"
            >
              <ChevronDown aria-hidden />
            </Button>
          </motion.li>
        ))}
      </ol>
      {left > 0 && (
        <Button variant="dashed" onClick={props.onAdd} className="min-h-14 rounded-2xl">
          <Plus aria-hidden />
          Agregar otra ({left === 1 ? 'te queda 1' : `te quedan ${left}`})
        </Button>
      )}
    </StepScreen>
  )
}
