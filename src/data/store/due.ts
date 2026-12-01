// Fechas límite de las misiones (sueltas o de campaña): las que están por vencer, ordenadas por prioridad.
import { addDays, type GameDay } from '../../game/gameDay'
import { campaignState, isResolved, questXp } from '../../game/rules'
import type { GameDatabase, QuestDue, SideQuest } from '../db'
import { formatClock } from './habitStats'

/** Una misión aparece en Hoy cuando faltan 2 días o menos para su fecha (o ya venció). */
export const DUE_SOON_DAYS = 2

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']

export function daysBetween(from: GameDay, to: GameDay): number {
  const toTime = (day: GameDay) => {
    const [year, month, date] = day.split('-').map(Number)
    return Date.UTC(year, month - 1, date)
  }
  return Math.round((toTime(to) - toTime(from)) / 86_400_000)
}

/**
 * Momento exacto en que vence. Sin hora, al terminar ese día (23:59). Una hora antes de las 4:00 a. m.
 * pertenece al mismo día de juego, así que cae en la madrugada siguiente.
 */
export function dueMoment(due: QuestDue): Date {
  const [year, month, date] = due.day.split('-').map(Number)
  if (!due.time) return new Date(year, month - 1, date, 23, 59)
  const [hour, minute] = due.time.split(':').map(Number)
  return new Date(year, month - 1, date + (hour < 4 ? 1 : 0), hour, minute)
}

function minutesOf(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

/** «Hoy · 6:00 p. m.», «Mañana», «vie 28 nov», «Venció ayer»… */
export function dueLabel(due: QuestDue, today: GameDay): string {
  const days = daysBetween(today, due.day)
  const time = due.time ? ` · ${formatClock(minutesOf(due.time))}` : ''
  if (days < 0) return days === -1 ? 'Venció ayer' : `Venció hace ${-days} días`
  if (days === 0) return `Hoy${time}`
  if (days === 1) return `Mañana${time}`
  const [year, month, date] = due.day.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(year, month - 1, date).getDay()]
  return `${weekday} ${date} ${MONTHS[month - 1]}${time}`
}

/**
 * Prioridad: lo que vence antes va primero, y una misión más difícil sube como si tuviera 8 horas menos por cada
 * nivel de dificultad (necesita más tiempo para hacerse). Menor número = más arriba.
 */
export function duePriority(quest: Pick<SideQuest, 'difficulty' | 'due'>, now: Date): number {
  const hoursLeft = (dueMoment(quest.due!).getTime() - now.getTime()) / 3_600_000
  return hoursLeft - quest.difficulty * 8
}

/** Misiones sin terminar con fecha límite cercana o vencida, de la más urgente a la menos. */
export async function getDueQuests(db: GameDatabase, today: GameDay, now = new Date()) {
  return db.transaction('r', db.sideQuests, db.campaigns, async () => {
    const quests = (await db.sideQuests.toArray()).filter(
      (quest) => quest.due && !isResolved(quest) && quest.due.day <= addDays(today, DUE_SOON_DAYS),
    )
    const campaigns = new Map((await db.campaigns.toArray()).map((campaign) => [campaign.id, campaign]))
    const locks = new Map<string, boolean>()
    for (const campaign of campaigns.values()) {
      const campaignQuests = await db.sideQuests.where('campaignId').equals(campaign.id).toArray()
      const state = campaignState(campaign.acts, campaignQuests)
      for (const quest of campaignQuests) locks.set(quest.id, Boolean(state.locks.get(quest.id)))
    }
    return quests
      .filter((quest) => !locks.get(quest.id))
      .map((quest) => ({
        quest,
        campaign: quest.campaignId ? (campaigns.get(quest.campaignId)?.title ?? null) : null,
        label: dueLabel(quest.due!, today),
        overdue: dueMoment(quest.due!) < now,
        xp: questXp(quest),
        priority: duePriority(quest, now),
      }))
      .sort((a, b) => a.priority - b.priority)
  })
}

export type DueQuest = Awaited<ReturnType<typeof getDueQuests>>[number]
