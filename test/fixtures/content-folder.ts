import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The one calendar in a `withContentFolder` folder. */
export const testCalendar = {
  id: 'c_abc123@group.calendar.google.com',
  name: 'Test calendar',
  slug: 'test',
  icon: 'tag',
  color: 'event-tags',
}

/**
 * Runs a test on the smallest `content/` folder that compiles, in a temporary folder
 * that's removed afterward: no pages, posts, photos, board members or blog categories.
 */
export async function withContentFolder(run: (root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), 'mhdgc-content-'))
  try {
    for (const folder of ['images', 'pages', 'blog']) await mkdir(join(root, folder))
    await writeFile(join(root, 'board.json'), '[]')
    await writeFile(join(root, 'blog-categories.json'), '[]')
    await writeFile(join(root, 'calendars.json'), JSON.stringify([testCalendar]))
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
