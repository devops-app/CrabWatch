import { parseMarkdown } from '../utils/markdown'

describe('parseMarkdown', () => {
  it('parses headings, paragraphs, and horizontal rules', () => {
    expect(parseMarkdown('# Title\n\nSome text\n\n---\n\n## Sub')).toEqual([
      { type: 'h1', text: 'Title' },
      { type: 'p', text: 'Some text' },
      { type: 'hr' },
      { type: 'h2', text: 'Sub' },
    ])
  })

  it('groups consecutive list items, marking indented items as depth 1', () => {
    expect(parseMarkdown('- one\n- two\n  - nested\n* three')).toEqual([
      {
        type: 'ul',
        items: [
          { text: 'one', depth: 0 },
          { text: 'two', depth: 0 },
          { text: 'nested', depth: 1 },
          { text: 'three', depth: 0 },
        ],
      },
    ])
  })

  it('does not treat a marker without a following space as a list item', () => {
    expect(parseMarkdown('-notalist')).toEqual([{ type: 'p', text: '-notalist' }])
  })

  it('handles a long whitespace-only line without pathological slowdown', () => {
    const start = Date.now()
    expect(parseMarkdown(' '.repeat(100_000))).toEqual([])
    expect(Date.now() - start).toBeLessThan(1000)
  })
})
