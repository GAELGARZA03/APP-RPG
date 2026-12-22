/**
 * Maqueta de la app de lanzamiento: todo el recorrido, sin cuentas, sin IA y sin guardar nada (se borra al cerrar).
 * Se abre con `npm run maqueta` o en la app «RPG Lanzamiento». La app personal no incluye este código.
 */
import { App as CapacitorApp } from '@capacitor/app'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { runBack } from '../ui/backStack'
import { IDEAS, ideaTitle, type Area, type Goal, type Idea, type Version } from './goals'
import { GoalStep, IdeasStep, OrderStep, OwnGoalStep } from './GoalSteps'
import { Home, type HomeTab } from './Home'
import { EMPTY_PERSON, EmailStep, ModeStep, PersonStep, Welcome, type Person } from './Signup'
import { buildStory, type BaseId } from './story'
import { ChapterDone, ChapterScreen, Designing, GoalScreen, type Progress } from './StoryScreens'

type View =
  | {
      kind:
        'welcome' | 'email' | 'person' | 'mode' | 'ideas' | 'own' | 'order' | 'designing' | 'home' | 'chapter' | 'done'
    }
  | { kind: 'goal'; goal: Goal; isNew: boolean; from: 'ideas' | 'order' }
  | { kind: 'goalPath'; goal: Goal }

function goalFromIdea(idea: Idea, value = ''): Goal {
  return {
    id: crypto.randomUUID(),
    ideaId: idea.id,
    area: idea.area,
    title: ideaTitle(idea, value),
    value,
    today: '',
    when: null,
    why: '',
    path: idea.path,
  }
}

/** Metas de ejemplo para quien entra con «Ya tengo cuenta». */
function exampleGoals(): Goal[] {
  const make = (id: string, value: string, extra: Partial<Goal>) => ({
    ...goalFromIdea(
      IDEAS.find((idea) => idea.id === id)!,
      value,
    ),
    ...extra,
  })
  return [
    make('earn', '60,000', { today: 'gano 12,000', when: '3 años', why: 'Para vivir por mi cuenta' }),
    make('train', '4', { today: 'voy a veces', when: '1 año' }),
    make('buy', 'un Ferrari', { when: 'Sin fecha' }),
  ]
}

export function LaunchApp() {
  const [view, setView] = useState<View>({ kind: 'welcome' })
  const [person, setPerson] = useState<Person>(EMPTY_PERSON)
  const [goals, setGoals] = useState<Goal[]>([])
  const [area, setArea] = useState<Area>('money')
  const [tab, setTab] = useState<HomeTab>('today')
  /** Las metas con las que se armó la historia: cambiar la lista no la toca hasta volver a armarla. */
  const [storyGoals, setStoryGoals] = useState<Goal[]>([])
  const [current, setCurrent] = useState(0)
  const [progress, setProgress] = useState<Progress>({})
  const chapters = useMemo(() => buildStory(storyGoals), [storyGoals])
  const chapter = chapters.at(current)

  useEffect(() => {
    const listener = CapacitorApp.addListener('backButton', () => {
      if (!runBack()) void CapacitorApp.exitApp()
    })
    return () => void listener.then((handle) => handle.remove())
  }, [])

  useEffect(() => {
    // En Chrome nuevo `scrollTo` devuelve una promesa: no debe salir del efecto.
    window.scrollTo(0, 0)
  }, [view.kind, tab])

  const go = (kind: Exclude<View['kind'], 'goal' | 'goalPath'>) => setView({ kind })
  const openHome = useCallback(() => setView({ kind: 'home' }), [])

  function restart() {
    setPerson(EMPTY_PERSON)
    setGoals([])
    setStoryGoals([])
    setProgress({})
    setCurrent(0)
    setTab('today')
    setArea('money')
    go('welcome')
  }

  function saveGoal(goal: Goal) {
    const exists = goals.some(({ id }) => id === goal.id)
    setGoals(exists ? goals.map((other) => (other.id === goal.id ? goal : other)) : [...goals, goal])
    setArea(goal.area)
  }

  function openOwn(version: Version) {
    const goal: Goal = {
      id: crypto.randomUUID(),
      ideaId: null,
      area: version.area,
      title: version.title,
      value: '',
      today: '',
      when: null,
      why: '',
      path: version.path,
    }
    setView({ kind: 'goal', goal, isNew: true, from: 'ideas' })
  }

  function designStory() {
    setStoryGoals(goals)
    go('designing')
  }

  switch (view.kind) {
    case 'welcome':
      return (
        <Welcome
          onProvider={() => go('person')}
          onEmail={() => go('email')}
          onReturning={() => {
            const example = exampleGoals()
            setPerson({ ...EMPTY_PERSON, name: 'Alex' })
            setGoals(example)
            setStoryGoals(example)
            openHome()
          }}
        />
      )
    case 'email':
      return <EmailStep onBack={() => go('welcome')} onDone={() => go('person')} />
    case 'person':
      return <PersonStep person={person} onChange={setPerson} onBack={() => go('welcome')} onDone={() => go('mode')} />
    case 'mode':
      return <ModeStep onBack={() => go('person')} onStory={() => go('ideas')} onFree={openHome} />
    case 'ideas':
      return (
        <IdeasStep
          goals={goals}
          area={area}
          onArea={setArea}
          onIdea={(idea) => setView({ kind: 'goal', goal: goalFromIdea(idea), isNew: true, from: 'ideas' })}
          onOpen={(goal) => setView({ kind: 'goal', goal, isNew: false, from: 'ideas' })}
          onOwn={() => go('own')}
          onBack={() => (storyGoals.length > 0 ? openHome() : go('mode'))}
          onDone={() => go('order')}
        />
      )
    case 'own':
      return <OwnGoalStep onBack={() => go('ideas')} onDone={openOwn} />
    case 'goal':
      return (
        <GoalStep
          key={view.goal.id}
          goal={view.goal}
          isNew={view.isNew}
          onBack={() => go(view.from)}
          onSave={(goal) => {
            saveGoal(goal)
            go(view.from)
          }}
          onRemove={() => {
            setGoals(goals.filter(({ id }) => id !== view.goal.id))
            go(view.from)
          }}
        />
      )
    case 'order':
      return (
        <OrderStep
          goals={goals}
          onChange={setGoals}
          onOpen={(goal) => setView({ kind: 'goal', goal, isNew: false, from: 'order' })}
          onAdd={() => go('ideas')}
          onBack={() => go('ideas')}
          onDone={designStory}
        />
      )
    case 'designing':
      return (
        <Designing
          onDone={() => {
            setTab('story')
            openHome()
          }}
        />
      )
    case 'done':
      return (
        <ChapterDone
          chapter={chapters[current]}
          next={chapters.at(current + 1)}
          onContinue={() => {
            setCurrent(current + 1)
            setTab('story')
            openHome()
          }}
          onChangeGoals={() => {
            setCurrent(current + 1)
            go('order')
          }}
        />
      )
    default:
      return (
        <>
          <Home
            name={person.name.trim() || 'jugador'}
            tab={tab}
            onTab={setTab}
            chapters={storyGoals.length > 0 ? chapters : []}
            current={current}
            progress={progress}
            goals={storyGoals}
            onChapter={() => go('chapter')}
            onGoal={(goal) => setView({ kind: 'goalPath', goal })}
            onStartStory={() => go('ideas')}
            onRestart={restart}
          />
          {view.kind === 'chapter' && chapter && (
            <ChapterScreen
              chapter={chapter}
              goals={storyGoals}
              progress={progress}
              onProgress={(base: BaseId, state) => setProgress({ ...progress, [base]: state })}
              onClose={openHome}
              onComplete={() => go('done')}
            />
          )}
          {view.kind === 'goalPath' && (
            <GoalScreen
              goal={view.goal}
              goals={storyGoals}
              chapters={chapters}
              progress={progress}
              onClose={openHome}
            />
          )}
        </>
      )
  }
}
