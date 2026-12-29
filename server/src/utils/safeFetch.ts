import { isSafeImageUrl } from './urlValidation'

/**
 * Fetch a remote image after SSRF validation, with defense-in-depth:
 * redirects are disabled (a 3xx could bounce to an internal address),
 * the response must be an image, and the body is capped so a hostile
 * or misconfigured origin cannot exhaust memory.
 */
export const MAX_REMOTE_IMAGE_BYTES = 20 * 1024 * 1024

export async function fetchSafeImageBuffer(
  imageUrl: string,
  options: { timeoutMs?: number; maxBytes?: number } = {}
): Promise<{ buffer: Buffer; contentType: string }> {
  if (!isSafeImageUrl(imageUrl)) {
    throw new Error(`Blocked unsafe image URL: ${imageUrl.slice(0, 100)}`)
  }

  const timeoutMs = options.timeoutMs ?? 12000
  const maxBytes = options.maxBytes ?? MAX_REMOTE_IMAGE_BYTES
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(imageUrl, {
      signal: controller.signal,
      redirect: 'error',
    })
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`)
    }
    const contentType = response.headers.get('content-type') || 'image/jpeg'
    if (!contentType.startsWith('image/')) {
      throw new Error(`Unexpected content type for image fetch: ${contentType}`)
    }
    const declaredLength = Number(response.headers.get('content-length'))
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new Error(`Image response exceeds size limit: ${declaredLength} bytes`)
    }
    const arrayBuffer = await response.arrayBuffer()
    if (arrayBuffer.byteLength > maxBytes) {
      throw new Error(`Image response exceeds size limit: ${arrayBuffer.byteLength} bytes`)
    }
    return { buffer: Buffer.from(arrayBuffer), contentType }
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Image fetch timed out')
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}
