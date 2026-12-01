import { Capacitor } from '@capacitor/core'
import { LocalNotifications, Weekday, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { NOTIFICATION_IDS, type PlannedNotification } from '../data/store/notificationPlan'
import { inboxId } from '../data/store/inbox'

export const notificationsSupported = Capacitor.isNativePlatform()

// El sonido de un canal no se puede cambiar una vez creado: por eso el canal con sonido propio tiene otro id
// y el anterior («recordatorios», con el sonido normal) se borra.
const CHANNEL_ID = 'recordatorios-rpg'
const OLD_CHANNEL_ID = 'recordatorios'
/** Sonido propio de la app (android/app/src/main/res/raw/rlrpg_aviso.wav), para reconocer sus avisos. */
const SOUND = 'rlrpg_aviso.wav'
const TEST_NOTIFICATION_ID = 99

/** Ids de los avisos fijos de versiones anteriores (mañana, tarde y noche): ahora cambian cada día. */
const LEGACY_SLOT_IDS = [1, 2, 3]

const WEEKLY_BACKUP = {
  id: 4,
  title: 'Respaldo semanal',
  body: 'Exporta un respaldo de tu progreso desde Ajustes.',
  schedule: { weekday: Weekday.Sunday, hour: 20, minute: 0 },
}

export type PermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported'

export async function getNotificationPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported'
  const { display } = await LocalNotifications.checkPermissions()
  return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt'
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported'
  const { display } = await LocalNotifications.requestPermissions()
  return display === 'granted' ? 'granted' : 'denied'
}

/** Canal de prioridad máxima: el aviso salta encima de la pantalla (misiones por vencer). */
const URGENT_CHANNEL_ID = 'urgentes-rpg'

async function ensureChannel() {
  await LocalNotifications.createChannel({
    id: URGENT_CHANNEL_ID,
    name: 'Misiones por vencer',
    description: 'Avisos emergentes cuando una misión con fecha límite está por vencer.',
    importance: 5,
    visibility: 1,
    sound: SOUND,
    vibration: true,
  })
  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Recordatorios de Real Life RPG',
    description: 'Hábitos, misiones y respaldo, con el sonido de la app.',
    importance: 4,
    visibility: 1,
    sound: SOUND,
  })
  await LocalNotifications.deleteChannel({ id: OLD_CHANNEL_ID }).catch(() => {})
}

export async function sendTestNotification(): Promise<void> {
  await ensureChannel()
  await LocalNotifications.schedule({
    notifications: [
      {
        id: TEST_NOTIFICATION_ID,
        title: 'Prueba de Real Life RPG',
        body: 'Así se verán tus recordatorios.',
        channelId: CHANNEL_ID,
        sound: SOUND,
        schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
      },
    ],
  })
}

/** Android 12+ pide un permiso aparte para que las alarmas suenen a la hora exacta. */
export async function getExactAlarmGranted(): Promise<boolean | null> {
  if (Capacitor.getPlatform() !== 'android') return null
  const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting()
  return exact_alarm === 'granted'
}

export async function openExactAlarmSettings(): Promise<void> {
  await LocalNotifications.changeExactNotificationSetting()
}

/** Lo que hay que programar (ver `getNotificationPlan`). */
export interface NotificationSync {
  items: PlannedNotification[]
  backup: boolean
  /** Ids de misiones y hábitos ya hechos: sus avisos que ya llegaron se quitan de la barra. */
  done: string[]
}

const RANGES = Object.values(NOTIFICATION_IDS)
const inRange = (id: number) => RANGES.some((range) => id >= range.from && id <= range.to)

let queue: Promise<unknown> = Promise.resolve()

/**
 * Reprograma todos los avisos de la app según el plan. Una reprogramación a la vez: si dos se cruzaran
 * (guardar y marcar casi al mismo tiempo), una podría cancelar lo que la otra acaba de programar.
 */
export function syncNotifications(plan: NotificationSync): Promise<'scheduled' | 'no-permission' | 'unsupported'> {
  const next = queue.then(() => replaceAll(plan))
  queue = next.catch(() => undefined)
  return next
}

async function replaceAll(plan: NotificationSync): Promise<'scheduled' | 'no-permission' | 'unsupported'> {
  if (!notificationsSupported) return 'unsupported'
  const pending = await LocalNotifications.getPending()
  const old = pending.notifications.filter(
    (item) => inRange(item.id) || LEGACY_SLOT_IDS.includes(item.id) || item.id === WEEKLY_BACKUP.id,
  )
  if (old.length > 0) await LocalNotifications.cancel({ notifications: old.map(({ id }) => ({ id })) })

  // Si ya hiciste algo, su aviso se quita también de la barra de notificaciones.
  if (plan.done.length > 0) {
    const delivered = await LocalNotifications.getDeliveredNotifications().catch(() => ({ notifications: [] }))
    const stale = delivered.notifications.filter(
      (item) => inRange(item.id) && plan.done.includes((item.extra as { target?: { id?: string } })?.target?.id ?? ''),
    )
    if (stale.length > 0) {
      await LocalNotifications.removeDeliveredNotificationsById({ ids: stale.map((item) => item.id) }).catch(() => {})
    }
  }

  if (plan.items.length === 0 && !plan.backup) return 'scheduled'
  let permission = await getNotificationPermission()
  if (permission === 'prompt') permission = await requestNotificationPermission()
  if (permission !== 'granted') return 'no-permission'

  await ensureChannel()
  const notifications: LocalNotificationSchema[] = plan.items.map((item) => ({
    id: item.id,
    title: item.title,
    body: item.body,
    largeBody: item.body,
    channelId: item.urgent ? URGENT_CHANNEL_ID : CHANNEL_ID,
    sound: SOUND,
    schedule: { at: item.at, allowWhileIdle: true },
    extra: { target: item.target, inboxId: inboxId(item) },
  }))
  if (plan.backup) {
    notifications.push({
      id: WEEKLY_BACKUP.id,
      title: WEEKLY_BACKUP.title,
      body: WEEKLY_BACKUP.body,
      channelId: CHANNEL_ID,
      sound: SOUND,
      schedule: { on: WEEKLY_BACKUP.schedule, allowWhileIdle: true },
      extra: { target: { kind: 'today' } },
    })
  }
  if (notifications.length > 0) await LocalNotifications.schedule({ notifications })
  return 'scheduled'
}
