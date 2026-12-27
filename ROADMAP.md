# Real Life RPG: ideas y pendientes

## Hecho

- **Vista de detalle de misiones:** al tocar una misión, la tarjeta crece hasta ocupar la pantalla, con descripción, objetivos, dificultad, XP y botones para completar o editar.
- **Misiones más concretas:** Gemini escribe descripción y objetivos medibles ("Practica el swing cut 10 veces"). Las misiones antiguas se pueden detallar con el botón "Detallar con IA".
- **Generador de IA:** cuadro de texto sin la esquina para cambiar el tamaño, que crece solo, y ejemplos tocables.
- **Respuesta a los toques:** el HUD abre Perfil, la racha explica sus reglas y las filas abren el detalle.
- **Ajustes:** perfil con foto y nombre, y menú de secciones que se abren en su propia hoja.
- **Campañas plegables:** cerradas por defecto; se abren al tocar su nombre.
- **Icono propio y logotipo:** emblema hexagonal con flechas de "subir de nivel", también en la pantalla de inicio de la app. Incluye versión monocroma para los iconos temáticos de Android 13+.

- **Fase 1: campañas con progresión y árbol de habilidades.** Preguntas antes de generar, análisis de la meta, actos que se desbloquean, misión jefe, generación acto por acto, mapa de campaña tipo videojuego, objetivos marcables, bitácora de evidencias con fotos, misión del día, vibración, modelo según la tarea (Gemini 4 Hydrogen para diseñar) y árbol de habilidades en el Perfil. Especificación en [docs/fase1-progresion-y-arbol.md](docs/fase1-progresion-y-arbol.md). Pruebas del flujo completo con `npm run test:flow`. Resumen de lo construido y cómo retomarlo en [docs/fase1-entrega.md](docs/fase1-entrega.md).
- **Fase 2: verificación, orden interno y revisión semanal con IA.** Los pendientes de la fase 1 se probaron en el teléfono, los archivos grandes se dividieron, las pantallas pesadas se cargan aparte y cada semana una revisión con IA propone ajustes aplicables con un toque. Ver [docs/fase2-entrega.md](docs/fase2-entrega.md).
- **App de pruebas y escenarios:** «RPG Pruebas» se instala junto a la app personal, usa solo el modelo rápido (modo ahorro) y carga escenarios con `npm run escenario <nombre>`. Ver [docs/pruebas-en-telefono.md](docs/pruebas-en-telefono.md).
- **Estado y cuota de modelos:** tarjeta en Ajustes con las llamadas restantes por modelo, ajuste manual y verificación bajo demanda.
- **Llamadas a la IA más resistentes:** reintentos automáticos ante saturación o límite de frecuencia, modelo de respaldo y mensajes claros en cada etapa.
- **Evidencia obligatoria (opcional):** al crear una campaña, la app pregunta si quieres que sus misiones pidan una foto o un video para completarse. La IA deja fuera las que no se pueden demostrar, y se puede cambiar en cada misión o en toda la campaña al editarla.
- **Fotos HEIC (iPhone):** se convierten dentro del teléfono con la librería `heic-to` (licencia LGPL-3.0; revisar sus condiciones antes de publicar la app en las tiendas).
- **Restablecer progreso y limpieza:** opción en Ajustes para dejar el juego en cero; borrar una campaña se lleva sus misiones, evidencias, su rama del árbol y sus contratos; las campañas terminadas se agrupan en «Completadas». Datos de prueba por USB con escenarios.

## Siguiente

- **Restablecer conservando lo ganado:** una variante que borre misiones y campañas pero conserve XP, nivel y desbloqueos.
- **Pendientes de la Fase 1:** probar en el teléfono la foto de evidencia de principio a fin y la misión jefe real; revisar las pantallas nuevas con los cinco temas; editar las misiones de un acto antes de aceptarlas (hoy se editan después, una por una).
- **Logros:** pensar cómo generarlos (por ejemplo, con IA a partir de lo que haces) en lugar de una lista fija.
- **Widget de Android** con los hábitos de hoy.
- **Video en la bitácora** y un **mentor** con IA para dudas de cada misión (por decidir).

- **Fechas límite y recordatorios por tarea:** por ejemplo, "Vence el 8 de noviembre" o "Recuérdame a las 9:00". Si se vence, aviso al día siguiente, sin quitar XP. Se mostrará en la vista de detalle.
- **Icono para Android 7 (opcional):** los teléfonos con Android 7 todavía usarían el icono antiguo de Capacitor en PNG. No afecta al Samsung actual.
- **Nombre definitivo de la app** (si se cambia "Real Life RPG").

- **Fase 3: libreta de hábitos, bitácora y recompensas**, en cuatro partes para hacerlas por separado. Especificación en [docs/fase3-libreta-habitos-y-recompensas.md](docs/fase3-libreta-habitos-y-recompensas.md).
  1. ~~Navegación con cinco pestañas y menú lateral, y libreta mensual de hábitos (sustituye a los contratos diarios).~~ Hecha: ver [docs/fase3-parte1-entrega.md](docs/fase3-parte1-entrega.md).
  2. ~~Diario de momentos, bitácora unificada y registro de sueño.~~ Hecha: ver [docs/fase3-parte2-entrega.md](docs/fase3-parte2-entrega.md).
  3. ~~Tres misiones del día, oro, tienda de premios reales y racha por campaña.~~ Hecha: ver [docs/fase3-parte3-entrega.md](docs/fase3-parte3-entrega.md).
  4. ~~Ruta progresiva de hábitos y recordatorios por hábito.~~ Hecha: ver [docs/fase3-parte4-entrega.md](docs/fase3-parte4-entrega.md).

## Ideas

- **Revisar la evidencia con IA:** en las misiones que piden foto o video, comprobar que lo que subiste tenga sentido con la misión antes de darla por completada. Por decidir: qué pasa si la IA se equivoca, y que las fotos se enviarían a Google.
- **Coach de evidencias con IA:** Gemini mira la foto de tu evidencia y te da retroalimentación, como un profesor. Su utilidad depende de la habilidad, así que hay que pensar bien en cuáles aplica.
- **Pruebas de dominio:** para subir una habilidad a "Experto", una prueba (cuestionario o reto con evidencia).
- **Integraciones:** Health Connect para completar solas las misiones de ejercicio, y Google Calendar para agendar misiones.
- **Preparar la app para el público:** cuentas, sincronización y la IA desde un servidor, sin que cada usuario necesite su llave.

## Futuro

- **Modo Campaña y Mundo Libre (estilo GTA 6), para el lanzamiento al público:** al abrir la app por primera vez, una entrevista sobre tus metas de vida y la opción de jugar por capítulos que se van desbloqueando, en libre como hoy, o con ambos a la vez. Idea completa en [docs/futuro-modo-campana-y-mundo-libre.md](docs/futuro-modo-campana-y-mundo-libre.md).
- **Aspecto más premium:** pulir detalles, animaciones e ilustraciones propias.
- **Social, estilo consola:**
  - Agregar amigos y ver su actividad ("Gael completó la campaña X", "subió al nivel 5").
  - Una mini red social para publicar logros.
  - Competir con amigos (rachas, XP de la semana).
  - Requiere un servidor y cuentas de usuario. Hoy la app guarda todo solo en el teléfono, así que esto implica decidir dónde vivirían los datos compartidos y qué se comparte.
