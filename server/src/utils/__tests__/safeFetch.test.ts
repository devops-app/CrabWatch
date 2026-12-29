const mockGetConfig = jest.fn()

jest.mock('../../services/container', () => ({
  getConfig: () => mockGetConfig(),
}))

const SAFE_URL =
  'https://crabwatch04052026.blob.core.windows.net/crabwatch-uploads/analysis/photo.jpg?sig=token'

function loadSafeFetch() {
  jest.resetModules()
  mockGetConfig.mockReturnValue({
    azureStorage: {
      connectionString:
        'DefaultEndpointsProtocol=https;AccountName=crabwatch04052026;AccountKey=key;EndpointSuffix=core.windows.net',
      containerName: 'crabwatch-uploads',
    },
  })
  let mod: typeof import('../safeFetch')
  jest.isolateModules(() => {
    mod = require('../safeFetch')
  })
  return mod!
}

function mockFetchResponse(body: string, headers: Record<string, string> = {}) {
  const buffer = Buffer.from(body)
  return {
    ok: true,
    status: 200,
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
    arrayBuffer: async () => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
  }
}

describe('fetchSafeImageBuffer', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
    jest.restoreAllMocks()
  })

  it('rejects unsafe URLs without fetching', async () => {
    const { fetchSafeImageBuffer } = loadSafeFetch()
    global.fetch = jest.fn()
    await expect(fetchSafeImageBuffer('https://169.254.169.254/latest/meta-data/')).rejects.toThrow(
      'Blocked unsafe image URL'
    )
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('fetches a safe image with redirects disabled', async () => {
    const { fetchSafeImageBuffer } = loadSafeFetch()
    global.fetch = jest.fn().mockResolvedValue(mockFetchResponse('jpeg-bytes', { 'content-type': 'image/jpeg' }))
    const { buffer, contentType } = await fetchSafeImageBuffer(SAFE_URL)
    expect(buffer.toString()).toBe('jpeg-bytes')
    expect(contentType).toBe('image/jpeg')
    expect(global.fetch).toHaveBeenCalledWith(SAFE_URL, expect.objectContaining({ redirect: 'error' }))
  })

  it('rejects non-image content types', async () => {
    const { fetchSafeImageBuffer } = loadSafeFetch()
    global.fetch = jest.fn().mockResolvedValue(mockFetchResponse('<html/>', { 'content-type': 'text/html' }))
    await expect(fetchSafeImageBuffer(SAFE_URL)).rejects.toThrow('Unexpected content type')
  })

  it('rejects bodies over the size cap', async () => {
    const { fetchSafeImageBuffer } = loadSafeFetch()
    global.fetch = jest.fn().mockResolvedValue(mockFetchResponse('x'.repeat(100), { 'content-type': 'image/jpeg' }))
    await expect(fetchSafeImageBuffer(SAFE_URL, { maxBytes: 10 })).rejects.toThrow('exceeds size limit')
  })

  it('rejects oversized content-length headers before reading the body', async () => {
    const { fetchSafeImageBuffer } = loadSafeFetch()
    const response = mockFetchResponse('small', { 'content-type': 'image/jpeg', 'content-length': '999999' })
    response.arrayBuffer = jest.fn()
    global.fetch = jest.fn().mockResolvedValue(response)
    await expect(fetchSafeImageBuffer(SAFE_URL, { maxBytes: 10 })).rejects.toThrow('exceeds size limit')
    expect(response.arrayBuffer).not.toHaveBeenCalled()
  })

  it('throws on non-OK responses', async () => {
    const { fetchSafeImageBuffer } = loadSafeFetch()
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404, headers: { get: () => null } })
    await expect(fetchSafeImageBuffer(SAFE_URL)).rejects.toThrow('Failed to fetch image: 404')
  })
})
