import { sanitizeInput, sanitizeText } from '../sanitize'

describe('sanitizeInput', () => {
  it('strips HTML tags', () => {
    expect(sanitizeInput('<b>hello</b> world')).toBe('hello world')
    expect(sanitizeInput('<script>alert(1)</script>safe')).toBe('alert(1)safe')
  })

  it('drops an unterminated tag to end of input', () => {
    expect(sanitizeInput('keep <unterminated')).toBe('keep')
  })

  it('strips NUL bytes', () => {
    expect(sanitizeInput('a\0b')).toBe('ab')
  })

  it('trims and enforces maxLength', () => {
    expect(sanitizeInput('  padded  ')).toBe('padded')
    expect(sanitizeInput('abcdef', 3)).toBe('abc')
  })

  it('returns empty string for falsy input', () => {
    expect(sanitizeInput('')).toBe('')
  })

  it('handles a long unterminated tag without pathological slowdown', () => {
    const input = '<' + 'a'.repeat(100_000)
    const start = Date.now()
    expect(sanitizeInput(input)).toBe('')
    expect(Date.now() - start).toBeLessThan(1000)
  })

  it('sanitizeText returns null for empty input', () => {
    expect(sanitizeText(null)).toBeNull()
    expect(sanitizeText('<i>note</i>')).toBe('note')
  })
})
