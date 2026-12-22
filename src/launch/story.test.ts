import { describe, expect, it } from 'vitest'
import { formatNumber, ideaTitle, IDEAS, isConcrete, MAX_GOALS, versionsFor, type Goal } from './goals'
import { BASES, buildStory, goalsOf, MAX_BASES, MAX_NEW_HABITS } from './story'

const goal = (ideaId: string, value = 'x'): Goal => {
  const idea = IDEAS.find((candidate) => candidate.id === ideaId)!
  return {
    id: ideaId,
    ideaId,
    area: idea.area,
    title: ideaTitle(idea, value),
    value,
    today: '',
    when: null,
    why: '',
    path: idea.path,
  }
}

describe('historia de la maqueta', () => {
  it('cualquier meta sola tiene al menos una base en cada capítulo', () => {
    for (const idea of IDEAS) {
      for (const chapter of buildStory([goal(idea.id)])) expect(chapter.bases.length).toBeGreaterThan(0)
    }
  })

  it('cada base pertenece a un solo capítulo, así ninguno aparece ya cumplido', () => {
    const places = new Map<string, Set<number>>()
    for (const idea of IDEAS) {
      idea.path.forEach((bases, index) =>
        bases.forEach((base) => places.set(base, (places.get(base) ?? new Set()).add(index))),
      )
    }
    for (const [base, chapters] of places) expect([base, chapters.size]).toEqual([base, 1])
  })

  it('con seis metas no pasa de cuatro bases, no las repite y dice cuáles metas esperan', () => {
    const goals = ['business', 'pullups', 'language', 'friends', 'degree', 'earn'].map((id) => goal(id))
    expect(goals).toHaveLength(MAX_GOALS)
    const [first] = buildStory(goals)
    expect(first.bases).toHaveLength(MAX_BASES)
    expect(new Set(first.bases).size).toBe(MAX_BASES)
    expect(first.bases.filter((base) => BASES[base].kind === 'habit').length).toBeLessThanOrEqual(MAX_NEW_HABITS)
    expect(first.waiting.map((item) => item.id)).toEqual(['friends'])
  })

  it('una base compartida aparece en las dos metas', () => {
    const goals = [goal('earn'), goal('travel')]
    expect(goalsOf('moneyMap', goals)).toHaveLength(2)
  })

  it('pone la cantidad en la meta y comas de miles', () => {
    expect(formatNumber('60000')).toBe('60,000')
    expect(formatNumber('abc')).toBe('')
    expect(goal('earn', '60,000').title).toBe('Ganar $60,000 al mes')
  })

  it('pide aterrizar solo las metas generales', () => {
    expect(isConcrete('Correr 10 km')).toBe(true)
    expect(isConcrete('Tener un buen físico')).toBe(false)
    expect(versionsFor('Tener un buen físico').map(({ label }) => label)).toContain('Constancia')
    expect(versionsFor('Pintar')[0].title).toMatch(/^Pintar: /)
  })
})
