import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Bell,
  BellRing,
  Camera,
  ChevronRight,
  Gift,
  Lock,
  Menu,
  NotebookPen,
  NotebookTabs,
  PartyPopper,
  Repeat,
  Skull,
  Sparkles,
  Star,
  Sun,
  Swords,
  type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { toast, Toaster } from 'sonner'
import { generateNextAct } from './ai/actRunner'
import { db } from './data/appDb'
import type { Habit, Campaign, NotificationTarget, SideQuest } from './data/db'
import type { GameDay } from './game/gameDay'
import {
  archiveHabit,
  checkGoalRewards,
  createHabit,
  createCampaign,
  createSideQuest,
  deleteCampaign,
  deleteSideQuest,
  getHud,
  countUnread,
  getNotificationPlan,
  syncInbox,
  updateCampaign,
  updateHabit,
  getTaskDetail,
  updateSideQuest,
  type ActCompletion,
  type Outcome,
  type TaskDetailView,
  type TaskRef,
} from './data/gameStore'
import { getCosmetics, getNotificationSettings, getPrefs, getProfile } from './data/settings'
import { effectiveCosmetics, THEMES, titleName, unlocksBetween } from './game/cosmetics'
import { goldForXp } from './game/rules'
import { haptic, setHapticsEnabled } from './platform/haptics'
import { isTestBuild } from './platform/build'
import { notificationsSupported, syncNotifications } from './platform/notifications'
import { ensureAiNudges } from './ai/aiNudges'
import { LocalNotifications } from '@capacitor/local-notifications'
import { ActCelebration } from './ui/ActCelebration'
import { runBack, runCloser } from './ui/backStack'
import { FormSheet, type FormSheetProps } from './ui/FormSheet'
import { cn } from './ui/kit/cn'
import {
  CampaignMap,
  GeneratorSheet,
  JournalTab,
  NotebookTab,
  preloadScreens,
  ReviewSheet,
  ShopScreen,
  HabitDetailScreen,
  InboxScreen,
  LibraryScreen,
  RouteScreen,
  SkillTreeScreen,
} from './ui/lazyScreens'
import { Logo } from './ui/kit/Logo'
import { SideMenu } from './ui/menu/SideMenu'
import { StreakSheet } from './ui/StreakSheet'
import { MissionsTab } from './ui/MissionsTab'
import { HabitsSheet } from './ui/notebook/HabitsSheet'
import { Screen } from './ui/Screen'
import { ProfileTab } from './ui/ProfileTab'
import { ProfileSheet } from './ui/settings/ProfileSheet'
import { SettingsSectionSheet, SettingsTab, type SettingsSection } from './ui/settings/SettingsTab'
import { TaskDetail } from './ui/TaskDetail'
import { playComplete, playLevelUp, setSoundPack } from './ui/sound'
import { LevelUpCelebration, type LevelUp } from './ui/celebrate/LevelUp'
import { TodayTab } from './ui/TodayTab'
import { useGameDay } from './ui/useGameDay'

type Tab = 'today' | 'missions' | 'notebook' | 'journal'

// Cuatro pestañas: lo demás (Perfil, Ajustes, reglas…) vive en el menú del logotipo.
const TABS: Array<{ id: Tab; label: string; icon: LucideIcon }> = [
  { id: 'today', label: 'Hoy', icon: Sun },
  { id: 'missions', label: 'Misiones', icon: Swords },
  { id: 'notebook', label: 'Libreta', icon: NotebookTabs },
  { id: 'journal', label: 'Bitácora', icon: NotebookPen },
]

type Sheet =
  | { kind: 'newHabit' }
  | { kind: 'editHabit'; habit: Habit }
  | { kind: 'newCampaign' }
  | { kind: 'editCampaign'; campaign: Campaign }
  | { kind: 'newQuest'; campaignId: string | null; askEvidence?: boolean }
  | { kind: 'editQuest'; quest: SideQuest; askEvidence: boolean }
  | { kind: 'generate' }
  | { kind: 'settings'; section: SettingsSection }
  | { kind: 'profile' }
  | { kind: 'review'; weekStart: GameDay }
  | { kind: 'habits' }
  | { kind: 'streak' }

/** Pantallas completas que se abren sobre las pestañas. */
type FullScreen =
  | { kind: 'map'; campaignId: string }
  | { kind: 'tree'; from?: 'profile' }
  | { kind: 'settings' }
  | { kind: 'profile' }
  | { kind: 'shop' }
  | { kind: 'route' }
  | { kind: 'library' }
  | { kind: 'habit'; habitId: string }
  | { kind: 'inbox' }

type FormSheetKind = Exclude<Sheet, { kind: 'generate' | 'settings' | 'profile' | 'review' | 'habits' | 'streak' }>

const CAMPAIGN_EVIDENCE_HINT =
  'Sus misiones no se completan hasta que subas una foto o un video. Puedes apagarlo en cada misión al editarla.'
const QUEST_EVIDENCE_HINT = 'No se completa hasta que subas una foto o un video.'

function sheetProps(sheet: FormSheetKind): Omit<FormSheetProps, 'onClose'> {
  switch (sheet.kind) {
    case 'newHabit':
      return {
        heading: 'Nuevo hábito',
        submitLabel: 'Crear',
        initialDifficulty: 1,
        withDetails: true,
        habit: {},
        onSubmit: async (values) => void (await createHabit(db, values)),
      }
    case 'editHabit':
      return {
        heading: 'Editar hábito',
        submitLabel: 'Guardar',
        initialTitle: sheet.habit.title,
        initialDifficulty: sheet.habit.difficulty,
        withDetails: true,
        initialDescription: sheet.habit.description,
        initialSteps: sheet.habit.steps,
        habit: {
          emoji: sheet.habit.emoji,
          frequency: sheet.habit.frequency,
          reminder: sheet.habit.reminder,
          anchor: sheet.habit.anchor,
          celebration: sheet.habit.celebration,
        },
        onSubmit: (values) => updateHabit(db, sheet.habit.id, values),
        danger: {
          label: 'Archivar hábito',
          confirmLabel: 'Toca otra vez para archivar (conservas el XP)',
          action: () => archiveHabit(db, sheet.habit.id),
        },
      }
    case 'newCampaign':
      return {
        heading: 'Nueva campaña',
        submitLabel: 'Crear',
        evidence: { value: false, hint: CAMPAIGN_EVIDENCE_HINT },
        onSubmit: async ({ title, askEvidence }) => void (await createCampaign(db, title, new Date(), askEvidence)),
      }
    case 'editCampaign':
      return {
        heading: 'Editar campaña',
        submitLabel: 'Guardar',
        initialTitle: sheet.campaign.title,
        evidence: { value: sheet.campaign.askEvidence ?? false, hint: CAMPAIGN_EVIDENCE_HINT },
        onSubmit: ({ title, askEvidence }) =>
          updateCampaign(db, sheet.campaign.id, { title, ...(askEvidence !== undefined ? { askEvidence } : {}) }),
        danger: {
          label: 'Borrar campaña',
          confirmLabel: 'Toca otra vez: se borran sus misiones, evidencias y su rama del árbol (conservas el XP)',
          action: () => deleteCampaign(db, sheet.campaign.id),
        },
      }
    case 'newQuest':
      return {
        heading: sheet.campaignId ? 'Nueva misión de la campaña' : 'Nueva Side Quest suelta',
        submitLabel: 'Crear',
        initialDifficulty: 2,
        withDetails: true,
        quest: {},
        evidence: { value: sheet.askEvidence ?? false, hint: QUEST_EVIDENCE_HINT },
        onSubmit: async (values) =>
          void (await createSideQuest(db, {
            ...values,
            campaignId: sheet.campaignId,
          })),
      }
    case 'editQuest':
      return {
        heading: sheet.quest.campaignId ? 'Editar misión' : 'Editar Side Quest',
        submitLabel: 'Guardar',
        initialTitle: sheet.quest.title,
        initialDifficulty: sheet.quest.difficulty,
        withDetails: true,
        initialDescription: sheet.quest.description,
        initialSteps: sheet.quest.steps,
        quest: { due: sheet.quest.due },
        evidence: { value: sheet.askEvidence, hint: QUEST_EVIDENCE_HINT },
        onSubmit: (values) => updateSideQuest(db, sheet.quest.id, values),
        danger: {
          label: 'Borrar Side Quest',
          confirmLabel: 'Toca otra vez para borrar (conservas el XP)',
          action: () => deleteSideQuest(db, sheet.quest.id),
        },
      }
  }
}

/** Frases de celebración de la app cuando el hábito no tiene una propia. */
const CELEBRATIONS = [
  '¡Eso{name}! Un día más',
  'Así se construye{name}',
  '¡Bien{name}! Otro voto por quien quieres ser',
  '{habit}: listo. ¡Sigue así!',
  'Pequeño pero diario: ¡eso cuenta!',
]

function celebrationFor(habit: string, name: string): string {
  const text = CELEBRATIONS[Math.floor(Math.random() * CELEBRATIONS.length)]
  return text.replace('{name}', name ? `, ${name.split(' ')[0]}` : '').replace('{habit}', habit)
}

const TOAST_OFFSET = { bottom: 'calc(env(safe-area-inset-bottom) + 84px)' }

export function App() {
  const today = useGameDay()
  const hud = useLiveQuery(() => getHud(db, today), [today])
  const notificationSettings = useLiveQuery(() => getNotificationSettings(db), [])
  const cosmeticChoice = useLiveQuery(() => getCosmetics(db), [])
  const profile = useLiveQuery(() => getProfile(db), [])
  const prefs = useLiveQuery(() => getPrefs(db), [])
  const cosmetics = hud && cosmeticChoice ? effectiveCosmetics(cosmeticChoice, hud.level) : null
  const [tab, setTab] = useState<Tab>('today')
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [detail, setDetail] = useState<{ ref: TaskRef; initial: TaskDetailView } | null>(null)
  const [screen, setScreen] = useState<FullScreen | null>(null)
  const [celebration, setCelebration] = useState<ActCompletion | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [levelUp, setLevelUp] = useState<LevelUp | null>(null)
  const [diaryFocus, setDiaryFocus] = useState<{ day: GameDay; key: number } | undefined>(undefined)
  const previousLevel = useRef<number | null>(null)
  const covered = screen !== null || detail !== null || celebration !== null || levelUp !== null || menuOpen

  const closeDetail = useCallback(
    (taskId: string) => setDetail((current) => (current?.ref.id === taskId ? null : current)),
    [],
  )
  // Una pantalla abierta desde otra (el árbol desde el Perfil) vuelve a esa al cerrarse.
  const closeScreen = useCallback(
    () => setScreen((current) => (current?.kind === 'tree' && current.from ? { kind: current.from } : null)),
    [],
  )

  /** Abre la Bitácora en el diario de ese día. */
  function openDiary(day: GameDay) {
    setDiaryFocus({ day, key: Date.now() })
    setTab('journal')
  }

  // Se cargan los datos antes de abrir: así la tarjeta crece una sola vez, ya con su contenido.
  async function openDetail(ref: TaskRef) {
    const initial = await getTaskDetail(db, ref, today)
    if (initial) setDetail({ ref, initial })
  }

  /** Lo que abre una notificación (desde Android o desde el centro de notificaciones). */
  function openTarget(target: NotificationTarget) {
    setScreen(null)
    setTab('today')
    if (target.kind !== 'today') void openDetail(target)
  }
  // El listener de Android se registra una vez: así siempre usa la versión más reciente de `openTarget`.
  const openTargetRef = useRef(openTarget)
  openTargetRef.current = openTarget

  /** Respuesta a completar, saltar o marcar un objetivo: aviso, sonido, vibración y celebración de acto. */
  function handleOutcome(outcome: Outcome, ref: TaskRef, fromDetail: boolean) {
    if (outcome.blocked === 'evidence') {
      toast(outcome.boss ? 'El jefe pide evidencia' : 'Esta misión pide evidencia', {
        description: `Agrega una foto o ${outcome.media ? 'un video' : 'una nota'} para ${outcome.boss ? 'derrotarlo' : 'completarla'}.`,
        icon: outcome.boss ? (
          <Skull aria-hidden className="size-5 text-ember" />
        ) : (
          <Camera aria-hidden className="size-5 text-ember" />
        ),
        // Es una advertencia: borde del color de aviso, no el verde de las recompensas.
        className: 'border-ember/60!',
        duration: 3500,
      })
      if (!fromDetail) void openDetail(ref)
      return
    }
    if (outcome.blocked === 'session') {
      toast('Ya practicaste hoy', {
        description: 'Es una sesión por día: vuelve mañana para la siguiente.',
        icon: <Repeat aria-hidden className="size-5 text-info" />,
        duration: 2500,
      })
      return
    }
    if (outcome.blocked === 'locked') {
      toast('Misión bloqueada', {
        description: 'Completa lo anterior para desbloquearla.',
        icon: <Lock aria-hidden className="size-5 text-muted" />,
        className: 'border-ember/60!',
        duration: 2500,
      })
      return
    }
    if (!outcome.ok) return

    if (outcome.xp > 0) {
      playComplete()
      haptic(outcome.boss ? 'boss' : 'complete')
      const gold = goldForXp(outcome.xp)
      const reward = `+${outcome.xp} XP${gold > 0 ? ` · +${gold} de oro` : ''}`
      const session =
        outcome.session && outcome.session.done < outcome.session.total
          ? `Sesión ${outcome.session.done} de ${outcome.session.total} · `
          : ''
      // Un hábito celebra con su frase (o una de la app con tu nombre); el XP va debajo.
      if (ref.kind === 'habit') {
        void db.habits.get(ref.id).then((habit) => {
          toast(habit?.celebration || celebrationFor(habit?.title ?? '', profile?.name ?? ''), {
            description: reward,
            icon: <PartyPopper aria-hidden className="size-5 text-signal" />,
            duration: 2200,
          })
        })
        return void announceEarnedRewards()
      }
      toast(outcome.boss ? `¡Jefe derrotado! ${reward}` : `${session}${reward}`, {
        icon: outcome.boss ? (
          <Skull aria-hidden className="size-5 text-ember" />
        ) : (
          <Star aria-hidden className="size-5 text-signal" />
        ),
        duration: fromDetail ? 1800 : 4000,
        // Desde una fila se ofrece dejar evidencia; en el detalle la bitácora ya está a la vista.
        action: !fromDetail ? { label: 'Añadir evidencia', onClick: () => void openDetail(ref) } : undefined,
      })
    }
    if (outcome.act) {
      playLevelUp()
      haptic('unlock')
      setCelebration(outcome.act)
    }
    void announceEarnedRewards()
  }

  /** Premios por meta que se acaban de cumplir: aviso, vibración y quedan listos en la tienda. */
  async function announceEarnedRewards() {
    for (const reward of await checkGoalRewards(db, today)) {
      haptic('unlock')
      toast(`¡Ganaste tu premio! ${reward.emoji ?? '🎁'} ${reward.title}`, {
        description: reward.goal?.label,
        icon: <Gift aria-hidden className="size-5 text-gold" />,
        duration: 6000,
        action: { label: 'Ir a la tienda', onClick: () => setScreen({ kind: 'shop' }) },
      })
    }
  }

  // Al abrir la app o cambiar de día también se revisan (por ejemplo, una racha que se cumplió ayer).
  useEffect(() => {
    void announceEarnedRewards()
  }, [today])

  // Las pantallas pesadas no van en el paquete inicial; se descargan en cuanto la app queda libre.
  useEffect(() => preloadScreens(), [])

  useEffect(() => {
    if (!hud) return
    const previous = previousLevel.current
    if (previous !== null && hud.level > previous) {
      playLevelUp()
      haptic('levelUp')
      const unlocked = unlocksBetween(previous, hud.level)
      setLevelUp({ from: previous, to: hud.level, unlocked })
    }
    previousLevel.current = hud.level
  }, [hud])

  // Aplica el tema y los sonidos elegidos (solo si están desbloqueados).
  const themeId = cosmetics?.theme
  const soundId = cosmetics?.sound
  useEffect(() => {
    if (!themeId) return
    document.documentElement.dataset.theme = themeId
    const background = THEMES.find((theme) => theme.id === themeId)?.swatch[0]
    if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }, [themeId])
  useEffect(() => {
    if (soundId) setSoundPack(soundId)
  }, [soundId])

  useEffect(() => {
    if (prefs) setHapticsEnabled(prefs.haptics)
  }, [prefs])

  // Cada pestaña empieza desde arriba, no donde se quedó la anterior.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [tab])

  // Avisos (hábitos, misiones con fecha y empujoncitos del día): se reprograman cuando cambia algo o al volver
  // a la app, y quedan anotados en el centro de notificaciones.
  const [planTick, setPlanTick] = useState(0)
  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && setPlanTick((value) => value + 1)
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])
  const notificationPlan = useLiveQuery(() => getNotificationPlan(db, new Date()), [today, planTick])
  // En la app de pruebas no suena nada a menos que actives los avisos en Ajustes: así sus datos de prueba
  // no te mandan avisos como si fueran tu app.
  const [testBuild, setTestBuild] = useState<boolean | null>(null)
  useEffect(() => {
    void isTestBuild().then(setTestBuild)
  }, [])
  const muted = testBuild === true && notificationPlan?.enabled === false
  const planKey = notificationPlan
    ? JSON.stringify([
        muted,
        notificationPlan.backup,
        notificationPlan.done,
        notificationPlan.items.map((item) => [item.id, item.at.getTime(), item.title, item.urgent]),
      ])
    : null
  useEffect(() => {
    if (!notificationPlan || testBuild === null) return
    const plan = muted ? { items: [], backup: false, done: notificationPlan.done } : notificationPlan
    syncNotifications(plan).catch(console.error)
    syncInbox(db, plan.items).catch(console.error)
  }, [planKey, testBuild])

  // Avisos que ya llegaron y no has visto: el número de la campana. Se revisa cada minuto (llegan con la hora).
  const [minuteTick, setMinuteTick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setMinuteTick((value) => value + 1), 60_000)
    return () => clearInterval(timer)
  }, [])
  const unread = useLiveQuery(() => countUnread(db, new Date()), [minuteTick, planTick])

  // Mensajes con personalidad: si están activados, se escriben con la IA una vez por semana (o al cambiar algo).
  useEffect(() => {
    if (notificationSettings?.enabled && notificationSettings.aiMessages) void ensureAiNudges()
  }, [notificationSettings?.enabled, notificationSettings?.aiMessages, planTick])

  // Tocar una notificación abre lo que avisa (la misión, el hábito o Hoy) y la marca como vista.
  useEffect(() => {
    if (!notificationsSupported) return
    const listener = LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
      const extra = notification.extra as { target?: NotificationTarget; inboxId?: string } | undefined
      if (extra?.inboxId) void db.inbox.update(extra.inboxId, { read: true })
      if (extra?.target) openTargetRef.current(extra.target)
    })
    return () => void listener.then((handle) => handle.remove())
  }, [])

  // Botón atrás de Android: primero lo más reciente (un paso del generador, una foto, un panel),
  // luego la hoja, el detalle y la pantalla completa; al final vuelve a "Hoy" o minimiza la app.
  const handleBack = useRef(() => {})
  handleBack.current = () => {
    if (runBack() || runCloser('sheet')) return
    if (sheet) setSheet(null)
    else if (detail) {
      if (!runCloser('detail')) setDetail(null)
    } else if (screen) {
      if (!runCloser('screen')) setScreen(null)
    }
    else if (tab !== 'today') setTab('today')
    else void NativeApp.minimizeApp()
  }

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const listener = NativeApp.addListener('backButton', () => handleBack.current())
    return () => void listener.then((handle) => handle.remove())
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      {cosmetics?.crt && <div aria-hidden className="crt-overlay" />}
      {/* Fondo bajo la barra de estado para que el contenido no se vea detrás de los iconos. */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-10 h-[env(safe-area-inset-top)] bg-void" />

      {/* Con una pantalla o un detalle encima, lo de atrás no recibe toques ni lo leen los lectores de pantalla. */}
      <main
        inert={covered}
        className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+6.5rem)]"
      >
        <header className="flex items-center justify-between py-1">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
            className="-ml-1 flex items-center gap-1.5 rounded-xl py-1 pr-2 pl-1 active:bg-raised"
          >
            <Logo />
            <Menu aria-hidden className="size-4 text-muted" />
          </button>
          <button
            type="button"
            onClick={() => setScreen({ kind: 'inbox' })}
            aria-label={unread ? `Notificaciones: ${unread} sin ver` : 'Notificaciones'}
            className="relative -mr-1 grid size-11 place-items-center rounded-full text-muted active:bg-raised"
          >
            <Bell aria-hidden className="size-5" />
            {unread ? (
              <span className="absolute top-1.5 right-1 grid min-w-[18px] place-items-center rounded-full bg-ember px-1 text-[10px] leading-[18px] font-bold text-white tabular-nums">
                {unread > 9 ? '9+' : unread}
              </span>
            ) : null}
          </button>
        </header>

        {/* Solo animación de entrada: esperar la salida hacía que cambiar de pestaña se sintiera lento. */}
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="flex flex-col gap-4"
        >
          {tab === 'today' && notificationsSupported && notificationSettings?.enabled === false && (
            <button
              type="button"
              onClick={() => setScreen({ kind: 'settings' })}
              className="flex items-center gap-3 rounded-2xl border border-ember/50 bg-ember/10 p-3 text-left text-sm active:bg-ember/20"
            >
              <BellRing aria-hidden className="size-5 shrink-0 text-ember" />
              <span className="flex-1">
                <span className="block font-semibold text-ember">Activa tus recordatorios</span>
                <span className="block text-muted">Avisos para cuidar tu racha y tus misiones.</span>
              </span>
              <ChevronRight aria-hidden className="size-5 text-ember" />
            </button>
          )}
          {hud && tab === 'today' && (
            <TodayTab
              today={today}
              hud={hud}
              title={titleName(cosmetics?.title ?? 'apprentice')}
              profile={profile}
              onProfile={() => setScreen({ kind: 'profile' })}
              onCreate={() => setSheet({ kind: 'newHabit' })}
              onNotebook={() => setTab('notebook')}
              onShop={() => setScreen({ kind: 'shop' })}
              onOpenDiary={openDiary}
              onReview={(weekStart) => setSheet({ kind: 'review', weekStart })}
              onOpen={(ref) => void openDetail(ref)}
              onStreakInfo={() => setSheet({ kind: 'streak' })}
              onOutcome={handleOutcome}
            />
          )}
          {tab === 'missions' && (
            <MissionsTab
              onGenerate={() => setSheet({ kind: 'generate' })}
              onCreateCampaign={() => setSheet({ kind: 'newCampaign' })}
              onOpenCampaign={(campaignId) => setScreen({ kind: 'map', campaignId })}
              onCreateQuest={(campaignId) => setSheet({ kind: 'newQuest', campaignId })}
              onOpen={(ref) => void openDetail(ref)}
              onOutcome={handleOutcome}
            />
          )}
          {tab === 'notebook' && (
            <Suspense fallback={null}>
              <NotebookTab
                today={today}
                onManage={() => setSheet({ kind: 'habits' })}
                onRoute={() => setScreen({ kind: 'route' })}
                onOpenDiary={openDiary}
                onOpenHabit={(habitId) => setScreen({ kind: 'habit', habitId })}
                onCreate={() => setSheet({ kind: 'newHabit' })}
                onOutcome={handleOutcome}
              />
            </Suspense>
          )}
          {tab === 'journal' && (
            <Suspense fallback={null}>
              <JournalTab today={today} focus={diaryFocus} onOpen={(ref) => void openDetail(ref)} />
            </Suspense>
          )}
        </motion.div>
      </main>

      <Toaster
        // Con la pantalla de nivel encima, los avisos le taparían el botón.
        style={levelUp ? { visibility: 'hidden' } : undefined}
        position="bottom-center"
        offset={TOAST_OFFSET}
        mobileOffset={TOAST_OFFSET}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              'flex w-full items-center gap-3 rounded-2xl border border-signal/50 bg-panel px-4 py-3 text-ink shadow-xl shadow-black/40',
            title: 'font-display text-base font-semibold',
            description: 'text-sm text-muted',
            content: 'min-w-0 flex-1',
            actionButton:
              'min-h-11 shrink-0 rounded-full border border-signal/50 bg-signal/10 px-3 text-xs font-semibold text-signal',
          },
        }}
      />

      <nav
        inert={covered}
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-white/[0.06] bg-void/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
              className={cn(
                'flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold tracking-wide transition-colors',
                tab === id ? 'text-signal' : 'text-muted',
              )}
            >
              <span className="relative grid h-8 w-14 place-items-center">
                {tab === id && (
                  <motion.span
                    layoutId="tab-indicator"
                    className="absolute inset-0 rounded-full bg-signal/15 ring-1 ring-signal/30"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <Icon aria-hidden className="relative size-5" />
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      <Suspense fallback={null}>
        {screen?.kind === 'map' && (
          <CampaignMap
            key={screen.campaignId}
            campaignId={screen.campaignId}
            onClose={closeScreen}
            onOpen={(ref) => void openDetail(ref)}
            onEdit={(campaign) => setSheet({ kind: 'editCampaign', campaign })}
            onAddQuest={(campaignId, askEvidence) => setSheet({ kind: 'newQuest', campaignId, askEvidence })}
          />
        )}
        {screen?.kind === 'tree' && <SkillTreeScreen onClose={closeScreen} />}
      </Suspense>
      {screen?.kind === 'profile' && hud && cosmeticChoice && (
        <Screen title="Perfil" onClose={closeScreen}>
          <div className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-10">
            <ProfileTab
              hud={hud}
              choice={cosmeticChoice}
              onOpenTree={() => setScreen({ kind: 'tree', from: 'profile' })}
              onOpenJournal={() => {
                setScreen(null)
                setTab('journal')
              }}
              onOpenReview={(weekStart) => setSheet({ kind: 'review', weekStart })}
            />
          </div>
        </Screen>
      )}
      {screen?.kind === 'route' && (
        <Suspense fallback={null}>
          <RouteScreen today={today} onClose={closeScreen} onOpenSettings={() => setScreen({ kind: 'settings' })} />
        </Suspense>
      )}
      {screen?.kind === 'habit' && (
        <Suspense fallback={null}>
          <HabitDetailScreen
            habitId={screen.habitId}
            today={today}
            onClose={closeScreen}
            onEdit={(habit) => setSheet({ kind: 'editHabit', habit })}
          />
        </Suspense>
      )}
      {screen?.kind === 'inbox' && (
        <Suspense fallback={null}>
          <InboxScreen onClose={closeScreen} onOpen={openTarget} />
        </Suspense>
      )}
      {screen?.kind === 'library' && (
        <Suspense fallback={null}>
          <LibraryScreen onClose={closeScreen} />
        </Suspense>
      )}
      {screen?.kind === 'shop' && (
        <Suspense fallback={null}>
          <ShopScreen today={today} onClose={closeScreen} />
        </Suspense>
      )}
      {screen?.kind === 'settings' && (
        <Screen title="Ajustes" onClose={closeScreen}>
          <div className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-10">
            <SettingsTab
              hud={hud}
              title={titleName(cosmetics?.title ?? 'apprentice')}
              onOpenSection={(section) => setSheet({ kind: 'settings', section })}
              onEditProfile={() => setSheet({ kind: 'profile' })}
            />
          </div>
        </Screen>
      )}

      <AnimatePresence>
        {menuOpen && (
          <SideMenu
            onClose={() => setMenuOpen(false)}
            onSelect={(destination) => {
              setMenuOpen(false)
              // Reglas y Acerca de son las mismas secciones de Ajustes, en su hoja.
              if (
                destination === 'settings' ||
                destination === 'profile' ||
                destination === 'shop' ||
                destination === 'library'
              ) {
                setScreen({ kind: destination })
              } else setSheet({ kind: 'settings', section: destination })
            }}
          />
        )}
      </AnimatePresence>

      {detail && (
        <TaskDetail
          key={detail.ref.id}
          taskRef={detail.ref}
          initialView={detail.initial}
          today={today}
          onClose={closeDetail}
          onOutcome={handleOutcome}
          onEdit={(view) => {
            if (view.kind === 'habit') setSheet({ kind: 'editHabit', habit: view.task })
            else if (view.kind === 'sideQuest') {
              setSheet({ kind: 'editQuest', quest: view.task, askEvidence: view.evidenceRule === 'media' })
            }
          }}
        />
      )}

      <Suspense fallback={null}>
        {sheet?.kind === 'generate' && (
          <GeneratorSheet
            onClose={() => setSheet(null)}
            onOpenSettings={() => {
              setSheet(null)
              setScreen({ kind: 'settings' })
            }}
            onCreated={(campaign) => {
              playComplete()
              haptic('unlock')
              toast('Campaña creada', {
                description: campaign.title,
                icon: <Sparkles aria-hidden className="size-5 text-signal" />,
              })
              // La campaña nueva se abre directamente en su mapa.
              setScreen({ kind: 'map', campaignId: campaign.id })
            }}
          />
        )}
      </Suspense>
      {sheet?.kind === 'review' && (
        <Suspense fallback={null}>
          <ReviewSheet
            weekStart={sheet.weekStart}
            onClose={() => setSheet(null)}
            onOpenQuest={(ref) => {
              setSheet(null)
              void openDetail(ref)
            }}
            onOpenSettings={() => {
              setSheet(null)
              setScreen({ kind: 'settings' })
            }}
          />
        </Suspense>
      )}
      {sheet?.kind === 'streak' && <StreakSheet today={today} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'habits' && (
        <HabitsSheet
          today={today}
          onClose={() => setSheet(null)}
          onCreate={() => setSheet({ kind: 'newHabit' })}
          onEdit={(habit) => setSheet({ kind: 'editHabit', habit })}
        />
      )}
      {sheet?.kind === 'settings' && <SettingsSectionSheet section={sheet.section} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'profile' && <ProfileSheet onClose={() => setSheet(null)} />}
      {sheet &&
        sheet.kind !== 'generate' &&
        sheet.kind !== 'settings' &&
        sheet.kind !== 'profile' &&
        sheet.kind !== 'review' &&
        sheet.kind !== 'habits' &&
        sheet.kind !== 'streak' && (
          <FormSheet key={JSON.stringify(sheet)} {...sheetProps(sheet)} onClose={() => setSheet(null)} />
        )}

      {/* Si además se cerró una fase, primero se ve esa celebración y después el nivel. */}
      <AnimatePresence>
        {levelUp && !celebration && <LevelUpCelebration levelUp={levelUp} onClose={() => setLevelUp(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {celebration && (
          <ActCelebration
            key={`${celebration.campaignId}-${celebration.actNumber}`}
            act={celebration}
            onClose={() => setCelebration(null)}
            onContinue={() => {
              const { campaignId, next } = celebration
              setCelebration(null)
              setDetail(null)
              setScreen({ kind: 'map', campaignId })
              if (next?.planned) void generateNextAct(campaignId).then((ready) => ready && haptic('unlock'))
            }}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
