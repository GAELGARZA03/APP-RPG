// La historia ya armada: capítulo actual, base, meta de vida y cierre de capítulo.
import {
  ArrowDown,
  Check,
  Crown,
  Flag,
  Lock,
  LockOpen,
  Play,
  Repeat,
  SquareCheckBig,
  type LucideIcon,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useId, useState } from 'react'
import { useBack } from '../ui/backStack'
import { Badge } from '../ui/kit/Badge'
import { Button } from '../ui/kit/Button'
import { cardSurface, SectionLabel } from '../ui/kit/Card'
import { cn } from '../ui/kit/cn'
import { ProgressBar } from '../ui/kit/controls'
import { LogoMark } from '../ui/kit/Logo'
import { Screen } from '../ui/Screen'
import { Sheet, SheetTitle } from '../ui/Sheet'
import type { Goal } from './goals'
import { NAMES } from './names'
import { Chips } from './pieces'
import { BASES, goalsOf, type BaseId, type BaseKind, type Chapter } from './story'

export type Progress = Partial<Record<BaseId, 'started' | 'done'>>

const KIND: Record<BaseKind, { label: string; icon: LucideIcon; start: string; next: string }> = {
  campaign: {
    label: 'Campaña',
    icon: Flag,
    start: 'Crear campaña',
    next: 'Aquí se abre el generador de campañas que ya conoces, con los datos puestos.',
  },
  habit: {
    label: 'Hábito',
    icon: Repeat,
    start: 'Agregar a mi libreta',
    next: 'El hábito se agrega a tu Libreta y cada día que lo marcas cuenta aquí.',
  },
  check: {
    label: 'Comprobación',
    icon: SquareCheckBig,
    start: 'Empezar',
    next: 'Cuando lo logres, la marcas y dejas una foto o una nota.',
  },
}

export const doneCount = (chapter: Chapter, progress: Progress) =>
  chapter.bases.filter((base) => progress[base] === 'done').length

const DESIGN_STAGES = [
  'Leyendo tus metas',
  'Buscando qué tienen en común',
  'Ordenando tus capítulos',
  'Escribiendo el primero',
]
const STAGE_MS = 900

/** Espera simulada: en la app real, aquí la IA escribe la historia. */
export function Designing({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => (stage < DESIGN_STAGES.length ? setStage(stage + 1) : onDone()), STAGE_MS)
    return () => clearTimeout(timer)
  }, [stage, onDone])

  return (
    <main role="status" className="mx-auto flex h-dvh max-w-md flex-col items-center justify-center gap-8 px-8">
      <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.8 }}>
        <LogoMark className="size-24 drop-shadow-[0_0_24px_var(--color-signal)]" />
      </motion.div>
      <ol className="flex w-full flex-col gap-3">
        {DESIGN_STAGES.map((label, index) => (
          <li
            key={label}
            className={cn('flex items-center gap-3 transition-opacity duration-300', index > stage && 'opacity-35')}
          >
            <span
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full border',
                index < stage ? 'border-signal bg-signal text-on-signal' : 'border-white/15',
              )}
            >
              {index < stage && <Check aria-hidden className="size-4" strokeWidth={3} />}
            </span>
            {label}
          </li>
        ))}
      </ol>
    </main>
  )
}

/** Los capítulos como un camino: el actual abierto, los que siguen solo con su nombre. */
export function StoryPath(props: {
  chapters: Chapter[]
  current: number
  progress: Progress
  goals: Goal[]
  onChapter: () => void
  onGoal: (goal: Goal) => void
}) {
  const { chapters, current, progress } = props
  return (
    <>
      <ol className="flex flex-col">
        {chapters.map((chapter, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'locked'
          const Icon = state === 'done' ? Check : state === 'current' ? Play : Lock
          return (
            <li key={chapter.number} className="relative flex gap-3 pb-4">
              <span
                aria-hidden
                className={cn(
                  'absolute top-11 bottom-0 left-[1.3rem] w-0.5',
                  state === 'done' ? 'bg-signal' : 'bg-white/10',
                )}
              />
              <span
                className={cn(
                  'relative grid size-11 shrink-0 place-items-center rounded-full border-2',
                  state === 'done' && 'border-signal bg-signal text-on-signal',
                  state === 'current' && 'border-signal bg-void text-signal shadow-[0_0_22px_-6px_var(--color-signal)]',
                  state === 'locked' && 'border-white/10 bg-raised text-muted',
                )}
              >
                <Icon aria-hidden className="size-5" />
              </span>
              {state === 'current' ? (
                <button
                  type="button"
                  onClick={props.onChapter}
                  className={cn(cardSurface, 'min-w-0 flex-1 border-signal/50 p-4 text-left active:border-signal')}
                >
                  <span className="text-xs font-semibold text-signal">
                    {NAMES.chapter} {chapter.number}, en curso
                  </span>
                  <span className="block font-display text-xl font-semibold">{chapter.title}</span>
                  <span className="mt-1 mb-3 block text-sm text-muted">{chapter.summary}</span>
                  <ProgressBar
                    value={doneCount(chapter, progress)}
                    max={chapter.bases.length}
                    label={`Avance del capítulo ${chapter.number}`}
                  />
                  <span className="mt-2 block text-xs text-muted">
                    {doneCount(chapter, progress)} de {chapter.bases.length} bases
                  </span>
                </button>
              ) : (
                <div className="min-w-0 flex-1 py-1">
                  <p className="text-xs font-semibold text-muted">
                    {NAMES.chapter} {chapter.number}
                    {state === 'done' && ', completado'}
                  </p>
                  <p className={cn('font-display text-lg font-semibold', state === 'locked' && 'text-muted')}>
                    {chapter.title}
                  </p>
                  {state === 'locked' && <p className="text-sm text-muted">{chapter.summary}</p>}
                </div>
              )}
            </li>
          )
        })}
        <li className="ml-14 rounded-2xl border border-dashed border-white/15 p-3 text-sm text-muted">
          Lo que sigue se escribe según cómo te vaya.
        </li>
      </ol>
      <section className="mt-2 flex flex-col gap-2.5">
        <SectionLabel icon={Flag}>Tus metas</SectionLabel>
        {props.goals.map((goal) => (
          <button
            key={goal.id}
            type="button"
            onClick={() => props.onGoal(goal)}
            className={cn(cardSurface, 'min-h-14 rounded-2xl px-4 py-3 text-left active:border-signal/60')}
          >
            <span className="block font-medium">{goal.title}</span>
            <span className="block text-xs text-muted">{goal.when ?? 'Sin fecha'}</span>
          </button>
        ))}
      </section>
    </>
  )
}

/** Tres meses desde hoy: la fecha solo marca el ritmo. */
function targetDate(): string {
  const date = new Date()
  date.setMonth(date.getMonth() + 3)
  return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
}

export function ChapterScreen(props: {
  chapter: Chapter
  goals: Goal[]
  progress: Progress
  onProgress: (base: BaseId, state: 'started' | 'done') => void
  onClose: () => void
  onComplete: () => void
}) {
  const { chapter, goals, progress } = props
  const [open, setOpen] = useState<BaseId | null>(null)
  const done = doneCount(chapter, progress)
  const finished = done === chapter.bases.length
  useBack(open === null, props.onClose)
  useBack(open !== null, () => setOpen(null))

  return (
    <Screen title={chapter.title} eyebrow={`${NAMES.chapter} ${chapter.number}`} onClose={props.onClose}>
      <div className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-2">
        <p className="text-sm text-muted">{chapter.summary}</p>
        <div>
          <ProgressBar
            size="lg"
            value={done}
            max={chapter.bases.length}
            label="Avance del capítulo"
            text={`${done} de ${chapter.bases.length} bases`}
          />
          <p className="mt-2 text-xs text-muted">Fecha sugerida: {targetDate()}. Si se pasa, no pierdes nada.</p>
        </div>
        <ul className="flex flex-col gap-2.5">
          {chapter.bases.map((id) => {
            const base = BASES[id]
            const state = progress[id]
            const Icon = state === 'done' ? Check : KIND[base.kind].icon
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setOpen(id)}
                  className={cn(
                    cardSurface,
                    'flex w-full items-center gap-3 rounded-2xl p-4 text-left active:border-signal/60',
                    state === 'started' && 'border-signal/50',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-full',
                      state === 'done' ? 'bg-signal text-on-signal' : 'bg-signal/15 text-signal',
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{base.title}</span>
                    <span className="block text-xs text-muted">{base.proof}</span>
                  </span>
                  {state && <Badge tone="signal">{state === 'done' ? 'Cumplida' : 'En curso'}</Badge>}
                </button>
              </li>
            )
          })}
        </ul>
        {finished ? (
          <Button variant="primary" size="lg" onClick={props.onComplete}>
            <Crown aria-hidden />
            Completar capítulo
          </Button>
        ) : (
          <p className="text-center text-sm text-muted">Al cumplir todas se abre el siguiente capítulo.</p>
        )}
        {chapter.waiting.length > 0 && (
          <p className="rounded-2xl border border-dashed border-white/15 p-3 text-sm text-muted">
            En espera: {chapter.waiting.map((goal) => goal.title).join(', ')}. Entran más adelante, para no abrumarte.
          </p>
        )}
      </div>
      {open && (
        <BaseSheet
          base={open}
          goals={goals}
          state={progress[open]}
          onClose={() => setOpen(null)}
          onProgress={(state) => {
            props.onProgress(open, state)
            setOpen(null)
          }}
        />
      )}
    </Screen>
  )
}

function BaseSheet(props: {
  base: BaseId
  goals: Goal[]
  state: Progress[BaseId]
  onClose: () => void
  onProgress: (state: 'started' | 'done') => void
}) {
  const headingId = useId()
  const base = BASES[props.base]
  const kind = KIND[base.kind]
  return (
    <Sheet labelledBy={headingId} focusSheet onClose={props.onClose}>
      <div className="flex flex-col gap-4">
        <SheetTitle id={headingId}>{base.title}</SheetTitle>
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted">Cómo se cumple</dt>
            <dd>
              {kind.label}: {base.proof.toLowerCase()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Te acerca a</dt>
            <dd className="mt-1 flex flex-col gap-1">
              {goalsOf(props.base, props.goals).map((goal) => (
                <span key={goal.id}>{goal.title}</span>
              ))}
            </dd>
          </div>
        </dl>
        {props.state === 'done' ? (
          <p className="text-sm text-signal">Ya la cumpliste.</p>
        ) : (
          <>
            <p className="rounded-2xl bg-white/[0.05] p-3 text-sm text-muted">{kind.next}</p>
            {props.state === undefined && (
              <Button variant="primary" onClick={() => props.onProgress('started')}>
                {kind.start}
              </Button>
            )}
            <Button variant="dashed" onClick={() => props.onProgress('done')}>
              Maqueta: darla por cumplida
            </Button>
          </>
        )}
      </div>
    </Sheet>
  )
}

/** El camino de una meta: qué bases llevan a ella y a qué otras metas ayudan. */
export function GoalScreen(props: {
  goal: Goal
  goals: Goal[]
  chapters: Chapter[]
  progress: Progress
  onClose: () => void
}) {
  const { goal, chapters, progress } = props
  useBack(true, props.onClose)
  const steps = chapters
    .map((chapter) => ({ chapter, bases: chapter.bases.filter((base) => goal.path.flat().includes(base)) }))
    .filter(({ bases }) => bases.length > 0)
  const shared = props.goals.filter(
    (other) =>
      other.id !== goal.id && steps.some(({ bases }) => bases.some((base) => other.path.flat().includes(base))),
  )

  return (
    <Screen
      title={goal.title}
      eyebrow={!goal.when || goal.when === 'Sin fecha' ? 'Sin fecha' : `En ${goal.when}`}
      onClose={props.onClose}
    >
      <div className="mx-auto flex max-w-md flex-col gap-3 px-4 pt-2">
        <h2 className="font-display text-2xl leading-tight font-semibold text-balance">{goal.title}</h2>
        {goal.today && <p className="text-sm text-muted">Hoy: {goal.today}</p>}
        {goal.why && <p className="border-l-2 border-signal/60 pl-3 text-sm italic">{goal.why}</p>}
        <SectionLabel>El camino hasta aquí</SectionLabel>
        {steps.map(({ chapter, bases }, index) => (
          <div key={chapter.number} className="flex flex-col items-center gap-2">
            {index > 0 && <ArrowDown aria-hidden className="size-4 text-muted" />}
            <div className={cn(cardSurface, 'w-full rounded-2xl p-4')}>
              <p className="text-xs font-semibold text-signal">
                {NAMES.chapter} {chapter.number}: {chapter.title}
              </p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {bases.map((base) => (
                  <li key={base} className="flex items-center justify-between gap-2 text-sm">
                    {BASES[base].title}
                    {progress[base] === 'done' && <Check aria-label="Cumplida" className="size-4 text-signal" />}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
        {shared.length > 0 && (
          <div className={cn(cardSurface, 'rounded-2xl p-4')}>
            <p className="text-xs font-semibold text-info">Este camino también te acerca a</p>
            {shared.map((other) => (
              <p key={other.id} className="mt-1 text-sm">
                {other.title}
              </p>
            ))}
          </div>
        )}
        <p className="text-xs text-muted">
          El camino te acerca, pero no lo garantiza: hay cosas que no dependen solo de ti.
        </p>
      </div>
    </Screen>
  )
}

const SAME = 'Sí, siguen igual'
const CHANGE = 'Quiero cambiar algo'

export function ChapterDone(props: {
  chapter: Chapter
  next?: Chapter
  onContinue: () => void
  onChangeGoals: () => void
}) {
  const { chapter, next } = props
  const [answer, setAnswer] = useState<typeof SAME | typeof CHANGE | null>(null)
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5 pt-[calc(env(safe-area-inset-top)+3rem)] pb-[calc(env(safe-area-inset-bottom)+1rem)] text-center">
      <motion.span
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        className="mx-auto grid size-24 place-items-center rounded-[1.8rem] bg-ember text-void shadow-[0_0_50px_-6px_var(--color-ember)]"
      >
        <Crown aria-hidden className="size-12" />
      </motion.span>
      <div>
        <p className="font-semibold text-ember">
          {NAMES.chapter} {chapter.number} completado
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold">{chapter.title}</h1>
        <p className="mt-1 text-sm text-muted">Cumpliste {chapter.bases.length} bases que ya son tuyas.</p>
      </div>
      {next && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className={cn(cardSurface, 'flex items-center gap-3 border-ember/50 p-4 text-left')}
        >
          <LockOpen aria-hidden className="size-6 shrink-0 text-ember" />
          <div>
            <p className="text-xs text-muted">
              Se desbloquea el {NAMES.chapter.toLowerCase()} {next.number}
            </p>
            <p className="font-display text-lg font-semibold">{next.title}</p>
            <p className="text-sm text-muted">{next.summary}</p>
          </div>
        </motion.div>
      )}
      {next && (
        <div className="text-left">
          <p className="mb-2 text-sm font-medium">¿Siguen siendo estas tus metas?</p>
          <Chips
            label="Siguen siendo tus metas"
            options={[SAME, CHANGE] as const}
            value={answer}
            onChange={setAnswer}
          />
        </div>
      )}
      <Button
        variant="primary"
        size="lg"
        disabled={next !== undefined && answer === null}
        onClick={answer === CHANGE ? props.onChangeGoals : props.onContinue}
        className="mt-auto"
      >
        {!next
          ? 'Volver a mi historia'
          : answer === CHANGE
            ? 'Cambiar mis metas'
            : `Escribir el ${NAMES.chapter.toLowerCase()} ${next.number}`}
      </Button>
    </main>
  )
}
