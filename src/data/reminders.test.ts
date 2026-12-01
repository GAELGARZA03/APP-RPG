import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GameDatabase } from './db'
import {
  clearInbox,
  completeQuest,
  countUnread,
  createHabit,
  createSideQuest,
  dueLabel,
  getDueQuests,
  getHabitGrid,
  getHabitStats,
  getInbox,
  getNotificationPlan,
  markInboxRead,
  setHabitState,
  syncInbox,
  updateSideQuest,
} from './gameStore'
import { saveNotificationSettings } from './settings'

let db: GameDatabase
beforeEach(() => {
  db = new GameDatabase(`avisos-${crypto.randomUUID()}`)
})
afterEach(async () => {
  await db.delete()
})

// Lunes 30 de noviembre de 2026, a mediodía.
const NOW = new Date(2026, 10, 30, 12, 0)
const TODAY = '2026-11-30'

describe('Hábitos sin registrar', () => {
  it('a los 2 días se dan por no hechos; ayer todavía se puede marcar', async () => {
    const habit = await createHabit(db, { title: 'Correr', difficulty: 2 }, new Date(2026, 10, 25, 12))
    const weekly = await createHabit(
      db,
      { title: 'Gimnasio', difficulty: 2, frequency: { kind: 'timesPerWeek', times: 3 } },
      new Date(2026, 10, 25, 12),
    )
    const grid = await getHabitGrid(db, '2026-11-27', TODAY, TODAY)
    const cells = grid.habits.find((item) => item.id === habit.id)!.cells
    expect(cells.map((cell) => [cell.day, cell.state, cell.auto ?? false])).toEqual([
      ['2026-11-27', 'missed', true],
      ['2026-11-28', 'missed', true],
      ['2026-11-29', null, false], // ayer: todavía hay chance
      ['2026-11-30', null, false],
    ])
    // En «N veces por semana» no aplica.
    expect(grid.habits.find((item) => item.id === weekly.id)!.cells.every((cell) => !cell.auto)).toBe(true)

    // Se puede marcar después: deja de ser automático.
    await setHabitState(db, habit.id, '2026-11-28', 'done', NOW)
    const after = await getHabitGrid(db, '2026-11-28', '2026-11-28', TODAY)
    expect(after.habits.find((item) => item.id === habit.id)!.cells[0]).toMatchObject({ state: 'done' })
    expect((await getHabitStats(db, habit.id, TODAY))!).toMatchObject({ done: 1, missed: 3, unregistered: 1 })
  })
})

describe('Fechas límite', () => {
  it('aparecen en Hoy a 2 días o menos, ordenadas por urgencia y dificultad', async () => {
    const easySoon = await createSideQuest(
      db,
      { title: 'Pagar el internet', difficulty: 1, due: { day: TODAY, time: '18:00' } },
      NOW,
    )
    const hardTomorrow = await createSideQuest(
      db,
      { title: 'Terminar el ensayo', difficulty: 5, due: { day: '2026-12-01' } },
      NOW,
    )
    const late = await createSideQuest(
      db,
      { title: 'Devolver el libro', difficulty: 2, due: { day: '2026-11-28' } },
      NOW,
    )
    await createSideQuest(db, { title: 'Algo lejano', difficulty: 3, due: { day: '2026-12-10' } }, NOW)
    await createSideQuest(db, { title: 'Sin fecha', difficulty: 3 }, NOW)

    const due = await getDueQuests(db, TODAY, NOW)
    // Vencida primero; el ensayo (difícil, mañana) gana al pago (fácil, hoy en 6 h).
    expect(due.map((item) => item.quest.id)).toEqual([late.id, hardTomorrow.id, easySoon.id])
    expect(due.map((item) => item.label)).toEqual(['Venció hace 2 días', 'Mañana', 'Hoy · 6:00 p. m.'])
    expect(due[0].overdue).toBe(true)
    expect(dueLabel({ day: '2026-12-04' }, TODAY)).toBe('vie 4 dic')

    await completeQuest(db, late.id, NOW)
    await updateSideQuest(db, easySoon.id, { due: null })
    expect((await getDueQuests(db, TODAY, NOW)).map((item) => item.quest.id)).toEqual([hardTomorrow.id])
    expect((await db.sideQuests.get(easySoon.id))?.due).toBeUndefined()
  })
})

describe('Avisos por nivel', () => {
  it('bajo, medio y alto cambian cuántos empujoncitos y avisos de misiones hay', async () => {
    await createHabit(db, { title: 'Leer', difficulty: 1, reminder: '21:00' }, new Date(2026, 10, 20, 12))
    await createSideQuest(
      db,
      { title: 'Entregar el proyecto', difficulty: 3, due: { day: '2026-12-02', time: '18:00' } },
      NOW,
    )

    // Apagados: solo hábitos y misiones con fecha (1 aviso, al vencer).
    let plan = await getNotificationPlan(db, NOW)
    expect(plan.items.filter((item) => item.group === 'nudge')).toHaveLength(0)
    expect(plan.items.filter((item) => item.group === 'habit')).toHaveLength(7)
    expect(plan.items.filter((item) => item.group === 'quest').map((item) => item.title)).toEqual([
      '⏰ Vence ahora: Entregar el proyecto',
    ])

    const counts: Record<string, [number, number]> = {}
    for (const level of ['low', 'medium', 'high'] as const) {
      await saveNotificationSettings(db, { enabled: true, level })
      plan = await getNotificationPlan(db, NOW)
      counts[level] = [
        plan.items.filter((item) => item.group === 'nudge').length,
        plan.items.filter((item) => item.group === 'quest').length,
      ]
    }
    // Hoy a mediodía ya pasó el aviso de la mañana. Desde pasado mañana (si no abres la app) hay uno solo al día.
    expect(counts.low).toEqual([7, 1])
    expect(counts.medium).toEqual([8, 2])
    expect(counts.high).toEqual([10, 4])
    // Los avisos de misiones que vencen saltan en pantalla y llevan a la misión.
    const urgent = plan.items.find((item) => item.title.startsWith('⏰'))!
    expect(urgent).toMatchObject({ urgent: true, target: { kind: 'sideQuest' } })
    // Los mensajes cambian de un día a otro.
    const nights = plan.items.filter((item) => item.group === 'nudge' && item.at.getHours() === 22)
    expect(new Set(nights.map((item) => item.title)).size).toBeGreaterThan(1)
  })
})

describe('Avisos más personales', () => {
  it('nombran lo que falta, felicitan si ya cumpliste y cambian de tono si no abres la app', async () => {
    const minoxidil = await createHabit(db, { title: 'Minoxidil', difficulty: 1 }, new Date(2026, 10, 20, 12))
    await createHabit(db, { title: 'Leer', difficulty: 1 }, new Date(2026, 10, 20, 12))
    await saveNotificationSettings(db, { enabled: true, level: 'high', night: '21:30' })
    const nudges = async () => (await getNotificationPlan(db, NOW)).items.filter((item) => item.group === 'nudge')
    const on = (items: Awaited<ReturnType<typeof nudges>>, day: number, hour: number) =>
      items.find((item) => item.at.getDate() === day && item.at.getHours() === hour)

    let items = await nudges()
    // La noche de hoy nombra lo que falta, a la hora elegida (9:30 p. m.).
    expect(on(items, 30, 21)).toMatchObject({
      title: '🌙 Te faltan',
      body: expect.stringContaining('Minoxidil y Leer'),
    })
    // Pasado mañana (si no abres la app) cambia de tono; y a los 4 días, más directo.
    expect(on(items, 2, 8)?.title).toBe('👀 ¿Todo bien?')
    // Esos días, un solo aviso.
    expect(items.filter((item) => item.at.getDate() === 2)).toHaveLength(1)
    expect(
      items
        .filter((item) => item.at.getDate() === 4)
        .map((item) => `${item.title} ${item.body}`)
        .join(' '),
    ).toMatch(/4 días|Volvemos|extraña/)

    // Ya avanzaste hoy: la tarde no insiste y la noche felicita.
    await setHabitState(db, minoxidil.id, TODAY, 'done', NOW)
    items = await nudges()
    expect(on(items, 30, 15)).toBeUndefined()
    expect(['✅ Día cumplido', '🏆 Buen trabajo hoy', '🌙 Misión cumplida']).toContain(on(items, 30, 21)?.title)
  })
})

describe('Centro de notificaciones', () => {
  it('guarda lo que llegó; lo futuro se reemplaza al reprogramar', async () => {
    const item = (hour: number, title: string) => ({
      id: 2000 + hour,
      group: 'nudge' as const,
      at: new Date(2026, 10, 30, hour, 0),
      title,
      body: '…',
      target: { kind: 'today' as const },
    })
    await syncInbox(db, [item(9, 'Mañana'), item(15, 'Tarde'), item(22, 'Noche')], new Date(2026, 10, 30, 8))
    // A las 4 p. m. ya llegaron dos.
    const later = new Date(2026, 10, 30, 16)
    expect((await getInbox(db, later)).map((entry) => entry.title)).toEqual(['Tarde', 'Mañana'])
    expect(await countUnread(db, later)).toBe(2)
    await markInboxRead(db, later)
    expect(await countUnread(db, later)).toBe(0)

    // Al reprogramar, lo que ya llegó se queda y lo futuro se reemplaza.
    await syncInbox(db, [item(23, 'Noche nueva')], later)
    expect((await db.inbox.toArray()).map((entry) => entry.title).sort()).toEqual(['Mañana', 'Noche nueva', 'Tarde'])

    await clearInbox(db, later)
    expect((await db.inbox.toArray()).map((entry) => entry.title)).toEqual(['Noche nueva'])
  })
})
