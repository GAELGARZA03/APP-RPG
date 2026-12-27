import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCheck, NotebookTabs, Plus } from 'lucide-react'
import { db } from '../data/appDb'
import type { ProfileSettings } from '../data/db'
import {
  completeHabit,
  getTodayHabits,
  getWallet,
  getWeek,
  undoHabit,
  type Hud,
  type Outcome,
  type TaskRef,
  type TodayHabit,
} from '../data/gameStore'
import type { GameDay } from '../game/gameDay'
import { useDoneLast } from './celebrate/useDoneLast'
import { DailyCard } from './DailyCard'
import { DueCard } from './DueCard'
import { HudCard, StreakCard } from './HudCard'
import { Badge } from './kit/Badge'
import { Button } from './kit/Button'
import { Card } from './kit/Card'
import { TaskRow } from './kit/TaskRow'
import { MemoryCard } from './MemoryCard'
import { ReviewCard } from './review/ReviewCard'
import { SleepCard } from './sleep/SleepCard'

export function TodayTab(props: {
  today: GameDay
  hud: Hud
  title: string
  profile: ProfileSettings | undefined
  onProfile: () => void
  onCreate: () => void
  onNotebook: () => void
  onShop: () => void
  onOpenDiary: (day: GameDay) => void
  onReview: (weekStart: GameDay) => void
  onOpen: (ref: TaskRef) => void
  onStreakInfo: () => void
  onOutcome: (outcome: Outcome, ref: TaskRef, fromDetail: boolean) => void
}) {
  const { today, hud, title, profile, onProfile, onCreate, onOpen, onStreakInfo, onOutcome } = props
  const habits = useLiveQuery(() => getTodayHabits(db, today), [today])
  const week = useLiveQuery(() => getWeek(db, today), [today])
  const wallet = useLiveQuery(() => getWallet(db), [])
  // Los hábitos hechos bajan al final de la lista.
  const ordered = useDoneLast(habits, (habit) => habit.doneToday)

  async function toggle(habit: TodayHabit) {
    if (habit.doneToday) await undoHabit(db, habit.id)
    else {
      const xp = await completeHabit(db, habit.id)
      onOutcome({ ok: xp !== null, xp: xp ?? 0 }, { kind: 'habit', id: habit.id }, false)
    }
  }

  const doneCount = habits?.filter((habit) => habit.doneToday).length ?? 0

  return (
    <>
      <HudCard
        hud={hud}
        title={title}
        profile={profile}
        gold={wallet?.balance}
        onOpen={onProfile}
        onShop={props.onShop}
      />
      <StreakCard hud={hud} week={week} onInfo={onStreakInfo} />
      <SleepCard today={today} />
      <DueCard today={today} onOpen={onOpen} onOutcome={onOutcome} />
      <DailyCard today={today} onOpen={onOpen} onOutcome={onOutcome} />
      <ReviewCard today={today} onOpen={props.onReview} />
      <MemoryCard today={today} onOpen={props.onOpenDiary} />

      <Card
        label="Hábitos de hoy"
        icon={NotebookTabs}
        action={
          habits && habits.length > 0 ? (
            doneCount === habits.length ? (
              <Badge tone="signal">
                <CheckCheck aria-hidden />
                Todos hechos
              </Badge>
            ) : (
              <Badge>
                {doneCount} / {habits.length}
              </Badge>
            )
          ) : undefined
        }
      >
        {habits && habits.length === 0 && (
          <p className="mb-3 text-sm text-muted">
            Hoy no te toca ningún hábito. Agrégalos o revisa tu mes en la libreta.
          </p>
        )}
        <ul className="mb-3 flex flex-col gap-2">
          {ordered?.map((habit) => (
            <TaskRow
              key={habit.id}
              layoutId={`task-${habit.id}`}
              title={`${habit.emoji ? `${habit.emoji} ` : ''}${habit.title}${habit.week ? ` · ${habit.week.done}/${habit.week.times} esta semana` : ''}`}
              difficulty={habit.difficulty}
              xp={habit.state === 'half' ? Math.round(habit.xp / 2) : habit.xp}
              done={habit.doneToday}
              stepCount={habit.steps?.length ?? 0}
              stepsDone={habit.stepsDoneToday}
              subtitle={habit.anchor ? `Después de ${habit.anchor}` : undefined}
              onToggle={() => void toggle(habit)}
              onOpen={() => onOpen({ kind: 'habit', id: habit.id })}
            />
          ))}
        </ul>
        <div className="flex gap-2">
          <Button variant="outline" onClick={props.onNotebook} className="flex-1">
            <NotebookTabs aria-hidden />
            Ver libreta
          </Button>
          <Button variant="dashed" onClick={onCreate} className="flex-1">
            <Plus aria-hidden />
            Nuevo hábito
          </Button>
        </div>
      </Card>
    </>
  )
}
