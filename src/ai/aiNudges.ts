// Escribe (una vez por semana, o cuando cambian tus hábitos y campañas) los mensajes con personalidad de los avisos.
import { db } from '../data/appDb'
import { isResolved } from '../game/rules'
import { getAiNudges, getNotificationSettings, saveAiNudges } from '../data/settings'
import { httpRequest } from '../platform/http'
import { writeNudges, type NudgeTarget } from './gemini/nudges'
import { aiSession } from './session'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const ATTEMPT_KEY = 'ai-nudges-attempt'
let running: Promise<'ready' | 'off' | 'failed'> | null = null

/** Hábitos activos y campañas sin terminar, con referencias cortas para la IA. */
async function targets(): Promise<Array<NudgeTarget & { id: string }>> {
  const habits = (await db.habits.toArray()).filter((habit) => habit.archivedDay === null)
  const quests = await db.sideQuests.toArray()
  const campaigns = (await db.campaigns.toArray()).filter((campaign) =>
    quests.some((quest) => quest.campaignId === campaign.id && !isResolved(quest)),
  )
  return [
    ...habits.map((habit, index) => ({
      id: habit.id,
      ref: `h${index + 1}`,
      kind: 'hábito' as const,
      title: habit.title,
    })),
    ...campaigns.map((campaign, index) => ({
      id: campaign.id,
      ref: `c${index + 1}`,
      kind: 'campaña' as const,
      title: campaign.title,
    })),
  ]
}

function attemptedRecently(now: number): boolean {
  try {
    return now - Number(localStorage.getItem(ATTEMPT_KEY) ?? 0) < 12 * 60 * 60 * 1000
  } catch {
    return false
  }
}

/**
 * Si están activados y hace falta, pide los mensajes a la IA (modelo rápido) y los guarda. `force` los rehace ya.
 * Una sola llamada a la vez, y si falla no se reintenta solo en 12 horas.
 */
export function ensureAiNudges(force = false): Promise<'ready' | 'off' | 'failed'> {
  running ??= run(force).finally(() => (running = null))
  return running
}

async function run(force: boolean): Promise<'ready' | 'off' | 'failed'> {
  const settings = await getNotificationSettings(db)
  if (!settings.enabled || !settings.aiMessages) return 'off'
  const list = await targets()
  if (list.length === 0) return 'off'
  const key = list.map((target) => `${target.id}:${target.title}`).join('|')
  const saved = await getAiNudges(db)
  const now = Date.now()
  if (!force && saved && saved.key === key && now - saved.generatedAt < WEEK_MS) return 'ready'
  if (!force && attemptedRecently(now)) return 'failed'

  const session = await aiSession()
  if (!session) return 'off'
  try {
    localStorage.setItem(ATTEMPT_KEY, String(now))
  } catch {
    // Sin almacenamiento: como mucho se reintenta al volver a abrir la app.
  }
  try {
    const byRef = await writeNudges(httpRequest, {
      apiKey: session.apiKey,
      model: session.fastModel,
      targets: list,
      retry: true,
    })
    const messages: Record<string, Array<{ title: string; body: string }>> = {}
    for (const target of list) {
      const found = byRef.get(target.ref)
      if (found) messages[target.id] = found
    }
    await saveAiNudges(db, { generatedAt: now, key, messages })
    return 'ready'
  } catch {
    return 'failed'
  }
}
