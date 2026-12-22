// Capítulos de la maqueta, armados con las metas que eligió el jugador. En la app real los escribirá la IA.
import type { Goal } from './goals'

export type BaseKind = 'campaign' | 'habit' | 'check'

interface BaseInfo {
  title: string
  kind: BaseKind
  /** Cómo se sabe que está cumplida. */
  proof: string
  /** Lo que tocaría hacer hoy para avanzar en ella. */
  today: string
}

export const BASES = {
  moneyMap: {
    title: 'Saber en qué se va tu dinero',
    kind: 'habit',
    proof: 'Anotar tus gastos 30 días',
    today: 'Anota lo que gastaste hoy',
  },
  sellSkill: {
    title: 'Aprender algo que puedas vender',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Elige una habilidad y mira qué piden 3 clientes',
  },
  firstIncome: {
    title: 'Cobrar tu primer trabajo extra',
    kind: 'check',
    proof: 'Una foto o nota del primer pago',
    today: 'Ofrécele tu trabajo a una persona',
  },
  cushion: {
    title: 'Juntar un mes de tus gastos',
    kind: 'check',
    proof: 'Llegar a la cantidad',
    today: 'Aparta algo hoy, aunque sea poco',
  },
  steadyClients: {
    title: 'Tener 3 clientes que regresan',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Escríbele a un cliente que ya te compró',
  },
  train: {
    title: 'Entrenar 3 veces por semana',
    kind: 'habit',
    proof: 'Hacerlo 24 veces',
    today: 'Entrena 30 minutos',
  },
  sleep: { title: 'Dormir a la misma hora', kind: 'habit', proof: 'Hacerlo 30 noches', today: 'Acuéstate a tu hora' },
  strength: {
    title: 'Lograr tu primera dominada',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Haz 3 series de dominadas asistidas',
  },
  run5: {
    title: 'Correr 5 km sin parar',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Corre 2 km a paso cómodo',
  },
  plan8: {
    title: 'Completar un plan de 8 semanas',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Haz la sesión de hoy',
  },
  keepUp: {
    title: 'Sostenerlo 3 meses seguidos',
    kind: 'habit',
    proof: 'Cumplir 12 semanas',
    today: 'Haz la sesión de hoy',
  },
  talkClients: {
    title: 'Hablar con 10 posibles clientes',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Haz una lista de 10 personas',
  },
  firstOffer: {
    title: 'Tener lista tu primera oferta',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Escribe tu oferta en una frase',
  },
  portfolio: {
    title: 'Tener listo tu portafolio',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Elige tu mejor trabajo',
  },
  apply: {
    title: 'Postularte a 10 lugares',
    kind: 'check',
    proof: 'La lista de los 10',
    today: 'Guarda 3 lugares que te gusten',
  },
  practice: {
    title: 'Practicar 20 minutos al día',
    kind: 'habit',
    proof: 'Hacerlo 30 días',
    today: 'Practica 20 minutos',
  },
  fundamentals: {
    title: 'Dominar lo básico',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Completa tu primera lección',
  },
  firstProject: {
    title: 'Terminar tu primer proyecto',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Define qué es terminarlo',
  },
  showIt: {
    title: 'Mostrarle a alguien lo que haces',
    kind: 'check',
    proof: 'Una foto o nota de ese día',
    today: 'Elige a quién se lo vas a mostrar',
  },
  reachOut: {
    title: 'Buscar a alguien cada semana',
    kind: 'habit',
    proof: 'Hacerlo 8 semanas',
    today: 'Escríbele a alguien que extrañas',
  },
  joinGroup: {
    title: 'Entrar a un grupo de algo que te guste',
    kind: 'check',
    proof: 'Ir 3 veces',
    today: 'Busca un grupo cerca de ti',
  },
  hostPlan: {
    title: 'Organizar tú un plan',
    kind: 'check',
    proof: 'Una foto o nota de ese día',
    today: 'Propón una fecha',
  },
  tripPlan: {
    title: 'Tener la ruta y el presupuesto',
    kind: 'campaign',
    proof: 'Terminar la campaña',
    today: 'Haz una lista de lo que quieres ver',
  },
  bookTrip: { title: 'Apartar tu viaje', kind: 'check', proof: 'La reservación', today: 'Compara 3 opciones' },
  livingCost: {
    title: 'Saber cuánto te cuesta vivir solo',
    kind: 'check',
    proof: 'Tu lista de gastos del mes',
    today: 'Pregunta cuánto cuesta una renta',
  },
  findPlace: { title: 'Encontrar tu lugar', kind: 'campaign', proof: 'Terminar la campaña', today: 'Guarda 3 lugares' },
} satisfies Record<string, BaseInfo>

export type BaseId = keyof typeof BASES

export const MAX_BASES = 4
/** Empezar muchos hábitos a la vez es la forma más fácil de dejarlos todos. */
export const MAX_NEW_HABITS = 2

const CHAPTER_TEXT = [
  { title: 'Las bases', summary: 'Lo que necesitas tener firme antes de ir por lo grande.' },
  { title: 'Los primeros resultados', summary: 'Lo que construiste empieza a dar algo que puedes ver.' },
  { title: 'Subir de nivel', summary: 'Más grande, más constante y más cerca de tus metas.' },
]

export interface Chapter {
  number: number
  title: string
  summary: string
  bases: BaseId[]
  /** Metas sin ninguna base en este capítulo. */
  waiting: Goal[]
}

/**
 * Primero, cada meta sin ninguna base recibe una, en el orden que puso el jugador; lo que sobra se llena con las
 * demás bases de las primeras metas.
 */
function pickBases(goals: Goal[], index: 0 | 1 | 2): BaseId[] {
  const picked: BaseId[] = []
  const isHabit = (base: BaseId) => BASES[base].kind === 'habit'
  const fits = (base: BaseId) =>
    !picked.includes(base) &&
    picked.length < MAX_BASES &&
    (!isHabit(base) || picked.filter(isHabit).length < MAX_NEW_HABITS)

  for (const goal of goals) {
    if (goal.path[index].some((base) => picked.includes(base))) continue
    const first = goal.path[index].find(fits)
    if (first) picked.push(first)
  }
  for (const base of goals.flatMap((goal) => goal.path[index])) {
    if (fits(base)) picked.push(base)
  }
  return picked
}

export function buildStory(goals: Goal[]): Chapter[] {
  return ([0, 1, 2] as const).map((index) => {
    const bases = pickBases(goals, index)
    return {
      number: index + 1,
      ...CHAPTER_TEXT[index],
      bases,
      waiting: goals.filter((goal) => !goal.path[index].some((base) => bases.includes(base))),
    }
  })
}

/** Metas a las que ayuda una base, en cualquier capítulo. */
export const goalsOf = (base: BaseId, goals: Goal[]) => goals.filter((goal) => goal.path.flat().includes(base))
