import { describe, expect, it } from 'vitest'
import { isHeic } from './images'

/** Primeros bytes de un archivo con contenedor ISO (HEIC, AVIF, MP4…). */
const container = (...brands: string[]) =>
  new Blob([new Uint8Array([0, 0, 0, 8 + brands.length * 4]), 'ftyp', brands[0], '\0\0\0\0', ...brands.slice(1)])

describe('isHeic', () => {
  it('reconoce las fotos de iPhone por su contenido, aunque no traigan tipo ni extensión', async () => {
    expect(await isHeic(container('heic', 'mif1', 'heic'))).toBe(true)
    expect(await isHeic(container('mif1', 'mif1', 'heic'))).toBe(true)
  })

  it('no confunde otros archivos', async () => {
    expect(await isHeic(container('avif', 'avif', 'miaf'))).toBe(false)
    expect(await isHeic(container('isom', 'mp41'))).toBe(false)
    expect(await isHeic(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])]))).toBe(false)
    expect(await isHeic(new Blob([]))).toBe(false)
  })
})
