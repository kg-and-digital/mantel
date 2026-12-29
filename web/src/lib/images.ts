// Shrinks photos in the browser before upload: smaller uploads on mobile data,
// faster viewing, less storage. Re-encoding also drops EXIF (incl. GPS location).

export const MAX_DIMENSION = 2400
const JPEG_QUALITY = 0.85
// Re-encode JPEG/WebP above this size even if the dimensions are already small.
const REENCODE_ABOVE = 1.5 * 1024 * 1024

const DECODABLE = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']

/** Scale (width, height) so the longest side is at most `max`, keeping the aspect ratio. */
export function targetSize(width: number, height: number, max = MAX_DIMENSION) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** PNG stays PNG (diagrams, screenshots); everything else becomes JPEG. */
export function outputType(inputType: string) {
  return inputType === 'image/png' ? 'image/png' : 'image/jpeg'
}

/** "Boiler plate.HEIC" + image/jpeg → "Boiler plate.jpg" */
export function outputName(name: string, type: string) {
  const ext = type === 'image/png' ? '.png' : '.jpg'
  const base = name.replace(/\.[^.]+$/, '')
  return base + ext
}

/**
 * Returns a smaller copy of an image, or the original file when it is not an
 * image, is already small, can't be decoded, or wouldn't get any smaller.
 */
export async function shrinkImage(file: File): Promise<File> {
  if (!DECODABLE.includes(file.type)) return file
  const isHeic = file.type === 'image/heic' || file.type === 'image/heif'

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return file // e.g. HEIC on browsers that can't decode it; checkFile will explain
  }

  try {
    const { width, height } = targetSize(bitmap.width, bitmap.height)
    const type = outputType(file.type)
    const needsWork =
      isHeic || width < bitmap.width || (type === 'image/jpeg' && file.size > REENCODE_ABOVE)
    if (!needsWork) return file

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    if (type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff' // JPEG has no transparency
      ctx.fillRect(0, 0, width, height)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, type === 'image/jpeg' ? JPEG_QUALITY : undefined),
    )
    if (!blob || (!isHeic && blob.size >= file.size)) return file
    return new File([blob], outputName(file.name, type), { type, lastModified: file.lastModified })
  } catch {
    return file
  } finally {
    bitmap.close()
  }
}
