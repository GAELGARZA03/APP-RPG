// Qué avisos manda la app en los próximos días: recordatorios de hábitos, de misiones con fecha límite y los
// «empujoncitos» del día según el nivel elegido (bajo, medio o alto), con mensajes que cambian cada día.
import { addDays, gameDayOf, type GameDay } from '../../game/gameDay'
import { campaignState, isResolved } from '../../game/rules'
import type { GameDatabase, NotificationLevel, NotificationTarget } from '../db'
import { getAiNudges, getNotificationSettings } from '../settings'
import { daysBetween, dueMoment } from './due'
import { getReminderPlan } from './habits'
import { getHud } from './hud'
import { isScheduledOn } from './shared'

export interface PlannedNotification {
  id: number
  group: 'habit' | 'quest' | 'nudge'
  at: Date
  title: string
  body: string
  target: NotificationTarget
  /** Aviso que salta encima de lo que estés haciendo (canal de prioridad máxima). */
  urgent?: boolean
}

/** Rangos de ids de Android por grupo, para reemplazar cada grupo sin tocar los demás. */
export const NOTIFICATION_IDS = {
  habit: { from: 1000, to: 1999 },
  nudge: { from: 2000, to: 2099 },
  quest: { from: 3000, to: 3299 },
} as const

/** Días hacia adelante que se programan (se reprograman cada vez que abres la app o cambia algo). */
const PLAN_DAYS = 7

export const SLOTS_BY_LEVEL: Record<NotificationLevel, Array<'morning' | 'afternoon' | 'night'>> = {
  low: ['night'],
  medium: ['morning', 'night'],
  high: ['morning', 'afternoon', 'night'],
}

type Context = {
  streak: number
  campaign: string | null
  due: number
  /** Hábitos que tocan ese día y aún no marcas («Minoxidil, Leer y Correr»). */
  pending: string
  /** Días desde que abriste la app (los avisos de pasado mañana en adelante solo llegan si no la abres). */
  days: number
}
type Message = { title: string; body: string; when?: (context: Context) => boolean }

/** Mensajes de cada momento del día. Algunos solo salen si tienen sentido (con racha, con campaña…). */
const MESSAGES: Record<'morning' | 'afternoon' | 'night', Message[]> = {
  morning: [
    { title: '☀️ Nuevo día, nueva misión', body: 'Tus misiones del día ya te esperan. ¿Por cuál empiezas?' },
    {
      title: '🔥 Racha de {streak} días',
      body: 'Hoy toca sumarle uno más. Con una victoria pequeña basta.',
      when: (context) => context.streak >= 2,
    },
    {
      title: '⚔️ «{campaign}» te espera',
      body: 'Avanza una misión y acércate al jefe.',
      when: (context) => context.campaign !== null,
    },
    { title: '🧙 El gremio pregunta por ti', body: 'Dicen que hoy es buen día para subir de nivel.' },
    { title: '📋 Hoy te tocan', body: '{pending}. ¡A darle!', when: (context) => context.pending !== '' },
    {
      title: '⏰ Tienes {due} con fecha cerca',
      body: 'Revisa «Por vencer» en Hoy y ataca la más urgente.',
      when: (context) => context.due > 0,
    },
  ],
  afternoon: [
    { title: '⏳ Checkpoint', body: '¿Cómo va el día? Todavía hay tiempo para una victoria.' },
    { title: '📈 Medio día, media aventura', body: 'Un hábito de 2 minutos también cuenta. Hazlo y márcalo.' },
    {
      title: '🛡️ Defiende tu racha',
      body: '{streak} días seguidos no se hacen solos. ¿Ya avanzaste algo hoy?',
      when: (context) => context.streak >= 3,
    },
    { title: '🎯 Una misión rápida', body: 'Elige la más corta de tus misiones y quítatela de encima.' },
  ],
  night: [
    { title: '🌙 Cierre del día', body: 'Marca lo que hiciste antes de dormir para cuidar tu racha.' },
    {
      title: '🔥 No dejes que se apague',
      body: 'Tu racha de {streak} días depende de lo que marques hoy.',
      when: (context) => context.streak >= 2,
    },
    { title: '📝 ¿Qué fue lo épico de hoy?', body: 'Escríbelo en tu diario: en un mes te va a encantar leerlo.' },
    { title: '🌌 Último checkpoint', body: 'Antes de las 4:00 a. m. todavía cuenta como hoy. ¿Te falta algo?' },
  ],
}

/** La noche, si ese día ya avanzaste algo: en vez de presionar, felicita. */
const CELEBRATIONS: Message[] = [
  { title: '✅ Día cumplido', body: 'Ya avanzaste hoy: tu racha de {streak} días sigue viva. Descansa.' },
  { title: '🏆 Buen trabajo hoy', body: 'Si te sobra energía, escribe en tu diario lo épico del día.' },
  { title: '🌙 Misión cumplida', body: 'Hoy sí le diste. Mañana, otra victoria pequeña.' },
]

/** La noche, si te faltan hábitos de hoy: los nombra. */
const MISSING: Message = { title: '🌙 Te faltan', body: '{pending}. Antes de las 4:00 a. m. todavía cuenta como hoy.' }

/**
 * Si no abres la app, los avisos de pasado mañana en adelante cambian de tono (al abrirla se reprograma todo).
 * Más días sin verte, más directos.
 */
const COMEBACK: Array<{ from: number; messages: Message[] }> = [
  {
    from: 2,
    messages: [
      {
        title: '👀 ¿Todo bien?',
        body: 'Hace 2 días que no pasas por aquí. Hoy te tocan {pending}.',
        when: (c) => c.pending !== '',
      },
      { title: '👀 ¿Todo bien?', body: 'Hace 2 días que no pasas por aquí. Una victoria pequeña basta para volver.' },
    ],
  },
  {
    from: 3,
    messages: [
      { title: '🔥 Tu racha está en peligro', body: 'Tres días sin verte. Abre la app y marca aunque sea una cosa.' },
      {
        title: '⚔️ «{campaign}» te extraña',
        body: 'Tres días sin avanzarle. Una misión corta y vuelves al juego.',
        when: (c) => c.campaign !== null,
      },
    ],
  },
  {
    from: 4,
    messages: [
      { title: '🧙 El gremio te extraña', body: 'Hace {days} días que no te vemos. Tu aventura sigue en pausa.' },
      {
        title: '🗺️ ¿Volvemos?',
        body: 'Volver es más fácil de lo que crees: empieza por la versión mínima de un hábito.',
      },
      {
        title: '📜 Hace {days} días…',
        body: '…que «{campaign}» espera a su héroe. ¿Retomamos?',
        when: (c) => c.campaign !== null,
      },
    ],
  },
]

/** «Minoxidil», «Minoxidil y Leer», «Minoxidil, Leer y Correr», «Minoxidil, Leer y 3 más». */
export function namesList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  if (names.length <= 3) return `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`
  return `${names.slice(0, 2).join(', ')} y ${names.length - 2} más`
}

const HABIT_BODIES = [
  'Tu hábito de hoy te espera. Márcalo en la app para cuidar tu racha.',
  'Es la hora. Hazlo aunque sea en su versión mínima: cuenta igual.',
  'Pequeño pero diario: así se construye. Márcalo cuando lo hagas.',
]

/** Número estable a partir de un texto: el mismo día y momento siempre elige el mismo mensaje. */
function hash(text: string): number {
  let value = 0
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
  return value
}

const fill = (text: string, context: Context) =>
  text
    .replace('{streak}', String(context.streak))
    .replace('{campaign}', context.campaign ?? '')
    .replace('{due}', `${context.due} ${context.due === 1 ? 'misión' : 'misiones'}`)
    .replace('{pending}', context.pending)
    .replace('{days}', String(context.days))

const pick = (messages: Message[], context: Context, seed: string) => {
  const options = messages.filter((message) => !message.when || message.when(context))
  return options[hash(seed) % options.length]
}

function at(day: GameDay, time: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return new Date(year, month - 1, date + (hour < 4 ? 1 : 0), hour, minute)
}

/** Los avisos de los próximos 7 días. `enabled` apaga los empujoncitos; hábitos y misiones con fecha siempre avisan. */
export async function getNotificationPlan(db: GameDatabase, now = new Date()) {
  const today = gameDayOf(now)
  const settings = await getNotificationSettings(db)
  const level: NotificationLevel = settings.enabled ? (settings.level ?? 'medium') : 'low'
  const items: PlannedNotification[] = []

  // Hábitos con hora: el texto cambia según el día.
  // Mensajes con personalidad escritos por la IA (si están activados y ya se generaron).
  const aiNudges = settings.enabled && settings.aiMessages ? await getAiNudges(db) : null
  const aiFor = (id: string, seed: string) => {
    const options = aiNudges?.messages[id]
    return options?.length ? options[hash(seed) % options.length] : null
  }

  const habitPlan = await getReminderPlan(db, now)
  let habitId: number = NOTIFICATION_IDS.habit.from
  for (const habit of habitPlan) {
    for (const date of habit.at) {
      if (habitId > NOTIFICATION_IDS.habit.to) break
      const ai = aiFor(habit.habitId, `${habit.habitId}${date.getTime()}`)
      items.push({
        id: habitId++,
        group: 'habit',
        at: date,
        title: ai?.title ?? `${habit.emoji ? `${habit.emoji} ` : ''}${habit.title}`,
        // Con ancla, el aviso la recuerda: lo que ya haces es la señal.
        body:
          ai?.body ??
          (habit.anchor
            ? `Después de ${habit.anchor}, te toca. Hazlo aunque sea en su versión mínima.`
            : HABIT_BODIES[hash(`${habit.habitId}${date.getTime()}`) % HABIT_BODIES.length]),
        target: { kind: 'habit', id: habit.habitId },
      })
    }
  }

  // Misiones con fecha límite. Más nivel, más avisos: el día anterior, 2 horas antes y si se pasó.
  const quests = await db.sideQuests.toArray()
  const campaigns = await db.campaigns.toArray()
  const locked = new Set<string>()
  for (const campaign of campaigns) {
    const campaignQuests = quests.filter((quest) => quest.campaignId === campaign.id)
    const state = campaignState(campaign.acts, campaignQuests)
    for (const quest of campaignQuests) if (state.locks.get(quest.id)) locked.add(quest.id)
  }
  const open = quests.filter(
    (quest) => quest.due && !isResolved(quest) && !locked.has(quest.id) && quest.due.day <= addDays(today, PLAN_DAYS),
  )
  let questId: number = NOTIFICATION_IDS.quest.from
  const addQuest = (date: Date, title: string, body: string, id: string, urgent = false) => {
    if (date <= now || questId > NOTIFICATION_IDS.quest.to) return
    items.push({ id: questId++, group: 'quest', at: date, title, body, target: { kind: 'sideQuest', id }, urgent })
  }
  for (const quest of open) {
    const due = quest.due!
    const moment = dueMoment(due)
    if (due.time) {
      addQuest(moment, `⏰ Vence ahora: ${quest.title}`, 'Es la hora que te pusiste. ¡A completarla!', quest.id, true)
      if (level === 'high') {
        addQuest(
          new Date(moment.getTime() - 2 * 3_600_000),
          `⚔️ En 2 horas vence: ${quest.title}`,
          'Todavía estás a tiempo. Ábrela y empieza.',
          quest.id,
          true,
        )
      }
    } else {
      addQuest(at(due.day, '10:00'), `📅 Hoy vence: ${quest.title}`, 'Tienes hasta el final del día.', quest.id, true)
    }
    if (level !== 'low') {
      addQuest(
        at(addDays(due.day, -1), '19:00'),
        `Mañana vence: ${quest.title}`,
        'Planea cuándo la vas a hacer.',
        quest.id,
      )
    }
    if (level === 'high') {
      addQuest(
        at(addDays(due.day, 1), '10:00'),
        `⚠️ Se te pasó: ${quest.title}`,
        'Todavía puedes hacerla, o cámbiale la fecha.',
        quest.id,
        true,
      )
    }
  }

  // Empujoncitos del día, solo con los avisos activados.
  if (settings.enabled) {
    const hud = await getHud(db, today)
    const active = campaigns.find((campaign) =>
      quests.some((quest) => quest.campaignId === campaign.id && !isResolved(quest)),
    )
    // Qué hábitos tocan cada día (los de hoy, sin los que ya marcaste). Los de «N veces por semana» no se nombran.
    const habits = (await db.habits.toArray())
      .filter((habit) => habit.archivedDay === null && habit.frequency.kind !== 'timesPerWeek')
      .sort((a, b) => a.order - b.order)
    const markedToday = new Set((await db.habitLogs.where('day').equals(today).toArray()).map((log) => log.habitId))
    const pendingOn = (day: GameDay) =>
      namesList(
        habits
          .filter((habit) => isScheduledOn(habit, day) && !(day === today && markedToday.has(habit.id)))
          .map((habit) => habit.title),
      )
    // ¿Ya avanzaste algo hoy? Entonces la noche felicita y la tarde no insiste.
    const fulfilledToday = (await db.xpEvents.where('day').equals(today).count()) > 0
    const base = {
      streak: hud.streak,
      campaign: active?.title ?? null,
      due: open.filter((quest) => daysBetween(today, quest.due!.day) <= 2).length,
    }

    let nudgeId: number = NOTIFICATION_IDS.nudge.from
    for (let offset = 0; offset < PLAN_DAYS; offset++) {
      const day = addDays(today, offset)
      const context: Context = { ...base, pending: pendingOn(day), days: offset }
      for (const slot of SLOTS_BY_LEVEL[level]) {
        const date = at(day, settings[slot])
        if (date <= now || nudgeId > NOTIFICATION_IDS.nudge.to) continue
        const seed = `${day}${slot}`
        let message: Message
        const comeback = COMEBACK.filter((stage) => offset >= stage.from).at(-1)
        // Si no abres la app, un solo aviso al día (el primero del nivel): insistir más molesta.
        if (comeback && slot !== SLOTS_BY_LEVEL[level][0]) continue
        // Con mensajes de la IA, los «te extrañamos» hablan de uno de tus hábitos o campañas.
        const aiPool = aiNudges ? Object.values(aiNudges.messages).flat() : []
        if (comeback && aiPool.length > 0) message = aiPool[hash(day) % aiPool.length]
        else if (comeback) message = pick(comeback.messages, context, day)
        else if (offset === 0 && fulfilledToday && slot === 'afternoon') continue
        else if (offset === 0 && fulfilledToday && slot === 'night') message = pick(CELEBRATIONS, context, seed)
        else if (offset === 0 && slot === 'night' && context.pending) message = MISSING
        else message = pick(MESSAGES[slot], context, seed)
        items.push({
          id: nudgeId++,
          group: 'nudge',
          at: date,
          title: fill(message.title, context),
          body: fill(message.body, context),
          target: { kind: 'today' },
        })
      }
    }
  }

  // Lo ya hecho (misiones terminadas, hábitos marcados hoy): su aviso se quita de la barra si ya había llegado.
  const done = [
    ...quests.filter((quest) => quest.due && isResolved(quest)).map((quest) => quest.id),
    ...(await db.habitLogs.where('day').equals(today).toArray()).map((log) => log.habitId),
  ]

  return {
    enabled: settings.enabled,
    level,
    backup: settings.enabled && settings.weeklyBackupReminder,
    items: items.sort((a, b) => a.at.getTime() - b.at.getTime()),
    done,
  }
}

export type NotificationPlan = Awaited<ReturnType<typeof getNotificationPlan>>
