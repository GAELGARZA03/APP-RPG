# Modo Historia (Modo Campaña): especificación

**Estado:** segunda propuesta, 22 de diciembre de 2026, con los cambios de Gael (metas concretas, hasta 6, registro al inicio). Ya hay una maqueta para recorrer el flujo (`npm run maqueta`, o la app «RPG Lanzamiento» con `npm run phone:lanzamiento`): sin cuentas, sin IA y sin guardar nada.
**Origen:** [futuro-modo-campana-y-mundo-libre.md](futuro-modo-campana-y-mundo-libre.md).
**Dónde vivirá:** solo en la app nueva «RPG Lanzamiento». La app personal no cambia.

## Nombres

**Los nombres son provisionales.** Gael primero quiere decidir el nombre de la app, para que todo haga sentido junto. Todos los nombres (app, modos, capítulo, base) irán en un solo archivo, para cambiarlos de una vez.

La app ya llama «campaña» a cada meta con fases y misión jefe. Para no chocar, de momento el modo se llama **Modo Historia**, como en GTA:

> Historia › Capítulos › Bases › Campañas o hábitos › Fases › Misiones

- **Meta de vida:** a dónde quieres llegar, siempre concreta («ganar $60,000 al mes», no «libertad económica»). De 1 a 6, en orden de importancia.
- **Capítulo:** una etapa de tu vida, con un nombre y de 2 a 4 bases.
- **Base:** algo concreto y comprobable que hay que tener para pasar al siguiente capítulo.

## Reglas

1. **Un capítulo se completa al cumplir todas sus bases**, no al llegar una fecha. La fecha solo marca el ritmo.
2. **Duración:** cada capítulo se diseña para unos 3 meses. Así se desbloquea algo unas cuatro veces al año.
3. **Si llega la fecha y falta algo, no se pierde nada.** La app ofrece tres salidas: más tiempo, hacer más pequeña una base o cambiarla.
4. **Solo se detalla el capítulo actual.** De los dos siguientes se ven el nombre y una frase; los demás no se inventan. El siguiente se escribe al terminar el actual, según cómo te fue.
5. **Cambiar de metas se puede siempre.** Lo ya completado se conserva y solo se reescriben los capítulos que faltan. Al cerrar cada capítulo, la app pregunta si las metas siguen siendo las mismas.
6. **Metas que no dependen solo de ti** (pareja, ser millonario): las bases se escriben sobre lo que sí controlas, y la app dice claramente que el camino acerca, pero no garantiza.
7. **Mundo Libre siempre está disponible.** Todo lo que no pertenece a un capítulo es Mundo Libre: misiones sueltas, hobbies y campañas propias.
8. **Se puede cambiar de modo en cualquier momento.** Apagar el Modo Historia lo esconde sin borrar nada.
9. **El tiempo es uno solo.** Las horas del capítulo y las de Mundo Libre cuentan juntas para el aviso de 10 horas por semana que ya existe.
10. **Máximo 2 hábitos nuevos por capítulo.** Empezar muchos a la vez es la forma más fácil de dejarlos todos.
11. **Temas delicados:** en dinero no recomienda inversiones ni productos; en salud no da dietas, pesos objetivo ni planes extremos, y sugiere acudir a un profesional cuando toque.

## Metas concretas

Cada quien entiende algo distinto por «libertad económica» o «buen físico». Por eso **ninguna meta se guarda sin decir cómo sabrás que la lograste**.

Una meta guarda:

- **Qué es lograrlo para ti:** una cantidad o algo que se pueda comprobar. Obligatorio.
- **Dónde estás hoy.** Se puede saltar.
- **Para cuándo:** 1, 3 o 5 años, o sin fecha.
- **Por qué la quieres.** Se puede saltar.

Hay dos caminos para llegar a eso:

1. **Ideas por área, con el espacio por llenar.** No son temas, son metas a las que les falta tu número:
   - **Dinero:** ganar ___ al mes · juntar ___ de ahorro · terminar de pagar ___ · comprarme ___ · vivir de ___
   - **Cuerpo:** hacer ___ dominadas seguidas · correr ___ km · entrenar ___ veces por semana durante ___ · competir en ___
   - **Trabajo:** conseguir trabajo de ___ · abrir mi negocio de ___ · tener ___ clientes al mes · terminar mi carrera
   - **Aprender:** hablar ___ para poder ___ · tocar ___ canciones en ___ · publicar mi primer ___
   - **Gente:** ver a mis amigos ___ veces al mes · conocer a ___ personas nuevas al mes · pasar ___ con mi familia
   - **Vivencias:** viajar a ___ · vivir solo · vivir en ___ · hacer ___ por primera vez
2. **Escribir la tuya.** Si ya es concreta, se guarda así. Si es general, la IA propone tres versiones comprobables y distintas, y siempre está la opción «lo sabré cuando…».

Con 6 metas el capítulo no intenta avanzar en todas a la vez: sigue teniendo de 2 a 4 bases, elegidas por el orden que puso el jugador y por las que ayudan a varias metas. La app dice cuáles metas esperan y por qué.

## Cómo se cumple una base

| Tipo | Se cumple cuando… | Ejemplo |
|---|---|---|
| Campaña | La campaña ligada queda completada | Aprender algo que puedas vender |
| Hábito | El hábito ligado llega a cierto número de veces hechas | Entrenar 3 veces por semana, 24 veces |
| Comprobación | El jugador la marca y deja una nota o foto | Tener listo un presupuesto del mes |

Tocar una base sin empezar abre lo que ya existe (el generador de campañas o la hoja de hábitos) con los datos puestos.

## Pantallas

1. **Registro:** Google, Apple o correo. Con correo llega un código, sin contraseñas que recordar. Incluye «Ya tengo cuenta» y borrar la cuenta.
2. **Tus datos:** nombre, año de nacimiento, a qué te dedicas y tiempo libre por semana.
3. **Elegir modo:** Modo Historia o Mundo Libre. Después se cambia en Ajustes.
4. **Metas:** ideas por área o escribir la propia, hasta 6.
5. **Hacerla concreta:** una pantalla por meta.
6. **Tus metas en orden:** resumen para acomodarlas antes de armar la historia. Lo respondido se guarda aunque se cierre la app.
7. **Tu historia:** los capítulos como un camino, con el actual abierto y los siguientes bloqueados, y las metas de vida. Antes de aceptarla se puede editar.
8. **Capítulo actual:** sus bases con el avance, la fecha y las horas por semana. Un resumen aparece arriba en Misiones.
9. **Meta de vida:** el camino de bases que lleva a ella y qué otras metas comparten esas bases.
10. **Capítulo completado:** celebración, resumen con tus datos, confirmación de metas y desbloqueo del siguiente.

## IA

| Momento | Modelo | Llamadas |
|---|---|---|
| Datos e ideas de metas | Ninguno: pantallas fijas | 0 |
| Hacer concreta una meta escrita a mano | Rápido | 1 por meta general |
| Escribir la historia y el capítulo 1 | Principal | 1 |
| Escribir cada capítulo siguiente | Principal | 1 |
| Crear la campaña de una base | Las que ya usa el generador | Igual que hoy |

Las ideas fijas hacen que esa parte sea instantánea y no cueste nada por usuario nuevo.

A la IA se le mandan las metas, el tiempo disponible y un rango de edad. Nunca el nombre, el correo ni el año exacto.

## Cuentas

- El registro necesita un servicio en la nube. **Por investigar antes de decidir:** qué base de datos usar, cómo se harán las llamadas a la IA sin que cada usuario ponga su llave, cuánto cuesta por usuario y qué límites poner. Firebase es el primer candidato, por ser de Google como Gemini.
- El proyecto en el servicio que se elija lo crea Gael con su cuenta.
- La app debe seguir funcionando sin internet una vez iniciada la sesión.
- Antes de publicar: política de privacidad, borrar la cuenta desde la app y edad mínima. Se confirman contra las reglas vigentes de Google Play y App Store.

## Datos

Todo se agrega; no cambia nada de lo que ya existe.

- **Tabla `lifeGoals`:** id, título, área, qué es lograrlo, punto de partida, plazo, por qué, orden, día en que se cumplió o se dejó.
- **Tabla `chapters`:** id, orden, título, resumen, estado (`sketch`, `active`, `done`), bases, fecha meta y día en que se completó. Cada base guarda su tipo, su criterio, las metas a las que ayuda y la campaña o el hábito ligado.
- **Ajuste `story`:** modo elegido y datos del jugador.
- Dexie pasa a la v13. El respaldo pasa al formato 9 y sigue aceptando los anteriores.
- El avance de las bases se calcula a partir de campañas y hábitos; no se guarda aparte, para que nunca se contradigan.
- Si se borra una campaña o un hábito ligado, la base vuelve a «sin empezar».

## Partes para construirlo

1. **App «RPG Lanzamiento»:** tercera variante con su propio nombre, icono y datos, y un interruptor que enciende lo nuevo solo ahí.
2. **Datos y reglas** de metas, capítulos y bases, con sus pruebas.
3. **Datos, modo y metas concretas.**
4. **Cuentas:** registro real, delante de lo anterior.
5. **La IA escribe la historia**, con vista previa editable.
6. **Tu historia, capítulo y meta de vida**, y el resumen en Misiones.
7. **Cierre de capítulo**, cambio de metas y escritura del siguiente.
8. **Escenarios de prueba** para el teléfono: historia recién creada, capítulo a medias, capítulo a punto de cerrarse y fecha vencida.
