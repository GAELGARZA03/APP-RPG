import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { guitarDesign } from '../test/fixtures'
import { GameDatabase } from './db'
import { acceptCampaignPlan, estimateWeeklyHours, getAiContext, getWorkload } from './gameStore'
import { designInput } from '../ai/gemini'

let db: GameDatabase
beforeEach(() => {
  db = new GameDatabase(`carga-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await db.delete()
})

describe('Horas por semana de las campañas', () => {
  it('entiende cómo escribes el tiempo', () => {
    expect(estimateWeeklyHours('De 3 a 6 horas a la semana')).toBe(4.5)
    expect(estimateWeeklyHours('1 hora al día')).toBe(7)
    expect(estimateWeeklyHours('30 min diarios')).toBe(3.5)
    expect(estimateWeeklyHours('2 h entre semana')).toBe(10)
    expect(estimateWeeklyHours('Poco')).toBeNull()
  })

  it('suma las campañas activas y se lo cuenta a la IA al diseñar otra', async () => {
    const now = new Date(2026, 11, 1, 12)
    await acceptCampaignPlan(
      db,
      { ...guitarDesign, habits: [], analysis: { ...guitarDesign.analysis, hoursPerWeek: 4 } },
      now,
    )
    await acceptCampaignPlan(
      db,
      {
        ...guitarDesign,
        campaign: 'Magia de cerca',
        habits: [],
        // Una campaña de antes, sin horas de la IA: se calculan con lo que respondió.
        analysis: { ...guitarDesign.analysis, hoursPerWeek: undefined },
        brief: { idea: 'Magia', answers: [{ question: '¿Cuánto tiempo tienes por semana?', answer: '1 hora al día' }] },
      },
      now,
    )
    const workload = await getWorkload(db)
    expect(workload.total).toBe(11)
    const input = designInput('Aprender inglés', [], await getAiContext(db, '2026-12-01'))
    expect(input).toContain('(~4 h por semana)')
    expect(input).toContain('Ya dedica unas 11 horas por semana')
  })
})
