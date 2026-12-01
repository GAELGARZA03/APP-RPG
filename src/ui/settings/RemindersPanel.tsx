import { useLiveQuery } from 'dexie-react-hooks'
import { BellRing, Check } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { db } from '../../data/appDb'
import type { NotificationLevel, NotificationSettings } from '../../data/db'
import { SLOTS_BY_LEVEL } from '../../data/gameStore'
import { getNotificationSettings, saveNotificationSettings } from '../../data/settings'
import {
  getExactAlarmGranted,
  getNotificationPermission,
  notificationsSupported,
  openExactAlarmSettings,
  requestNotificationPermission,
  sendTestNotification,
  type PermissionState,
} from '../../platform/notifications'
import { isBatteryUnrestricted, requestBatteryUnrestricted } from '../../platform/power'
import { Badge } from '../kit/Badge'
import { Button } from '../kit/Button'
import { Card } from '../kit/Card'
import { SettingRow, Switch } from '../kit/controls'
import { cn } from '../kit/cn'
import { TimeField } from '../kit/TimeField'

interface DeviceStatus {
  permission: PermissionState
  battery: boolean | null
  exact: boolean | null
}

/** Estado de los permisos de Android. Se relee al volver de los ajustes del sistema. */
function useDeviceStatus() {
  const [status, setStatus] = useState<DeviceStatus | null>(null)

  const refresh = useCallback(() => {
    void Promise.all([
      getNotificationPermission().catch((): PermissionState => 'unsupported'),
      isBatteryUnrestricted().catch(() => null),
      getExactAlarmGranted().catch(() => null),
    ]).then(([permission, battery, exact]) => setStatus({ permission, battery, exact }))
  }, [])

  useEffect(() => {
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [refresh])

  return { status, refresh }
}

function PermissionRow(props: { label: string; description: string; ok: boolean | null; onFix: () => void }) {
  if (props.ok === null) return null

  return (
    <SettingRow label={props.label} description={props.description}>
      {props.ok ? (
        <Badge tone="signal">
          <Check aria-hidden />
          Listo
        </Badge>
      ) : (
        <Button size="sm" variant="outline" onClick={props.onFix}>
          Permitir
        </Button>
      )}
    </SettingRow>
  )
}

const SLOT_LABELS = { morning: 'mañana', afternoon: 'tarde', night: 'noche' } as const

const LEVELS: Array<{ id: NotificationLevel; label: string; hint: string }> = [
  {
    id: 'low',
    label: 'Bajo',
    hint: '1 aviso al día, en la noche. Misiones con fecha: solo cuando vencen.',
  },
  {
    id: 'medium',
    label: 'Medio',
    hint: '2 al día, mañana y noche. Misiones con fecha: el día antes y cuando vencen.',
  },
  {
    id: 'high',
    label: 'Alto',
    hint: '3 al día, mañana, tarde y noche. Misiones con fecha: el día antes, 2 horas antes, al vencer y si se te pasan.',
  },
]

export function RemindersPanel({ embedded, headingId }: { embedded?: boolean; headingId?: string } = {}) {
  const settings = useLiveQuery(() => getNotificationSettings(db), [])
  const { status, refresh } = useDeviceStatus()
  const [message, setMessage] = useState<string | null>(null)

  if (!notificationsSupported) {
    return (
      <Card embedded={embedded} headingId={headingId} label="Recordatorios" icon={BellRing}>
        <p className="text-sm text-muted">Los recordatorios funcionan en la app de Android.</p>
      </Card>
    )
  }

  if (!settings || !status) return null

  const save = (changes: Partial<Omit<NotificationSettings, 'id'>>) => saveNotificationSettings(db, changes)

  async function ensurePermission(): Promise<boolean> {
    const permission = status?.permission === 'granted' ? 'granted' : await requestNotificationPermission()
    refresh()
    if (permission === 'granted') return true
    setMessage('Android no dio permiso. Actívalo en Ajustes > Aplicaciones > Real Life RPG > Notificaciones.')
    return false
  }

  async function toggle(enabled: boolean) {
    setMessage(null)
    if (enabled && !(await ensurePermission())) return
    await save({ enabled })
  }

  async function test() {
    if (!(await ensurePermission())) return
    await sendTestNotification()
    setMessage('La notificación de prueba llegará en 5 segundos. Puedes bloquear la pantalla.')
  }

  const permissionLost = settings.enabled && status.permission !== 'granted'
  const level = settings.level ?? 'medium'

  return (
    <Card embedded={embedded} headingId={headingId} label="Recordatorios" icon={BellRing}>
      <SettingRow label="Avisos de la app" description="Empujoncitos que cambian cada día para que no se te pase">
        <Switch label="Avisos de la app" checked={settings.enabled} onChange={(checked) => void toggle(checked)} />
      </SettingRow>

      {permissionLost && (
        <p className="mb-2 text-sm text-ember">
          Las notificaciones están bloqueadas en Android. Actívalas en Ajustes &gt; Aplicaciones &gt; Real Life RPG.
        </p>
      )}

      <fieldset className={cn('my-2 flex flex-col gap-2', !settings.enabled && 'opacity-50')}>
        <legend className="mb-1.5 text-xs font-medium text-muted">¿Qué tanto te avisa la app?</legend>
        <div className="grid grid-cols-3 gap-2">
          {LEVELS.map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={!settings.enabled}
              aria-pressed={level === option.id}
              onClick={() => void save({ level: option.id })}
              className={cn(
                'min-h-11 rounded-xl border font-display text-sm font-semibold',
                level === option.id
                  ? 'border-signal bg-signal text-on-signal'
                  : 'border-white/[0.08] bg-void/50 text-muted',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">{LEVELS.find((option) => option.id === level)?.hint}</p>
        <div className="mt-1 flex flex-col gap-2">
          {SLOTS_BY_LEVEL[level].map((slot) => (
            <div key={slot} className="flex items-center justify-between gap-3 text-sm">
              Aviso de la {SLOT_LABELS[slot]}
              <TimeField
                label={`Aviso de la ${SLOT_LABELS[slot]}`}
                value={settings[slot]}
                onChange={(value) => void save({ [slot]: value })}
              />
            </div>
          ))}
        </div>
      </fieldset>
      <p className="mb-2 text-xs text-muted">
        Los recordatorios de cada hábito y de las misiones con fecha llegan aunque esto esté apagado. Los de misiones
        por vencer saltan en pantalla; si no lo hacen, actívalo en Android: Ajustes › Notificaciones › Real Life RPG ›
        Misiones por vencer.
      </p>

      <SettingRow label="Respaldo semanal" description="Domingo a las 20:00">
        <Switch
          label="Respaldo semanal"
          checked={settings.weeklyBackupReminder}
          onChange={(checked) => void save({ weeklyBackupReminder: checked })}
        />
      </SettingRow>

      <div className="mt-2 border-t border-line pt-2">
        <PermissionRow
          label="Batería sin límites"
          description="Para que Samsung no retrase los avisos"
          ok={status.battery}
          onFix={() => void requestBatteryUnrestricted()}
        />
        <PermissionRow
          label="Hora exacta"
          description="Para que lleguen a la hora indicada"
          ok={status.exact}
          onFix={() => void openExactAlarmSettings()}
        />
      </div>

      <Button size="sm" onClick={() => void test()} className="mt-2">
        Probar notificación
      </Button>

      {message && <p className="mt-3 text-sm text-muted">{message}</p>}
    </Card>
  )
}
