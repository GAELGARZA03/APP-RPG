// Tipos, constantes y piezas internas que comparten todas las áreas del juego.
import { type GameDay, addDays, weekdayOf } from '../../game/gameDay'
import { type DayOutcome, type Difficulty, isScheduledWeekday, nextBonusDays, nextStreak } from '../../game/rules'
import type { Campaign, Habit, Evidence, GameDatabase, Player, SideQuest, Skill, TaskDetail } from '../db'

export type TaskInput = { title: string; difficulty: Difficulty } & TaskDetail
export type TaskChanges = Partial<TaskInput>

/** Resultado de completar, saltar o marcar un objetivo. */
export interface Outcome {
  ok: boolean
  xp: number
  /**
   * `locked`: la misión está bloqueada. `evidence`: falta la evidencia que pide (ver `EvidenceRule`).
   * `session`: la sesión de práctica de hoy ya está hecha (una por día).
   */
  blocked?: 'locked' | 'evidence' | 'session'
  /** Con `blocked: 'evidence'`: tiene que ser foto o video; una nota no basta. */
  media?: boolean
  /** En una misión de práctica: sesiones hechas (con esta) y total. */
  session?: { done: number; total: number }
  boss?: boolean
  /** Presente cuando esta acción cerró un acto. */
  act?: ActCompletion
}

export interface ActCompletion {
  campaignId: string
  campaignTitle: string
  actNumber: number
  actTitle: string
  next: { number: number; title: string; planned: boolean } | null
}

export const FAILED: Outcome = { ok: false, xp: 0 }

export const MAX_PHOTOS_PER_TASK = 6
/** Videos por misión y por día del diario. */
export const MAX_VIDEOS = 3
/** Límites de cada video: no se comprimen, así que se limita su duración y su peso. */
export const MAX_VIDEO_SECONDS = 60
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024
/** Fotos por día en el diario. */
export const MAX_DIARY_PHOTOS = 6
export const MAX_NOTES_PER_TASK = 6
export const MAX_NOTE_LENGTH = 500
export const MAX_SKILL_NAME = 40

export function isActiveOn(habit: Habit, day: GameDay): boolean {
  return habit.createdDay <= day && (habit.archivedDay === null || habit.archivedDay > day)
}

/** El hábito existe ese día y le toca según su frecuencia. */
export function isScheduledOn(habit: Habit, day: GameDay): boolean {
  return isActiveOn(habit, day) && isScheduledWeekday(habit.frequency, weekdayOf(day))
}

/**
 * Racha general: un día cuenta si se ganó XP con algo (una misión de campaña o del día, o un hábito
 * hecho o a medias, aunque se marque después). Un día sin nada la reinicia; el bono solo baja a la mitad.
 */
export function outcomeOf(completedTaskIds: Set<string> | undefined): DayOutcome {
  return completedTaskIds && completedTaskIds.size > 0 ? 'fulfilled' : 'failed'
}

export async function completedTaskIdsOn(db: GameDatabase, day: GameDay): Promise<Set<string>> {
  const events = await db.xpEvents.where('day').equals(day).toArray()
  return new Set(events.map((event) => event.taskId))
}

export function byCreation(a: { createdAt: number }, b: { createdAt: number }): number {
  return a.createdAt - b.createdAt
}

export function allSteps(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index)
}

/**
 * Racha y bono con todo el historial, sin escribir nada. Un día cuenta si ganaste XP o si tiene un hábito hecho o
 * a medias, aunque lo hayas marcado días después (solo como registro, sin XP): así corregir un día viejo también
 * arregla la racha general.
 *
 * Solo hay consultas directas a la base y un cálculo sin `await`: dentro de una transacción de IndexedDB, encadenar
 * funciones asíncronas propias puede cerrarla antes de tiempo en el teléfono (PrematureCommitError).
 */
export async function projectPlayer(db: GameDatabase, today: GameDay): Promise<Player> {
  const events = await db.xpEvents.toArray()
  const logs = await db.habitLogs.toArray()
  const active = new Set<GameDay>(events.map((event) => event.day))
  for (const log of logs) if (log.state === 'done' || log.state === 'half') active.add(log.day)
  return replayPlayer(active, addDays(today, -1))
}

/** Recorre del primer día con avance hasta `lastDay`: la racha se reinicia en un día sin nada y el bono baja a la mitad. */
export function replayPlayer(active: Set<GameDay>, lastDay: GameDay): Player {
  let streak = 0
  let bonusDays = 0
  let streakBeforeLast = 0
  let bonusBeforeLast = 0
  const first = [...active].sort()[0]
  if (first) {
    for (let day = first; day <= lastDay; day = addDays(day, 1)) {
      streakBeforeLast = streak
      bonusBeforeLast = bonusDays
      const outcome: DayOutcome = active.has(day) ? 'fulfilled' : 'failed'
      streak = nextStreak(streak, outcome)
      bonusDays = nextBonusDays(bonusDays, outcome)
    }
  }
  return { id: 'player', streak, bonusDays, lastSettledDay: lastDay, streakBeforeLast, bonusBeforeLast }
}

/** Días de bono con los que se calcula el XP. */
export const bonusDaysOf = (player: Player) => player.bonusDays ?? player.streak

/** Después de corregir un día anterior (un hábito marcado o desmarcado tarde), vuelve a guardar racha y bono. */
export async function resettleYesterday(db: GameDatabase, today: GameDay): Promise<void> {
  await db.player.put(await projectPlayer(db, today))
}

export async function settleClosedDays(db: GameDatabase, today: GameDay): Promise<Player> {
  const player = await projectPlayer(db, today)
  await db.player.put(player)
  return player
}

export function gameTables(db: GameDatabase) {
  return [db.habits, db.habitLogs, db.sideQuests, db.xpEvents, db.player]
}

export function allTables(db: GameDatabase) {
  return [
    db.habits,
    db.campaigns,
    db.sideQuests,
    db.xpEvents,
    db.player,
    db.skills,
    db.evidence,
    db.dailies,
    db.reviews,
    db.habitLogs,
    db.dailyNotes,
    db.sleep,
    db.rewards,
    db.redemptions,
    db.routeItems,
    db.media,
  ]
}

export type TaskRef = { kind: 'habit' | 'sideQuest' | 'daily'; id: string }

export function pathOf(skills: Map<string, Skill>, skillId: string | undefined): string | null {
  const names: string[] = []
  let id = skillId ?? null
  while (id && names.length < 6) {
    const skill = skills.get(id)
    if (!skill) break
    names.unshift(skill.name)
    id = skill.parentId
  }
  return names.length > 0 ? names.join(' › ') : null
}

export async function skillMap(db: GameDatabase): Promise<Map<string, Skill>> {
  return new Map((await db.skills.toArray()).map((skill) => [skill.id, skill]))
}

export async function evidenceOf(db: GameDatabase, taskId: string): Promise<Evidence[]> {
  return (await db.evidence.where('taskId').equals(taskId).toArray()).sort(byCreation)
}

/** Qué evidencia hace falta para completar una misión: foto o video, cualquiera (también una nota) o ninguna. */
export type EvidenceRule = 'media' | 'any' | null

/** Manda lo que diga la misión; si no dice nada, lo que diga su campaña. El jefe siempre pide al menos una nota. */
export function evidenceRule(
  quest: Pick<SideQuest, 'askEvidence' | 'boss'>,
  campaign: Pick<Campaign, 'askEvidence'> | null | undefined,
): EvidenceRule {
  if (quest.askEvidence ?? campaign?.askEvidence ?? false) return 'media'
  return quest.boss ? 'any' : null
}

export function meetsEvidence(rule: EvidenceRule, evidence: ReadonlyArray<Evidence>): boolean {
  if (rule === null) return true
  return rule === 'any' ? evidence.length > 0 : evidence.some((item) => item.photo || item.video)
}

/** Sesiones de una misión: 1 es una misión de una sola vez. El jefe siempre es de una vez. */
export function sessionsOf(quest: Pick<SideQuest, 'sessions' | 'boss'>): number {
  return quest.boss ? 1 : Math.max(1, Math.min(10, Math.round(quest.sessions ?? 1)))
}

/** Objetivos marcados que valen hoy: en una misión de práctica, cada día empieza una sesión nueva. */
export function questStepsDone(quest: SideQuest, today: GameDay): number[] {
  if (quest.completedDay !== null) return allSteps(quest.steps?.length ?? 0)
  if (sessionsOf(quest) > 1 && quest.stepsDay !== today) return []
  return quest.stepsDone ?? []
}
