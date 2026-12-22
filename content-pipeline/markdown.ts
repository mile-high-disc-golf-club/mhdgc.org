import type { Marked, Token, Tokens } from 'marked'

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
