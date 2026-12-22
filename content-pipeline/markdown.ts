import { Marked, type Token, type Tokens } from 'marked'

/**
 * The Markdown renderer for every content file. Raw HTML is rejected: prose stays in
 * the design system, and photos must use ResponsiveImage instead of bypassing the
 * image pipeline through Markdown.
 */
export function contentMarkdown() {
  return new Marked({
    renderer: {
      html() {
        throw new Error('Raw HTML is not supported in content Markdown')
      },
      image() {
        throw new Error('Use ResponsiveImage for photos, not Markdown image syntax')
      },
      heading({ depth, tokens }) {
        if (depth !== 2 && depth !== 3) throw new Error('Markdown headings must be ## or ###')
        return `<h${depth}>${this.parser.parseInline(tokens)}</h${depth}>\n`
      },
      link({ href, tokens }) {
        if (!/^(https?:\/\/|mailto:|\/(?![/\\])|#)/i.test(href))
          throw new Error(`Unsupported link: ${href}`)
        const escaped = href
          .replaceAll('&', '&amp;')
          .replaceAll('"', '&quot;')
          .replaceAll('<', '&lt;')
        return `<a href="${escaped}">${this.parser.parseInline(tokens)}</a>`
      },
    },
  })
}

/**
 * A post's summary for cards and search results: the text of its first paragraph,
 * cut at a word under `max` characters.
 */
export function postExcerpt(markdown: Marked, content: string, max = 200) {
  const paragraph = markdown
    .lexer(content)
    .find((token): token is Tokens.Paragraph => token.type === 'paragraph')
  if (!paragraph) return ''
  function plain(tokens: Token[] = []): string {
    return tokens
      .map((token) =>
        'tokens' in token && token.tokens
          ? plain(token.tokens)
          : token.type === 'br'
            ? ' '
            : 'text' in token
              ? String(token.text)
              : '',
      )
      .join('')
  }
  const text = plain(paragraph.tokens)
    .replace(
      /&(amp|lt|gt|quot|#39);/g,
      (_, name: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name] ?? '',
    )
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  // At the last space, unless there's none to cut at, as in a long link.
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, '')}…`
}
