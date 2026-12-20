// HUD y semana: nivel, XP y racha que se muestran arriba en Hoy.
import { type GameDay, addDays } from '../../game/gameDay'
import { levelProgress, nextBonusDays, nextStreak, streakBonusPercent } from '../../game/rules'
import type { GameDatabase } from '../db'
import { bonusDaysOf, gameTables, outcomeOf, projectPlayer } from './shared'

export async function getHud(db: GameDatabase, today: GameDay) {
  return db.transaction('r', gameTables(db), async () => {
    const player = await projectPlayer(db, today)
    const events = await db.xpEvents.toArray()
    const completedToday = new Set(events.filter((event) => event.day === today).map((event) => event.taskId))
    // Hoy ya cuenta para la racha en cuanto se gana XP con cualquier cosa.
    const todayFulfilled = outcomeOf(completedToday) === 'fulfilled'
    const totalXp = events.reduce((sum, event) => sum + event.xp, 0)

    return {
      ...levelProgress(totalXp),
      totalXp,
      completedTasks: events.length,
      streak: player.streak + (todayFulfilled ? 1 : 0),
      streakBonusPercent: streakBonusPercent(bonusDaysOf(player)),
      todayFulfilled,
    }
  })
}

export type Hud = Awaited<ReturnType<typeof getHud>>

const WEEK_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const WEEK_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

/**
 * done/missed = día cerrado con o sin avance; late = solo hábitos marcados después (cuenta para la racha, sin XP);
 * today-done = hoy ya hay avance.
 */
export type WeekDayStatus = 'done' | 'late' | 'missed' | 'today' | 'today-done' | 'future'

/** Semana actual (lunes a domingo) con el resultado de cada día. */
export async function getWeek(db: GameDatabase, today: GameDay) {
  return db.transaction('r', db.xpEvents, db.habitLogs, async () => {
    const [year, month, date] = today.split('-').map(Number)
    const weekday = new Date(Date.UTC(year, month - 1, date)).getUTCDay()
    const monday = addDays(today, -((weekday + 6) % 7))
    const events = await db.xpEvents.where('day').between(monday, addDays(monday, 7)).toArray()
    // Igual que la racha: un hábito marcado después (sin XP) también cuenta.
    const logged = new Set(
      (await db.habitLogs.where('day').between(monday, addDays(monday, 7)).toArray())
        .filter((log) => log.state === 'done' || log.state === 'half')
        .map((log) => log.day),
    )

    const completedByDay = new Map<GameDay, Set<string>>()
    for (const event of events) {
      const completed = completedByDay.get(event.day) ?? new Set<string>()
      completed.add(event.taskId)
      completedByDay.set(event.day, completed)
    }

    return WEEK_LABELS.map((label, index) => {
      const day = addDays(monday, index)
      const outcome = outcomeOf(completedByDay.get(day))
      let status: WeekDayStatus
      if (day > today) status = 'future'
      else if (day === today) status = outcome === 'fulfilled' || logged.has(day) ? 'today-done' : 'today'
      else if (outcome === 'fulfilled') status = 'done'
      else status = logged.has(day) ? 'late' : 'missed'
      return { day, label, name: WEEK_NAMES[index], status }
    })
  })
}

export type WeekDay = Awaited<ReturnType<typeof getWeek>>[number]

export interface StreakDay {
  day: GameDay
  /** xp: avance con XP · late: solo hábitos marcados después (cuenta, sin XP) · none: sin nada · future: aún no llega. */
  status: 'xp' | 'late' | 'none' | 'future'
  /** Racha al terminar ese día. */
  streak: number
  /** Bono de XP que aplicaba ese día (el de hoy se calcula con los días hasta ayer). */
  bonusPercent: number
}

/**
 * Historial de la racha y del bono, día por día, con la misma regla que `projectPlayer`. Sirve para el calendario de
 * «Tu racha» y para ver de dónde sale el bono de hoy.
 */
export async function getStreakHistory(db: GameDatabase, today: GameDay) {
  return db.transaction('r', db.xpEvents, db.habitLogs, async () => {
    const xpDays = new Set((await db.xpEvents.toArray()).map((event) => event.day))
    const active = new Set(xpDays)
    for (const log of await db.habitLogs.toArray())
      if (log.state === 'done' || log.state === 'half') active.add(log.day)

    const days = new Map<GameDay, StreakDay>()
    const first = [...active].sort()[0] ?? today
    let streak = 0
    let bonusDays = 0
    for (let day = first; day <= today; day = addDays(day, 1)) {
      const bonusPercent = streakBonusPercent(bonusDays)
      const done = active.has(day)
      // Hoy todavía no cierra: si no hay avance, no rompe nada.
      if (day < today || done) {
        const outcome = done ? 'fulfilled' : 'failed'
        streak = nextStreak(streak, outcome)
        bonusDays = nextBonusDays(bonusDays, outcome)
      }
      days.set(day, {
        day,
        status: done ? (xpDays.has(day) ? 'xp' : 'late') : 'none',
        streak,
        bonusPercent,
      })
    }
    return { first, days, streak, bonusPercent: days.get(today)?.bonusPercent ?? 0 }
  })
}

export type StreakHistory = Awaited<ReturnType<typeof getStreakHistory>>
