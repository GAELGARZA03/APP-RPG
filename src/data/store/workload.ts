// Carga de tiempo: cuántas horas por semana piden tus campañas activas, para avisarte antes de sumar otra.
import { campaignState } from '../../game/rules'
import type { Campaign, GameDatabase } from '../db'

/** A partir de aquí, sumar otra campaña ya es mucho para la mayoría (unas 2 horas diarias entre semana). */
export const WEEKLY_HOURS_LIMIT = 10

/**
 * Horas por semana a partir de un texto libre: «3 a 6 horas», «1 hora al día», «30 min diarios», «5 h/semana».
 * Con un rango toma el punto medio. `null` si no encuentra una cantidad de tiempo.
 */
export function estimateWeeklyHours(text: string): number | null {
  const normalized = text.toLowerCase().replace(',', '.')
  const match = normalized.match(/(\d+(?:\.\d+)?)(?:\s*(?:a|-|–|o)\s*(\d+(?:\.\d+)?))?\s*(h\b|hr|hora|min)/)
  if (!match) return null
  const low = Number(match[1])
  const high = match[2] ? Number(match[2]) : low
  let hours = (low + high) / 2
  if (match[3].startsWith('min')) hours /= 60
  // «al día», «diario», «cada día»: por semana son 7 (o 5 si dice «entre semana»).
  if (/entre semana|lunes a viernes/.test(normalized)) hours *= 5
  else if (/al d[ií]a|diari|cada d[ií]a|por d[ií]a/.test(normalized)) hours *= 7
  return Math.round(hours * 10) / 10
}

/** Las horas de una campaña: las que estimó la IA al diseñarla o, si no, las de tu respuesta sobre el tiempo. */
export function campaignHours(campaign: Campaign): number | null {
  if (campaign.analysis?.hoursPerWeek) return campaign.analysis.hoursPerWeek
  const answer = campaign.brief?.answers.find((item) => /tiempo|horas|semana|d[ií]a/i.test(item.question))
  return answer ? estimateWeeklyHours(answer.answer) : null
}

/** Campañas sin terminar y las horas por semana que piden (las que no se pueden estimar no suman). */
export async function getWorkload(db: GameDatabase) {
  return db.transaction('r', db.campaigns, db.sideQuests, async () => {
    const quests = await db.sideQuests.toArray()
    const active = (await db.campaigns.toArray()).filter(
      (campaign) =>
        campaignState(
          campaign.acts,
          quests.filter((quest) => quest.campaignId === campaign.id),
        ).currentIndex !== null,
    )
    const campaigns = active.map((campaign) => ({ title: campaign.title, hours: campaignHours(campaign) }))
    const total = campaigns.reduce((sum, campaign) => sum + (campaign.hours ?? 0), 0)
    return { campaigns, total: Math.round(total * 10) / 10 }
  })
}

export type Workload = Awaited<ReturnType<typeof getWorkload>>
