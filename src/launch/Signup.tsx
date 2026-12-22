// Registro y datos. En la maqueta nada se envía ni se guarda: cualquier botón o código deja pasar.
import { AtSign, Compass, Mail, Map as MapIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../ui/kit/Button'
import { Input } from '../ui/kit/controls'
import { LogoMark } from '../ui/kit/Logo'
import { NAMES } from './names'
import { Chips, OptionCard, Question } from './pieces'
import { StepScreen } from './StepScreen'

export function Welcome(props: { onProvider: () => void; onEmail: () => void; onReturning: () => void }) {
  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col px-5 pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <LogoMark className="size-24 drop-shadow-[0_0_24px_var(--color-signal)]" />
        <h1 className="font-display text-4xl font-semibold">{NAMES.app}</h1>
        <p className="text-muted">{NAMES.slogan}</p>
      </div>
      <div className="flex flex-col gap-2.5">
        <Button variant="primary" className="min-h-13 text-base" onClick={props.onProvider}>
          Continuar con Google
        </Button>
        <Button className="min-h-13 text-base" onClick={props.onProvider}>
          Continuar con Apple
        </Button>
        <Button className="min-h-13 text-base" onClick={props.onEmail}>
          <Mail aria-hidden />
          Usar mi correo
        </Button>
        <Button variant="ghost" onClick={props.onReturning}>
          Ya tengo cuenta
        </Button>
        <p className="text-center text-xs text-muted">Maqueta: nada se envía ni se guarda.</p>
      </div>
    </main>
  )
}

/** Correo con código en lugar de contraseña: no hay nada que recordar ni que recuperar. */
export function EmailStep(props: { onBack: () => void; onDone: () => void }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const valid = sent ? code.length === 6 : /\S+@\S+\.\S+/.test(email)

  return (
    <StepScreen
      title={sent ? 'Escribe tu código' : '¿Cuál es tu correo?'}
      hint={
        sent
          ? `Lo mandamos a ${email}. En la maqueta sirve cualquiera de 6 números.`
          : 'Te mandamos un código, sin contraseñas.'
      }
      onBack={sent ? () => setSent(false) : props.onBack}
      footer={
        <Button variant="primary" size="lg" disabled={!valid} onClick={() => (sent ? props.onDone() : setSent(true))}>
          {sent ? 'Entrar' : 'Mandar código'}
        </Button>
      }
    >
      {sent ? (
        <Input
          key="code"
          autoFocus
          aria-label="Código"
          inputMode="numeric"
          autoComplete="off"
          placeholder="123456"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          className="text-center text-2xl tracking-[0.4em]"
        />
      ) : (
        <div className="relative">
          <AtSign aria-hidden className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
          <Input
            key="email"
            autoFocus
            type="email"
            aria-label="Correo"
            autoComplete="off"
            placeholder="tu@correo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="pl-10"
          />
        </div>
      )}
    </StepScreen>
  )
}

const OCCUPATIONS = ['Estudio', 'Trabajo', 'Las dos', 'Busco trabajo', 'Otra cosa'] as const
const FREE_TIME = ['3 horas', '6 horas', '10 horas', 'Más de 10'] as const
/** Edad mínima de la maqueta; la definitiva depende de las reglas de cada tienda. */
const MIN_AGE = 13

export interface Person {
  name: string
  birthYear: string
  occupation: (typeof OCCUPATIONS)[number] | null
  freeTime: (typeof FREE_TIME)[number] | null
}

export const EMPTY_PERSON: Person = { name: '', birthYear: '', occupation: null, freeTime: null }

function yearError(text: string): string | null {
  if (text.length < 4) return null
  const age = new Date().getFullYear() - Number(text)
  if (age < 0 || age > 110) return 'Revisa el año.'
  return age < MIN_AGE ? `Necesitas tener al menos ${MIN_AGE} años.` : null
}

export function PersonStep(props: {
  person: Person
  onChange: (person: Person) => void
  onBack: () => void
  onDone: () => void
}) {
  const { person, onChange } = props
  const error = yearError(person.birthYear)
  const ready =
    person.name.trim() !== '' && person.birthYear.length === 4 && !error && person.occupation && person.freeTime

  return (
    <StepScreen
      title="Crea tu personaje"
      hint="Solo lo necesario para armar tu plan."
      progress={0.2}
      onBack={props.onBack}
      footer={
        <Button variant="primary" size="lg" disabled={!ready} onClick={props.onDone}>
          Siguiente
        </Button>
      }
    >
      <div className="flex flex-col gap-6">
        <Question label="¿Cómo te llamas?">
          <Input
            aria-label="Nombre"
            autoComplete="off"
            maxLength={30}
            placeholder="Tu nombre"
            value={person.name}
            onChange={(event) => onChange({ ...person, name: event.target.value })}
          />
        </Question>
        <Question label="¿En qué año naciste?">
          <Input
            aria-label="Año de nacimiento"
            inputMode="numeric"
            autoComplete="off"
            placeholder="2000"
            value={person.birthYear}
            onChange={(event) => onChange({ ...person, birthYear: event.target.value.replace(/\D/g, '').slice(0, 4) })}
          />
          {error && (
            <p role="alert" className="text-sm text-ember">
              {error}
            </p>
          )}
        </Question>
        <Question label="¿A qué te dedicas?">
          <Chips
            label="A qué te dedicas"
            options={OCCUPATIONS}
            value={person.occupation}
            onChange={(occupation) => onChange({ ...person, occupation })}
          />
        </Question>
        <Question label="¿Cuánto tiempo libre tienes por semana?">
          <Chips
            label="Tiempo libre por semana"
            options={FREE_TIME}
            value={person.freeTime}
            onChange={(freeTime) => onChange({ ...person, freeTime })}
          />
        </Question>
      </div>
    </StepScreen>
  )
}

export function ModeStep(props: { onBack: () => void; onStory: () => void; onFree: () => void }) {
  const [mode, setMode] = useState<'story' | 'free'>('story')
  return (
    <StepScreen
      title="¿Cómo quieres jugar?"
      hint="Puedes cambiarlo cuando quieras."
      progress={0.35}
      onBack={props.onBack}
      footer={
        <Button variant="primary" size="lg" onClick={mode === 'story' ? props.onStory : props.onFree}>
          Empezar
        </Button>
      }
    >
      <OptionCard
        icon={MapIcon}
        title={NAMES.story}
        text="Dinos a dónde quieres llegar y armamos tu camino por capítulos."
        selected={mode === 'story'}
        onClick={() => setMode('story')}
      />
      <OptionCard
        icon={Compass}
        title={NAMES.free}
        text="Tus misiones, hábitos y hobbies, a tu ritmo y sin un plan largo."
        selected={mode === 'free'}
        onClick={() => setMode('free')}
      />
      <p className="text-sm text-muted">
        Con {NAMES.story} también tienes tu {NAMES.free}.
      </p>
    </StepScreen>
  )
}
