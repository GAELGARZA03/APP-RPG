// La app después del inicio, con las mismas cuatro pestañas de hoy. Solo Hoy e Historia tienen contenido.
import {
  ChevronRight,
  Compass,
  Map as MapIcon,
  NotebookPen,
  NotebookTabs,
  RotateCcw,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/kit/Button'
import { Card, cardSurface } from '../ui/kit/Card'
import { cn } from '../ui/kit/cn'
import { CheckButton, ProgressBar } from '../ui/kit/controls'
import type { Goal } from './goals'
import { NAMES } from './names'
import { BASES, type BaseId, type Chapter } from './story'
import { doneCount, StoryPath, type Progress } from './StoryScreens'

export type HomeTab = 'today' | 'story' | 'notebook' | 'journal'

const TABS: Array<{ id: HomeTab; label: string; icon: LucideIcon }> = [
  { id: 'today', label: 'Hoy', icon: Sun },
  { id: 'story', label: NAMES.storyTab, icon: MapIcon },
  { id: 'notebook', label: 'Libreta', icon: NotebookTabs },
  { id: 'journal', label: 'Bitácora', icon: NotebookPen },
]

export function Home(props: {
  name: string
  tab: HomeTab
  onTab: (tab: HomeTab) => void
  chapters: Chapter[]
  current: number
  progress: Progress
  goals: Goal[]
  onChapter: () => void
  onGoal: (goal: Goal) => void
  onStartStory: () => void
  onRestart: () => void
}) {
  const { tab, chapters, current, progress } = props
  // Al terminar el último capítulo de la maqueta ya no hay uno en curso.
  const chapter = chapters.at(current)
  const hasStory = props.goals.length > 0

  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-28">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-semibold">
          {tab === 'today' ? `Hola, ${props.name}` : TABS.find(({ id }) => id === tab)?.label}
        </h1>
        <Button variant="ghost" size="sm" onClick={props.onRestart}>
          <RotateCcw aria-hidden />
          Reiniciar
        </Button>
      </header>

      <main className="flex flex-col gap-4">
        {tab === 'today' &&
          (chapter ? (
            <Today key={chapter.number} chapter={chapter} progress={progress} onChapter={props.onChapter} />
          ) : hasStory ? (
            <Card>Terminaste los capítulos de la maqueta. En la app real, aquí se escribiría el siguiente.</Card>
          ) : (
            <NoStory onStartStory={props.onStartStory} />
          ))}
        {tab === 'story' && (
          <StoryTab hasStory={hasStory} onStartStory={props.onStartStory}>
            <StoryPath
              chapters={chapters}
              current={current}
              progress={progress}
              goals={props.goals}
              onChapter={props.onChapter}
              onGoal={props.onGoal}
            />
          </StoryTab>
        )}
        {(tab === 'notebook' || tab === 'journal') && (
          <Card>
            <p className="text-sm text-muted">Esta parte queda como en tu app de hoy, así que no está en la maqueta.</p>
          </Card>
        )}
      </main>

      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-white/[0.06] bg-void/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => props.onTab(id)}
              className={cn(
                'flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold tracking-wide transition-colors',
                tab === id ? 'text-signal' : 'text-muted',
              )}
            >
              <span
                className={cn(
                  'grid h-8 w-14 place-items-center rounded-full',
                  tab === id && 'bg-signal/15 ring-1 ring-signal/30',
                )}
              >
                <Icon aria-hidden className="size-5" />
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

const MAX_TODAY = 3

function Today({ chapter, progress, onChapter }: { chapter: Chapter; progress: Progress; onChapter: () => void }) {
  const [checked, setChecked] = useState<BaseId[]>([])
  const done = doneCount(chapter, progress)
  const pending = chapter.bases.filter((base) => progress[base] !== 'done').slice(0, MAX_TODAY)

  return (
    <>
      <button
        type="button"
        onClick={onChapter}
        className={cn(cardSurface, 'border-signal/40 p-4 text-left active:border-signal')}
      >
        <span className="flex items-center justify-between gap-2">
          <span>
            <span className="block text-xs font-semibold text-signal">
              {NAMES.chapter} {chapter.number}
            </span>
            <span className="block font-display text-xl font-semibold">{chapter.title}</span>
          </span>
          <ChevronRight aria-hidden className="size-5 text-muted" />
        </span>
        <span className="mt-3 block">
          <ProgressBar
            size="lg"
            value={done}
            max={chapter.bases.length}
            label="Avance del capítulo"
            text={`${done} de ${chapter.bases.length} bases`}
          />
        </span>
      </button>
      <Card label="Para avanzar hoy" icon={Sun}>
        {pending.length === 0 ? (
          <p className="text-sm text-muted">Ya cumpliste todas las bases. Abre el capítulo para completarlo.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {pending.map((id) => (
              <li
                key={id}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-void/40 p-2.5 pl-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{BASES[id].today}</span>
                  <span className="block text-xs text-muted">{BASES[id].title}</span>
                </span>
                <CheckButton
                  checked={checked.includes(id)}
                  label={BASES[id].today}
                  onToggle={() =>
                    setChecked(checked.includes(id) ? checked.filter((other) => other !== id) : [...checked, id])
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}

function StoryTab(props: { hasStory: boolean; onStartStory: () => void; children: React.ReactNode }) {
  const [view, setView] = useState<'story' | 'free'>(props.hasStory ? 'story' : 'free')
  return (
    <>
      <div role="tablist" aria-label="Modo" className="grid grid-cols-2 gap-1 rounded-full bg-raised p-1">
        {(['story', 'free'] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={cn(
              'min-h-11 rounded-full text-sm font-semibold transition-colors',
              view === id ? 'bg-signal text-on-signal' : 'text-muted',
            )}
          >
            {id === 'story' ? NAMES.storyTab : NAMES.free}
          </button>
        ))}
      </div>
      {view === 'story' ? (
        props.hasStory ? (
          props.children
        ) : (
          <NoStory onStartStory={props.onStartStory} />
        )
      ) : (
        <FreeWorld />
      )}
    </>
  )
}

function NoStory({ onStartStory }: { onStartStory: () => void }) {
  return (
    <Card label={NAMES.story} icon={MapIcon}>
      <p className="mb-4 text-sm text-muted">Dinos qué quieres lograr y armamos tu camino por capítulos.</p>
      <Button variant="primary" className="w-full" onClick={onStartStory}>
        Elegir mis metas
      </Button>
    </Card>
  )
}

function FreeWorld() {
  return (
    <Card label={NAMES.free} icon={Compass}>
      <p className="text-sm text-muted">
        Aquí van tus campañas propias, hobbies y Side Quests sueltas, como en tu app de hoy. No cuentan para el
        capítulo, pero sí dan XP.
      </p>
    </Card>
  )
}
