// Compila la app y la instala en el teléfono por USB, en un solo paso.
//
//   npm run phone:pruebas    "RPG Pruebas" (icono naranja), para probar con escenarios
//   npm run phone:lanzamiento   "RPG Lanzamiento" (icono azul), la maqueta de la app pública
//   npm run phone:instalar   tu app personal, "Real Life RPG"
//
// Instalar encima conserva los datos de cada app.
import { execSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { adb } from './app.mjs'

const VARIANTS = {
  personal: { task: 'assembleDebug', apk: 'debug/app-debug.apk', label: 'Real Life RPG (personal)', sync: 'android:sync' },
  pruebas: { task: 'assemblePruebas', apk: 'pruebas/app-pruebas.apk', label: 'RPG Pruebas', sync: 'android:sync' },
  lanzamiento: {
    task: 'assembleLanzamiento',
    apk: 'lanzamiento/app-lanzamiento.apk',
    label: 'RPG Lanzamiento',
    sync: 'android:sync:lanzamiento',
  },
}
const { task, label, sync, ...variant } = VARIANTS[process.argv[2]] ?? VARIANTS.pruebas
const apk = `android/app/build/outputs/apk/${variant.apk}`

const env = { ...process.env, ANDROID_HOME: process.env.ANDROID_HOME ?? `${process.env.LOCALAPPDATA}\\Android\\Sdk` }
const step = (title, command, cwd = '.') => {
  console.log(`\n▶ ${title}`)
  execSync(command, { cwd, env, stdio: 'inherit' })
}

step('Compilando la app web y copiándola a Android', `npm run ${sync}`)
step(
  `Compilando el APK de ${label}`,
  // Ruta completa: cmd.exe no siempre busca ejecutables en la carpeta actual.
  `"${resolve('android', process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}" ${task} --quiet`,
  'android',
)
if (!existsSync(apk)) throw new Error(`No se encontró ${apk}`)
step(`Instalando ${label} en el teléfono`, `"${adb}" install -r ${apk}`)
console.log(`\n✔ ${label} instalada.`)
