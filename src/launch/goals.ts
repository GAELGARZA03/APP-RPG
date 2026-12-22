// Metas de la maqueta: ideas por área y versiones concretas de lo que escribe el jugador.
// En la app real, las versiones concretas las propondrá la IA; aquí están escritas a mano.
import type { BaseId } from './story'

export type Area = 'money' | 'body' | 'work' | 'learn' | 'people' | 'life'

export const AREAS: Array<{ id: Area; label: string }> = [
  { id: 'money', label: 'Dinero' },
  { id: 'body', label: 'Cuerpo' },
  { id: 'work', label: 'Trabajo' },
  { id: 'learn', label: 'Aprender' },
  { id: 'people', label: 'Gente' },
  { id: 'life', label: 'Vivencias' },
]

export const MAX_GOALS = 6

/** Bases de la meta en cada capítulo (1, 2 y 3). */
export type GoalPath = [BaseId[], BaseId[], BaseId[]]

export interface Idea {
  id: string
  area: Area
  /** `{}` es el espacio que llena el jugador. Sin `{}`, la meta ya es comprobable tal cual. */
  title: string
  ask?: string
  example?: string
  /** El espacio es una cantidad: teclado numérico y comas de miles. */
  numeric?: boolean
  path: GoalPath
}

const EARN: GoalPath = [['moneyMap', 'sellSkill'], ['firstIncome', 'cushion'], ['steadyClients']]
const SAVE: GoalPath = [['moneyMap'], ['cushion', 'firstIncome'], ['steadyClients']]
const TRAIN: GoalPath = [['train', 'sleep'], ['plan8'], ['keepUp']]
const BUSINESS: GoalPath = [['talkClients', 'moneyMap'], ['firstOffer', 'firstIncome'], ['steadyClients']]
const JOB: GoalPath = [['sellSkill', 'practice'], ['portfolio'], ['apply']]
const LEARN: GoalPath = [['practice', 'fundamentals'], ['firstProject'], ['showIt']]
const PEOPLE: GoalPath = [['reachOut'], ['joinGroup'], ['hostPlan']]
const TRAVEL: GoalPath = [['moneyMap', 'tripPlan'], ['cushion'], ['bookTrip']]
const MOVE_OUT: GoalPath = [['moneyMap', 'livingCost'], ['cushion', 'firstIncome'], ['findPlace']]

export const IDEAS: Idea[] = [
  {
    id: 'earn',
    area: 'money',
    title: 'Ganar ${} al mes',
    ask: '¿Cuánto al mes sería lograrlo para ti?',
    example: '60,000',
    numeric: true,
    path: EARN,
  },
  {
    id: 'save',
    area: 'money',
    title: 'Juntar ${} de ahorro',
    ask: '¿Cuánto quieres juntar?',
    example: '100,000',
    numeric: true,
    path: SAVE,
  },
  {
    id: 'debt',
    area: 'money',
    title: 'Terminar de pagar {}',
    ask: '¿Qué quieres terminar de pagar?',
    example: 'mi tarjeta de crédito',
    path: SAVE,
  },
  {
    id: 'buy',
    area: 'money',
    title: 'Comprarme {}',
    ask: '¿Qué quieres comprarte, exactamente?',
    example: 'un Ferrari Roma usado',
    path: EARN,
  },
  {
    id: 'liveFrom',
    area: 'money',
    title: 'Vivir de {}',
    ask: '¿De qué quieres vivir?',
    example: 'mi propio negocio',
    path: BUSINESS,
  },
  {
    id: 'pullups',
    area: 'body',
    title: 'Hacer {} dominadas seguidas',
    ask: '¿Cuántas seguidas?',
    example: '10',
    numeric: true,
    path: [['train', 'sleep'], ['strength'], ['keepUp']],
  },
  {
    id: 'run',
    area: 'body',
    title: 'Correr {} km sin parar',
    ask: '¿Cuántos kilómetros?',
    example: '10',
    numeric: true,
    path: [['train', 'sleep'], ['run5'], ['keepUp']],
  },
  {
    id: 'train',
    area: 'body',
    title: 'Entrenar {} veces por semana durante un año',
    ask: '¿Cuántas veces por semana?',
    example: '4',
    numeric: true,
    path: TRAIN,
  },
  {
    id: 'compete',
    area: 'body',
    title: 'Competir en {}',
    ask: '¿En qué quieres competir?',
    example: 'un medio maratón',
    path: TRAIN,
  },
  {
    id: 'job',
    area: 'work',
    title: 'Conseguir trabajo de {}',
    ask: '¿De qué quieres trabajar?',
    example: 'diseñador de videojuegos',
    path: JOB,
  },
  {
    id: 'business',
    area: 'work',
    title: 'Abrir mi negocio de {}',
    ask: '¿De qué es el negocio?',
    example: 'ropa deportiva',
    path: BUSINESS,
  },
  {
    id: 'clients',
    area: 'work',
    title: 'Tener {} clientes al mes',
    ask: '¿Cuántos clientes al mes?',
    example: '10',
    numeric: true,
    path: BUSINESS,
  },
  {
    id: 'degree',
    area: 'work',
    title: 'Terminar mi carrera',
    path: [['practice', 'sleep'], ['firstProject'], ['apply']],
  },
  {
    id: 'language',
    area: 'learn',
    title: 'Hablar {}',
    ask: '¿Qué idioma, y para poder hacer qué?',
    example: 'inglés para una entrevista de trabajo',
    path: LEARN,
  },
  {
    id: 'songs',
    area: 'learn',
    title: 'Tocar {} canciones completas',
    ask: '¿Cuántas canciones?',
    example: '10',
    numeric: true,
    path: LEARN,
  },
  {
    id: 'publish',
    area: 'learn',
    title: 'Publicar mi primer {}',
    ask: '¿Qué quieres publicar?',
    example: 'videojuego',
    path: LEARN,
  },
  {
    id: 'friends',
    area: 'people',
    title: 'Ver a mis amigos {} veces al mes',
    ask: '¿Cuántas veces al mes?',
    example: '4',
    numeric: true,
    path: PEOPLE,
  },
  {
    id: 'meet',
    area: 'people',
    title: 'Conocer a {} personas nuevas al mes',
    ask: '¿A cuántas personas al mes?',
    example: '2',
    numeric: true,
    path: PEOPLE,
  },
  {
    id: 'family',
    area: 'people',
    title: 'Pasar {} con mi familia',
    ask: '¿Cuánto tiempo?',
    example: 'todos los domingos',
    path: PEOPLE,
  },
  {
    id: 'travel',
    area: 'life',
    title: 'Viajar a {}',
    ask: '¿A dónde quieres ir?',
    example: 'Japón dos semanas',
    path: TRAVEL,
  },
  { id: 'alone', area: 'life', title: 'Vivir por mi cuenta', path: MOVE_OUT },
  {
    id: 'moveTo',
    area: 'life',
    title: 'Vivir en {}',
    ask: '¿En qué lugar?',
    example: 'Barcelona',
    path: MOVE_OUT,
  },
]

export type When = '1 año' | '3 años' | '5 años' | 'Sin fecha'
export const WHENS: When[] = ['1 año', '3 años', '5 años', 'Sin fecha']

export interface Goal {
  id: string
  ideaId: string | null
  area: Area
  title: string
  /** Lo que el jugador escribió en el espacio, para poder editarlo. */
  value: string
  today: string
  when: When | null
  why: string
  path: GoalPath
}

/** Pone comas de miles al escribir: 60000 → 60,000. */
export function formatNumber(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 12)
  return digits === '' ? '' : Number(digits).toLocaleString('es-MX')
}

export function ideaTitle(idea: Idea, value: string): string {
  return idea.title.replace('{}', value.trim())
}

/** Texto de la idea en dos partes, para dibujar el espacio por llenar entre ellas. */
export function ideaParts(idea: Idea): [string, string] | [string] {
  const [before, after] = idea.title.split('{}')
  return after === undefined ? [before] : [before, after]
}

export interface Version {
  label: string
  title: string
  area: Area
  path: GoalPath
}

const VERSIONS: Array<{ match: RegExp; versions: Version[] }> = [
  {
    match: /f[ií]sico|cuerpo|fuerte|m[uú]sculo|gym|gimnasio|adelgaz|bajar de peso|en forma|ejercicio|salud/i,
    versions: [
      { label: 'Fuerza', title: 'Hacer 10 dominadas y 40 lagartijas seguidas', area: 'body', path: TRAIN },
      { label: 'Constancia', title: 'Entrenar 4 veces por semana durante un año', area: 'body', path: TRAIN },
      {
        label: 'Resistencia',
        title: 'Correr 10 km sin parar',
        area: 'body',
        path: [['train', 'sleep'], ['run5'], ['keepUp']],
      },
    ],
  },
  {
    match: /ferrari|carro|coche|\b(auto|moto|casa|depa|departamento)\b/i,
    versions: [
      { label: 'Comprarlo usado', title: 'Comprar uno usado, pagado de contado', area: 'money', path: EARN },
      { label: 'Comprarlo nuevo', title: 'Comprar uno nuevo del modelo que yo elija', area: 'money', path: EARN },
      { label: 'Dar el primer paso', title: 'Juntar la mitad de lo que cuesta', area: 'money', path: SAVE },
    ],
  },
  {
    match: /dinero|econ[oó]mic|financier|rico|millonari|libertad|ganar|ahorr/i,
    versions: [
      { label: 'Ingreso', title: 'Ganar el doble de lo que gano hoy', area: 'money', path: EARN },
      { label: 'Tranquilidad', title: 'Tener ahorrados 6 meses de mis gastos', area: 'money', path: SAVE },
      { label: 'Independencia', title: 'Vivir solo de mis propios clientes', area: 'work', path: BUSINESS },
    ],
  },
  {
    match: /pareja|novi[oa]|relaci[oó]n|amor|amig|social|gente|persona/i,
    versions: [
      { label: 'Conocer gente', title: 'Conocer a 2 personas nuevas cada mes', area: 'people', path: PEOPLE },
      { label: 'Darte la oportunidad', title: 'Tener 2 citas al mes durante medio año', area: 'people', path: PEOPLE },
      { label: 'Cuidar a los tuyos', title: 'Ver a mis amigos cada semana', area: 'people', path: PEOPLE },
    ],
  },
  {
    match: /negocio|empresa|empren|client|vender/i,
    versions: [
      { label: 'Arrancar', title: 'Conseguir mis primeros 5 clientes', area: 'work', path: BUSINESS },
      { label: 'Sostenerlo', title: 'Tener 10 clientes al mes durante medio año', area: 'work', path: BUSINESS },
      { label: 'Vivir de él', title: 'Que el negocio pague todos mis gastos', area: 'work', path: BUSINESS },
    ],
  },
  {
    match: /viaj|conocer (el )?mundo|vivir en/i,
    versions: [
      { label: 'Un gran viaje', title: 'Hacer un viaje de dos semanas a otro país', area: 'life', path: TRAVEL },
      { label: 'Varios al año', title: 'Hacer 3 viajes cortos en un año', area: 'life', path: TRAVEL },
      { label: 'Irte a vivir', title: 'Vivir 3 meses en otra ciudad', area: 'life', path: MOVE_OUT },
    ],
  },
]

const GENERIC: Version[] = [
  { label: 'Hacerlo una vez', title: 'terminar mi primer proyecto y enseñarlo', area: 'learn', path: LEARN },
  { label: 'Hacerlo costumbre', title: 'practicar 4 veces por semana durante medio año', area: 'learn', path: LEARN },
  { label: 'Que alguien lo note', title: 'que alguien me pague o me felicite por ello', area: 'learn', path: LEARN },
]

/** Una meta con una cantidad ya dice cuándo se cumple: se guarda tal cual. */
export const isConcrete = (text: string) => /\d/.test(text)

/** Tres maneras comprobables de entender una meta general. */
export function versionsFor(text: string): Version[] {
  const known = VERSIONS.find(({ match }) => match.test(text))
  return known ? known.versions : GENERIC.map((version) => ({ ...version, title: `${text.trim()}: ${version.title}` }))
}
