const MAX_SIDE = 1280
const QUALITY = 0.72

/** Marcas del contenedor HEIF que usan las fotos de iPhone (y algunos Android). */
const HEIC_BRANDS = ['heic', 'heix', 'heim', 'heis', 'hevc', 'hevx', 'mif1', 'msf1']

/** Se revisa el contenido, no el nombre: al descargar una foto, Android a veces pierde su tipo. */
export async function isHeic(file: Blob): Promise<boolean> {
  const bytes = new Uint8Array(await new Response(file.slice(0, 64)).arrayBuffer())
  const text = String.fromCharCode(...bytes)
  if (text.slice(4, 8) !== 'ftyp') return false
  return HEIC_BRANDS.some((brand) => text.slice(8).includes(brand))
}

/**
 * Abre una imagen de cualquier formato que entienda el teléfono (JPG, PNG, WebP, AVIF, GIF, BMP) y además HEIC,
 * el de los iPhone, que Android no sabe abrir dentro de una app web. El convertidor pesa unos 3 MB, viene en la
 * app (no manda la foto a ningún lado) y solo se carga cuando hace falta.
 */
export async function decodeImage(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch (error) {
    if (!(await isHeic(file))) throw error
    const { heicTo } = await import('heic-to')
    return heicTo({ blob: file, type: 'bitmap' })
  }
}

/** Reduce la foto a un lado mayor de 1280 px y la comprime como JPEG (unos 150 a 300 KB). */
export async function imageFileToEvidence(file: File): Promise<string> {
  const bitmap = await decodeImage(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Sin canvas')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', QUALITY)
}
