// Paso final del generador: vista previa editable del diseño antes de crear la campaña.
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Clock, Flag, Hourglass, Lock, Network, RotateCcw, Skull, Target } from 'lucide-react'
import { db } from '../../data/appDb'
import { getWorkload, WEEKLY_HOURS_LIMIT } from '../../data/gameStore'
import { Badge } from '../kit/Badge'
import { Button } from '../kit/Button'
import { SectionLabel } from '../kit/Card'
import { cn } from '../kit/cn'
import { DifficultyPips, Field, Input, Switch } from '../kit/controls'
import { MissionEditor } from './MissionEditor'
import { chosen, type Draft, type DraftItem } from './draft'

export function PreviewStep(props: {
  draft: Draft
  onChange: (update: (draft: Draft) => Draft) => void
  saving: boolean
  onRedo: () => void
  onAccept: () => void
}) {
  const { draft, onChange } = props

  const changeItem = (list: 'missions' | 'habits', key: number) => (changes: Partial<DraftItem>) =>
    onChange((current) => ({
      ...current,
      [list]: current[list].map((item) => (item.key === key ? { ...item, ...changes } : item)),
    }))

  return (
    <>
      <p className="text-sm text-muted">Revisa y edita antes de aceptar. Desmarca lo que no quieras.</p>
      <Field label="Campaña">
        <Input
          value={draft.campaign}
          onChange={(event) => onChange((current) => ({ ...current, campaign: event.target.value }))}
          maxLength={80}
          className="font-display font-semibold"
        />
      </Field>

      <section
        aria-label="Análisis"
        className="flex flex-col gap-2.5 rounded-2xl border border-info/25 bg-info/[0.06] p-3.5 text-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <SectionLabel icon={Target}>Análisis</SectionLabel>
          {draft.design.analysis.duration && (
            <Badge tone="info">
              <Clock aria-hidden />
              {draft.design.analysis.duration}
            </Badge>
          )}
        </div>
        {draft.design.analysis.diagnosis && (
          <p className="leading-relaxed text-ink/90">{draft.design.analysis.diagnosis}</p>
        )}
        {draft.design.analysis.successCriteria && (
          <p className="leading-relaxed">
            <span className="block text-xs font-semibold text-signal">Cómo sabrás que lo lograste</span>
            {draft.design.analysis.successCriteria}
          </p>
        )}
        {draft.design.analysis.obstacles.length > 0 && (
          <div>
            <span className="block text-xs font-semibold text-ember">Obstáculos probables</span>
            <ul className="mt-1 flex flex-col gap-1.5">
              {draft.design.analysis.obstacles.map((item) => (
                <li key={item.obstacle} className="leading-snug">
                  {item.obstacle}
                  <span className="text-muted"> → {item.solution}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <WorkloadNotice newHours={draft.design.analysis.hoursPerWeek ?? 0} />

      <section aria-label="Fases" className="flex flex-col gap-2">
        <SectionLabel icon={Flag}>El camino · {draft.design.acts.length} fases</SectionLabel>
        <ol className="flex flex-col gap-2">
          {draft.design.acts.map((act, index) => (
            <li
              key={`${index}-${act.title}`}
              className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-void/50 p-3"
            >
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full font-display text-sm font-bold',
                  index === 0 ? 'bg-signal text-on-signal' : 'bg-white/[0.06] text-muted',
                )}
              >
                {index === 0 ? index + 1 : <Lock aria-hidden className="size-3.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center justify-between gap-2 font-display font-semibold">
                  <span className="min-w-0 truncate">
                    Fase {index + 1}: {act.title}
                  </span>
                  <DifficultyPips value={act.difficulty} />
                </p>
                <p className="mt-0.5 text-sm leading-snug text-muted">{act.goal}</p>
                {index > 0 && (
                  <p className="mt-1 text-xs text-muted/80">Sus misiones se generan al llegar, según cómo te vaya.</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-label="Evidencia"
        className={cn(
          'flex items-start gap-3 rounded-2xl border p-3.5 text-sm leading-snug',
          draft.askEvidence ? 'border-signal/40 bg-signal/[0.07]' : 'border-white/[0.08] bg-void/40',
        )}
      >
        <Camera aria-hidden className={cn('mt-0.5 size-5 shrink-0', draft.askEvidence ? 'text-signal' : 'text-muted')} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-semibold">¿Quieres comprobar que cumples?</p>
          <p className="text-muted">
            {draft.askEvidence
              ? 'Las misiones no se completan hasta que subas una foto o un video. Apágalo en las que no quieras; en las siguientes fases, la IA elige cuáles se pueden demostrar.'
              : 'Para cumplir mejor, cada misión puede pedirte una foto o un video antes de completarse. Lo puedes cambiar después.'}
          </p>
        </div>
        <Switch
          checked={draft.askEvidence}
          onChange={(askEvidence) => onChange((current) => ({ ...current, askEvidence }))}
          label="Pedir foto o video para completar las misiones"
        />
      </section>

      <section aria-label="Misiones de la Fase 1" className="flex flex-col gap-2">
        <SectionLabel>Misiones de la Fase 1 · {chosen(draft.missions).length}</SectionLabel>
        {draft.missions.map((item) => (
          <MissionEditor
            key={item.key}
            item={item}
            askEvidence={draft.askEvidence}
            onChange={changeItem('missions', item.key)}
          />
        ))}
      </section>

      <section aria-label="Misión jefe" className="flex flex-col gap-2">
        <SectionLabel icon={Skull}>Misión jefe · al final de la Fase {draft.design.acts.length}</SectionLabel>
        <MissionEditor
          item={draft.boss}
          boss
          optional={false}
          askEvidence={draft.askEvidence}
          onChange={(changes) => onChange((current) => ({ ...current, boss: { ...current.boss, ...changes } }))}
        />
        <p className="text-xs text-muted">
          Da el doble de XP y pide una foto o {draft.askEvidence && draft.boss.proof !== false ? 'un video' : 'una nota'}{' '}
          como evidencia.
        </p>
      </section>

      {draft.design.skills.leaves.length > 0 && (
        <section aria-label="Habilidades" className="flex flex-col gap-2">
          <SectionLabel icon={Network}>Habilidades que crecerán</SectionLabel>
          <p className="text-sm text-muted">
            {[draft.design.skills.area, draft.design.skills.branch].filter(Boolean).join(' › ')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {draft.design.skills.leaves.map((leaf) => (
              <Badge key={leaf} tone="signal" className="px-2.5 py-1 text-xs">
                {leaf}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {draft.habits.length > 0 && (
        <section aria-label="Hábitos sugeridos" className="flex flex-col gap-2">
          <SectionLabel>Hábitos sugeridos</SectionLabel>
          {draft.habits.map((item) => (
            <MissionEditor key={item.key} item={item} onChange={changeItem('habits', item.key)} />
          ))}
          <p className="text-xs text-muted">Si los marcas, se agregan a tu libreta como hábitos diarios.</p>
        </section>
      )}

      <div className="sticky bottom-0 -mx-5 flex gap-2 border-t border-white/[0.06] bg-panel/95 px-5 pt-3 pb-1 backdrop-blur">
        <Button onClick={props.onRedo} className="flex-1 px-3">
          <RotateCcw aria-hidden />
          Rehacer
        </Button>
        <Button
          variant="primary"
          onClick={props.onAccept}
          disabled={props.saving || !draft.campaign.trim() || chosen(draft.missions).length === 0}
          className="flex-[2]"
        >
          Crear campaña
        </Button>
      </div>
    </>
  )
}

/**
 * Cuántas horas por semana ya piden tus otras campañas y cuántas sumaría esta. Si el total pasa de
 * ~10 horas, avisa antes de crearla (se puede crear igual).
 */
function WorkloadNotice({ newHours }: { newHours: number }) {
  const workload = useLiveQuery(() => getWorkload(db), [])
  if (!workload || (!newHours && workload.total === 0)) return null
  const total = Math.round((workload.total + newHours) * 10) / 10
  const heavy = total > WEEKLY_HOURS_LIMIT
  const others = workload.campaigns.length
  return (
    <section
      aria-label="Tu tiempo por semana"
      className={cn(
        'flex gap-3 rounded-2xl border p-3.5 text-sm leading-snug',
        heavy ? 'border-ember/50 bg-ember/[0.07]' : 'border-white/[0.08] bg-void/40',
      )}
    >
      <Hourglass aria-hidden className={cn('mt-0.5 size-5 shrink-0', heavy ? 'text-ember' : 'text-muted')} />
      <div className="flex flex-col gap-1">
        <p className="font-semibold">
          {newHours > 0 ? `Esta campaña pide unas ${newHours} h por semana.` : 'Tu tiempo por semana'}
        </p>
        {others > 0 && (
          <p className="text-muted">
            Ya tienes {others} {others === 1 ? 'campaña activa' : 'campañas activas'}
            {workload.total > 0 ? ` con unas ${workload.total} h por semana` : ''}
            {newHours > 0 ? `: en total serían unas ${total} h.` : '.'}
          </p>
        )}
        {heavy && (
          <p className="text-ember">
            Es bastante tiempo. ¿Te alcanza? Puedes crearla igual, terminar otra primero o pedirla más ligera con
            «Rehacer».
          </p>
        )}
      </div>
    </section>
  )
}
