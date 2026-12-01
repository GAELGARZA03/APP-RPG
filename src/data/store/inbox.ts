// Centro de notificaciones: guarda cada aviso programado con su hora. Los que ya llegaron se ven en la app hasta
// que los borras; los que aún no llegan se reemplazan cada vez que se reprograma.
import type { GameDatabase, InboxItem } from '../db'
import type { PlannedNotification } from './notificationPlan'

/** Los avisos viejos se borran solos después de 30 días. */
const KEEP_DAYS = 30

function hash(text: string): string {
  let value = 0
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
  return value.toString(36)
}

export const inboxId = (item: Pick<PlannedNotification, 'group' | 'at' | 'title'>) =>
  `${item.group}:${item.at.getTime()}:${hash(item.title)}`

/** Reemplaza los avisos futuros por los del plan; los que ya llegaron se quedan. */
export async function syncInbox(db: GameDatabase, items: PlannedNotification[], now = new Date()): Promise<void> {
  const time = now.getTime()
  await db.transaction('rw', db.inbox, async () => {
    await db.inbox.where('at').above(time).delete()
    await db.inbox
      .where('at')
      .below(time - KEEP_DAYS * 86_400_000)
      .delete()
    await db.inbox.bulkPut(
      items
        .filter((item) => item.at.getTime() > time)
        .map((item): InboxItem => ({
          id: inboxId(item),
          group: item.group,
          notificationId: item.id,
          at: item.at.getTime(),
          title: item.title,
          body: item.body,
          target: item.target,
        })),
    )
  })
}

/** Los avisos que ya llegaron, del más reciente al más viejo. */
export async function getInbox(db: GameDatabase, now = new Date()): Promise<InboxItem[]> {
  return (await db.inbox.where('at').belowOrEqual(now.getTime()).toArray()).sort((a, b) => b.at - a.at)
}

export async function countUnread(db: GameDatabase, now = new Date()): Promise<number> {
  return db.inbox
    .where('at')
    .belowOrEqual(now.getTime())
    .filter((item) => !item.read)
    .count()
}

/** Al abrir el centro, todo lo que ya llegó queda como visto (se quita el número de la campana). */
export async function markInboxRead(db: GameDatabase, now = new Date()): Promise<void> {
  await db.inbox
    .where('at')
    .belowOrEqual(now.getTime())
    .modify((item) => void (item.read = true))
}

export async function deleteInboxItem(db: GameDatabase, id: string): Promise<void> {
  await db.inbox.delete(id)
}

/** «Borrar todas»: solo las que ya llegaron; las que vienen siguen programadas. */
export async function clearInbox(db: GameDatabase, now = new Date()): Promise<void> {
  await db.inbox.where('at').belowOrEqual(now.getTime()).delete()
}
