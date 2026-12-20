// Mensajes con personalidad: la IA escribe avisos cortos y graciosos para cada hábito y campaña del jugador.
import { z } from 'zod'
import type { HttpRequest } from '../../platform/http'
import { callJson, validated, type Resilience } from './resilience'

export const NUDGES_PROMPT = `Eres la voz de Real Life RPG, una app que convierte metas reales en un juego de rol. Tienes personalidad: eres el compañero de aventura del jugador, con humor, un poco sarcástico pero siempre de su lado. Hablas en español mexicano coloquial.

Para cada hábito o campaña que te doy, escribe 4 notificaciones distintas que le lleguen al celular para que lo haga o regrese a hacerlo. Que al leerlas diga «¿qué me acaba de decir esta app?» y se ría, pero que lo motiven.
- title: máximo 40 caracteres. Puede llevar un emoji al inicio.
- body: máximo 110 caracteres. Habla del hábito o la campaña en concreto (menciónalo o juega con él), no genérico.
- Varía el tono: una en broma, una de «te extraño», una de reto y una de ánimo.
- Sin groserías fuertes, sin insultos, sin culpa ni presión dañina, sin temas de salud delicados ni de su cuerpo.
- No inventes datos (rachas, números) que no te doy.
- ref: el mismo identificador que te doy (h1, c1…).`

const text = { type: 'string' }

export const NUDGES_JSON_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ref: text,
          messages: {
            type: 'array',
            minItems: 2,
            maxItems: 5,
            items: { type: 'object', properties: { title: text, body: text }, required: ['title', 'body'] },
          },
        },
        required: ['ref', 'messages'],
      },
    },
  },
  required: ['items'],
}

const clipped = (max: number) =>
  z
    .string()
    .trim()
    .transform((value) => value.slice(0, max))

export const nudgesSchema = z.object({
  items: z
    .array(
      z.object({
        ref: clipped(10),
        // Un mensaje incompleto se descarta solo; los demás del mismo hábito se quedan.
        messages: z
          .array(z.object({ title: clipped(60).catch(''), body: clipped(160).catch('') }))
          .catch([])
          .transform((list) => list.filter((message) => message.title && message.body).slice(0, 5)),
      }),
    )
    .default([]),
})

export interface NudgeTarget {
  ref: string
  kind: 'hábito' | 'campaña'
  title: string
}

/** Una llamada al modelo rápido con todos los hábitos y campañas. Devuelve los mensajes por referencia. */
export async function writeNudges(
  request: HttpRequest,
  options: Resilience & { apiKey: string; model: string; targets: NudgeTarget[] },
): Promise<Map<string, Array<{ title: string; body: string }>>> {
  const { targets, onStatus, fallbackModel, retry, ...call } = options
  const json = await callJson(request, {
    ...call,
    onStatus,
    fallbackModel,
    retry,
    system: NUDGES_PROMPT,
    input: targets.map((target) => `${target.ref} · ${target.kind}: «${target.title}»`).join('\n'),
    schema: NUDGES_JSON_SCHEMA,
    temperature: 1,
  })
  const plan = validated(nudgesSchema, json)
  return new Map(plan.items.filter((item) => item.messages.length > 0).map((item) => [item.ref, item.messages]))
}
