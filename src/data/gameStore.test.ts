import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { gameDayOf } from '../game/gameDay'
import { GameDatabase } from './db'
import {
  acceptPlan,
  archiveHabit,
  completeHabit,
  completeSideQuest,
  createHabit,
  createCampaign,
  createSideQuest,
  deleteCampaign,
  deleteSideQuest,
  getCampaignProgress,
  getHud,
  getStreakHistory,
  setHabitState,
  getMissions,
  getTaskDetail,
  getTodayHabits,
  getWeek,
  undoHabit,
  undoSideQuest,
  updateHabit,
  updateSideQuest,
} from './gameStore'

/** Mediodía del día `offset`, contado desde el 2 de noviembre de 2026. */
const day = (offset: number, hour = 12) => new Date(2026, 10, 2 + offset, hour)
const hudOn = (offset: number) => getHud(db, gameDayOf(day(offset)))

let db: GameDatabase
let databaseNumber = 0

beforeEach(() => {
  databaseNumber += 1
  db = new GameDatabase(`test-${databaseNumber}`)
})

afterEach(async () => {
  await db.delete()
})

async function completeDays(habitId: string, from: number, to: number) {
  for (let offset = from; offset <= to; offset += 1) {
    await completeHabit(db, habitId, day(offset))
  }
}

describe('Habits', () => {
  it('otorga XP una sola vez por día', async () => {
    const habit = await createHabit(db, { title: 'Tomar medicamentos', difficulty: 2 }, day(0))

    expect(await completeHabit(db, habit.id, day(0))).toBe(50)
    expect(await completeHabit(db, habit.id, day(0))).toBeNull()

    expect(await hudOn(0)).toMatchObject({ level: 1, xpIntoLevel: 50 })
  })

  it('aplica el multiplicador de la racha acumulada', async () => {
    const habit = await createHabit(db, { title: 'Leer', difficulty: 2 }, day(0))

    await completeDays(habit.id, 0, 3)

    // 50 + 53 + 55 + 58 = 216: el bono sube al cerrar cada día.
    expect(await hudOn(3)).toMatchObject({
      level: 2,
      xpIntoLevel: 116,
      streak: 4,
      streakBonusPercent: 15,
    })
  })

  it('deshace la tarea del día y puede bajar de nivel', async () => {
    const habit = await createHabit(db, { title: 'Correr', difficulty: 5 }, day(0))
    await completeHabit(db, habit.id, day(0))
    expect((await hudOn(0)).level).toBe(2)

    expect(await undoHabit(db, habit.id, day(0))).toBe(true)

    expect(await hudOn(0)).toMatchObject({ level: 1, xpIntoLevel: 0, streak: 0 })
    expect(await completeHabit(db, habit.id, day(0))).toBe(200)
  })

  it('no deshace tareas de un día ya cerrado', async () => {
    const habit = await createHabit(db, { title: 'Correr', difficulty: 1 }, day(0))
    await completeHabit(db, habit.id, day(0))

    expect(await undoHabit(db, habit.id, day(1))).toBe(false)
  })

  it('cambiar la dificultad no altera el XP ya ganado', async () => {
    const habit = await createHabit(db, { title: 'Correr', difficulty: 1 }, day(0))
    await completeHabit(db, habit.id, day(0))

    await updateHabit(db, habit.id, { difficulty: 5 })

    expect((await hudOn(0)).xpIntoLevel).toBe(20)
  })

  it('lista los hábitos que tocan hoy, en orden, con su estado y el XP con bono', async () => {
    const first = await createHabit(db, { title: 'Uno', difficulty: 2 }, day(0, 9))
    await createHabit(db, { title: 'Dos', difficulty: 1 }, day(0, 10))
    const archived = await createHabit(db, { title: 'Vieja', difficulty: 1 }, day(0, 11))
    // El día 2 es miércoles: un hábito de lunes y viernes no toca.
    await createHabit(
      db,
      { title: 'Gimnasio', difficulty: 3, frequency: { kind: 'weekdays', days: [0, 4] } },
      day(0, 12),
    )
    await completeDays(first.id, 0, 1)
    await archiveHabit(db, archived.id, day(2))

    const habits = await getTodayHabits(db, gameDayOf(day(2)))

    // Días 0 y 1 con XP: racha 2, bono +10 %.
    expect(habits.map(({ title, doneToday, xp, streak }) => ({ title, doneToday, xp, streak }))).toEqual([
      { title: 'Uno', doneToday: false, xp: 55, streak: 2 },
      { title: 'Dos', doneToday: false, xp: 22, streak: 0 },
    ])
  })
})

describe('Rachas', () => {
  it('un día cuenta con cualquier hábito hecho, aunque falten otros', async () => {
    const first = await createHabit(db, { title: 'Uno', difficulty: 1 }, day(0))
    await createHabit(db, { title: 'Dos', difficulty: 1 }, day(0))
    expect(await hudOn(0)).toMatchObject({ streak: 0, todayFulfilled: false })

    await completeHabit(db, first.id, day(0))
    expect(await hudOn(0)).toMatchObject({ streak: 1, todayFulfilled: true })
    expect((await hudOn(1)).streak).toBe(1)
  })

  it('un día sin nada reinicia la racha, pero el bono solo baja a la mitad', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 8)
    expect(await hudOn(9)).toMatchObject({ streak: 9, streakBonusPercent: 45 })

    // Falla el día 9: la racha vuelve a cero y los 9 días de bono pasan a 4 (+20 %).
    expect(await hudOn(10)).toMatchObject({ streak: 0, streakBonusPercent: 20 })
    // Vuelve a avanzar el día 10: racha de 1 y el bono sigue desde 4.
    await completeHabit(db, habit.id, day(10))
    expect(await hudOn(11)).toMatchObject({ streak: 1, streakBonusPercent: 25 })
  })

  it('el bono baja a la mitad por cada día fallado', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 8)

    expect(await hudOn(12)).toMatchObject({ streak: 0, streakBonusPercent: 5 })
  })

  it('una misión completada también cuenta para la racha', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeHabit(db, habit.id, day(0))
    const quest = await createSideQuest(db, { title: 'Trámite', difficulty: 1 }, day(1))
    await completeSideQuest(db, quest.id, day(1))

    expect((await hudOn(2)).streak).toBe(2)
  })

  it('un hábito nuevo sin hacer no rompe la racha', async () => {
    const first = await createHabit(db, { title: 'Uno', difficulty: 1 }, day(0))
    await completeDays(first.id, 0, 1)

    await createHabit(db, { title: 'Dos', difficulty: 1 }, day(2))
    await completeHabit(db, first.id, day(2))

    expect((await hudOn(2)).streak).toBe(3)
  })

  it('completar a las 3:00 a. m. cuenta para el día anterior', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))

    await completeHabit(db, habit.id, day(1, 3))

    expect(await hudOn(1)).toMatchObject({ streak: 1, todayFulfilled: false })
  })

  it('no cambia el multiplicador durante el mismo día', async () => {
    const first = await createHabit(db, { title: 'Uno', difficulty: 1 }, day(0))
    const second = await createHabit(db, { title: 'Dos', difficulty: 1 }, day(0))

    await completeHabit(db, first.id, day(0))
    await completeHabit(db, second.id, day(0))

    expect((await hudOn(0)).xpIntoLevel).toBe(40)
  })

  it('llega al tope de +50% con 10 días de racha', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 11)

    const events = await db.xpEvents.orderBy('day').toArray()
    expect(events.slice(9).map((event) => event.xp)).toEqual([29, 30, 30])
  })

  it('se calcula con todo el historial y cuenta los días marcados después (sin XP)', async () => {
    // Del día 0 al 9 avanzó, el 10 no y el 11 y 12 sí. La racha guardada con la regla de antes (6) se ignora.
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 9)
    await completeDays(habit.id, 11, 12)
    await db.player.put({ id: 'player', streak: 6, lastSettledDay: gameDayOf(day(12)), streakBeforeLast: 5 })

    // Día 13: racha de 2 (11 y 12); bono: 10 días, a la mitad (5) por el día 10 y +2 = 7 días (+35 %).
    expect(await hudOn(13)).toMatchObject({ streak: 2, streakBonusPercent: 35 })

    // Marcar después el día 10 (como registro, sin XP) arregla la racha general: 13 días seguidos.
    expect(await setHabitState(db, habit.id, gameDayOf(day(10)), 'done', day(13))).toBe(0)
    expect(await hudOn(13)).toMatchObject({ streak: 13, streakBonusPercent: 50 })
    expect(await db.player.get('player')).toMatchObject({ streak: 13 })
  })

  it('la semana marca igual que la racha: lo marcado después sale como «late» (cuenta, sin XP)', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 6, 6)
    // Desde el día 6 marca tarde los días 2 y 3 (más de 2 días atrás: solo registro).
    await setHabitState(db, habit.id, gameDayOf(day(2)), 'done', day(6))
    await setHabitState(db, habit.id, gameDayOf(day(3)), 'done', day(6))
    const week = await getWeek(db, gameDayOf(day(6)))
    const byDay = new Map(week.map((item) => [item.day, item.status]))
    expect(byDay.get(gameDayOf(day(2)))).toBe('late')
    expect(byDay.get(gameDayOf(day(4)))).toBe('missed')
    expect(byDay.get(gameDayOf(day(6)))).toBe('today-done')
  })

  it('el historial de «Tu racha» da el estado y el bono de cada día, igual que la racha', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 3)
    await setHabitState(db, habit.id, gameDayOf(day(5)), 'done', day(8))
    await completeHabit(db, habit.id, day(8))
    const history = await getStreakHistory(db, gameDayOf(day(8)))
    const at = (offset: number) => history.days.get(gameDayOf(day(offset)))!
    expect([0, 3, 4, 5, 6, 7, 8].map((offset) => [at(offset).status, at(offset).bonusPercent])).toEqual([
      ['xp', 0],
      ['xp', 15],
      ['none', 20],
      ['late', 10],
      ['none', 15],
      ['none', 5],
      ['xp', 0],
    ])
    expect(history.streak).toBe(1)
    expect(history.bonusPercent).toBe((await hudOn(8)).streakBonusPercent)
  })

  it('lee la racha correcta aunque nadie haya abierto la app en días', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 3)

    const saved = await db.player.get('player')
    expect(await hudOn(5)).toMatchObject({ streak: 0, streakBonusPercent: 10 })
    // Leer no escribe: la racha guardada no cambia hasta la siguiente acción.
    expect(await db.player.get('player')).toEqual(saved)
  })
})

describe('Side Quests y campañas', () => {
  it('no aplica el multiplicador de racha', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 3)
    const quest = await createSideQuest(db, { title: 'Trámite', difficulty: 3 }, day(4))

    expect(await completeSideQuest(db, quest.id, day(4))).toBe(90)
    expect(await completeSideQuest(db, quest.id, day(4))).toBeNull()
  })

  it('mueve la barra de su campaña y se puede deshacer', async () => {
    const campaign = await createCampaign(db, 'Lanzar la app', day(0))
    const small = await createSideQuest(db, { title: 'A', difficulty: 1, campaignId: campaign.id }, day(0))
    await createSideQuest(db, { title: 'B', difficulty: 5, campaignId: campaign.id }, day(0))

    await completeSideQuest(db, small.id, day(0))
    expect(await getCampaignProgress(db, campaign.id)).toBe(9)

    await undoSideQuest(db, small.id)
    expect(await getCampaignProgress(db, campaign.id)).toBe(0)
    expect((await hudOn(0)).xpIntoLevel).toBe(0)
  })

  it('agrupa las misiones por campaña', async () => {
    const campaign = await createCampaign(db, 'Lanzar la app', day(0))
    await createSideQuest(db, { title: 'Diseñar', difficulty: 2, campaignId: campaign.id }, day(0))
    await createSideQuest(db, { title: 'Ir al banco', difficulty: 1 }, day(0))

    const missions = await getMissions(db)

    expect(missions.campaigns).toHaveLength(1)
    expect(missions.campaigns[0]).toMatchObject({ title: 'Lanzar la app', progress: 0 })
    expect(missions.campaigns[0].sideQuests.map((quest) => quest.title)).toEqual(['Diseñar'])
    expect(missions.looseSideQuests.map((quest) => quest.title)).toEqual(['Ir al banco'])
  })

  it('borrar conserva el XP ya ganado', async () => {
    const campaign = await createCampaign(db, 'Lanzar la app', day(0))
    const quest = await createSideQuest(db, { title: 'A', difficulty: 2, campaignId: campaign.id }, day(0))
    const loose = await createSideQuest(db, { title: 'B', difficulty: 1 }, day(0))
    await completeSideQuest(db, quest.id, day(0))
    await completeSideQuest(db, loose.id, day(0))

    await deleteCampaign(db, campaign.id)
    await deleteSideQuest(db, loose.id)

    expect(await getMissions(db)).toEqual({ campaigns: [], looseSideQuests: [], looseHistory: [] })
    expect((await hudOn(0)).xpIntoLevel).toBe(70)
  })
})

describe('Semana de racha', () => {
  it('marca cada día de lunes a domingo', async () => {
    // El 2 de noviembre de 2026 es lunes.
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeHabit(db, habit.id, day(0))
    await completeHabit(db, habit.id, day(1))
    await completeHabit(db, habit.id, day(3))

    const week = await getWeek(db, gameDayOf(day(4)))

    expect(week.map(({ label, status }) => `${label}:${status}`)).toEqual([
      'L:done',
      'M:done',
      'X:missed',
      'J:done',
      'V:today',
      'S:future',
      'D:future',
    ])

    await completeHabit(db, habit.id, day(4))
    expect((await getWeek(db, gameDayOf(day(4))))[4].status).toBe('today-done')
  })

  it('los días sin nada cuentan como fallados', async () => {
    const week = await getWeek(db, gameDayOf(day(2)))
    expect(week.slice(0, 3).map((weekDay) => weekDay.status)).toEqual(['missed', 'missed', 'today'])
  })

  it('cuenta las tareas completadas', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 1 }, day(0))
    await completeDays(habit.id, 0, 2)
    expect((await hudOn(2)).completedTasks).toBe(3)
  })
})

describe('Detalle de misión', () => {
  it('reúne descripción, objetivos, estado y campaña', async () => {
    const habit = await createHabit(
      db,
      { title: 'Leer', difficulty: 2, description: 'Lee un capítulo.', steps: ['Lee 10 páginas'] },
      day(0),
    )
    await completeHabit(db, habit.id, day(0))
    const campaign = await createCampaign(db, 'Aprender magia', day(0))
    const quest = await createSideQuest(db, { title: 'Doble lift', difficulty: 3, campaignId: campaign.id }, day(0))

    expect(await getTaskDetail(db, { kind: 'habit', id: habit.id }, gameDayOf(day(0)))).toMatchObject({
      kind: 'habit',
      task: { description: 'Lee un capítulo.', steps: ['Lee 10 páginas'] },
      done: true,
      xp: 50,
      completions: 1,
    })
    expect(await getTaskDetail(db, { kind: 'sideQuest', id: quest.id }, gameDayOf(day(0)))).toMatchObject({
      campaign: 'Aprender magia',
      done: false,
      xp: 90,
    })
    expect(await getTaskDetail(db, { kind: 'sideQuest', id: 'no-existe' }, gameDayOf(day(0)))).toBeNull()
  })

  it('guarda descripción y objetivos al editar', async () => {
    const quest = await createSideQuest(db, { title: 'Doble lift', difficulty: 3 }, day(0))
    await updateSideQuest(db, quest.id, { description: 'Practica frente al espejo.', steps: ['20 repeticiones'] })
    expect(await db.sideQuests.get(quest.id)).toMatchObject({ steps: ['20 repeticiones'] })
  })
})

describe('Plan generado por IA', () => {
  it('crea la campaña con sus Side Quests en orden y los contratos aceptados', async () => {
    await acceptPlan(
      db,
      {
        campaign: 'Aprender magia',
        sideQuests: [
          { title: 'Comprar baraja', difficulty: 1 },
          { title: 'Practicar doble lift', difficulty: 3 },
        ],
        habits: [{ title: 'Practicar 10 minutos', difficulty: 1 }],
      },
      day(0),
    )

    const missions = await getMissions(db)
    expect(missions.campaigns[0].title).toBe('Aprender magia')
    expect(missions.campaigns[0].sideQuests.map((quest) => quest.title)).toEqual([
      'Comprar baraja',
      'Practicar doble lift',
    ])
    expect((await getTodayHabits(db, gameDayOf(day(0)))).map((habit) => habit.title)).toEqual(['Practicar 10 minutos'])
  })
})

describe('Guardado', () => {
  it('conserva el progreso al reabrir la base de datos', async () => {
    const habit = await createHabit(db, { title: 'Hábito', difficulty: 2 }, day(0))
    await completeHabit(db, habit.id, day(0))
    db.close()

    await db.open()

    expect(await hudOn(0)).toMatchObject({ xpIntoLevel: 50, streak: 1 })
  })
})
