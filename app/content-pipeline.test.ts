import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { expect, test } from 'vitest'

import { bannersSchema, compileContent } from '../content.config'

import { contentAssetsOrigin } from '~shared/content-assets'

test('compiles images, metadata, Markdown and board references; rejects bad edits', async () => {
  const root = await mkdtemp(join(tmpdir(), 'mhdgc-content-'))
  try {
    await mkdir(join(root, 'images', 'board'), { recursive: true })
    await mkdir(join(root, 'pages'))
    await mkdir(join(root, 'blog'))
    await writeFile(join(root, 'blog-categories.json'), '[]')
    await writeFile(join(root, 'images', '.gitkeep'), '')
    await mkdir(join(root, 'images', '.thumbs'))
    await writeFile(join(root, 'images', '.thumbs', 'notes.txt'), '')
    await writeFile(
      join(root, 'images', 'photo.png'),
      await sharp({ create: { width: 400, height: 200, channels: 3, background: '#123456' } })
        .png()
        .toBuffer(),
    )
    await writeFile(
      join(root, 'images', 'board', 'logo.png'),
      await sharp({
        create: {
          width: 100,
          height: 100,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .png()
        .toBuffer(),
    )
    const page =
      '---\ntitle: Test\ndescription: Test description\nogImage: photo.png\n---\n## Section\n\n**Copy** with [link](/about) and [query](https://example.com/?a=1&b=2).'
    const pagePath = join(root, 'pages', 'test.md')
    const boardPath = join(root, 'board.json')
    await writeFile(pagePath, page)
    await writeFile(
      boardPath,
      '[{"name":"Test name","roles":[],"tenure":["Test tenure"],"photo":"/content/images/board/logo.png"}]',
    )
    const calendarsPath = join(root, 'calendars.json')
    const calendar = {
      id: 'c_abc123@group.calendar.google.com',
      name: 'Test calendar',
      slug: 'test',
      icon: 'tag',
      color: 'event-tags',
    }
    await writeFile(calendarsPath, JSON.stringify([calendar]))
    const { data, assets } = await compileContent(root, { images: 'remote' })
    expect(data.pages.test.html).toContain('<h2>Section</h2>')
    expect(data.pages.test.html).toContain('<strong>Copy</strong>')
    expect(data.pages.test.html).toContain('href="/about"')
    expect(data.pages.test.html).toContain('href="https://example.com/?a=1&amp;b=2"')
    expect(data.pages.test.ogImage).toEqual(data.images['photo.png'])
    expect(data.images['photo.png']).toMatchObject({ width: 400, height: 200 })
    // Remote images link to R2 and add nothing to the build.
    expect(assets.size).toBe(0)
    const remote = new RegExp(`^${contentAssetsOrigin}/v1/[a-f0-9]{16}/`)
    expect(data.images['photo.png'].src).toMatch(remote)
    // Opaque images fall back to JPEG; transparent ones keep PNG.
    expect(data.images['photo.png'].src).toMatch(/\/400\.jpg$/)
    expect(data.images['board/logo.png'].src).toMatch(/\/100\.png$/)
    expect(Object.keys(data.images)).toEqual(['board/logo.png', 'photo.png'])
    expect(data.board[0].photo).toBe('board/logo.png')
    expect(data.calendars).toEqual([calendar])
    // There's no banners.json, so there's no banner.
    expect(data.banners).toEqual([])
    expect(data.pages.test.features).toBeUndefined()
    expect(data.pages.test.photo).toBeUndefined()
    expect(data.images['photo.png'].sources.map((source) => source.type)).toEqual([
      'image/avif',
      'image/webp',
    ])
    // Never enlarged: 320 and the original's 400, but not 640.
    const avif = data.images['photo.png'].sources[0].srcSet.split(', ')
    expect(avif).toHaveLength(2)
    expect(avif[0]).toMatch(remote)
    expect(avif.map((candidate) => candidate.replace(/^\S+\//, ''))).toEqual([
      '320.avif 320w',
      '400.avif 400w',
    ])

    // Local images serve the originals, unencoded, from the site.
    const local = await compileContent(root, { images: 'local' })
    const localPhoto = local.data.images['photo.png']
    expect(localPhoto).toMatchObject({ width: 400, height: 200, sources: [] })
    expect(localPhoto.src).toMatch(/^\/content-assets\/[a-f0-9]{16}\.png$/)
    expect(local.assets.get(localPhoto.src)).toEqual(
      await readFile(join(root, 'images', 'photo.png')),
    )
    expect(local.data.pages.test.ogImage).toEqual(localPhoto)
    await writeFile(boardPath, '[{"name":"Test","roles":[],"tenure":["T"],"typo":true}]')
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    await writeFile(
      boardPath,
      '[{"name":"Test","roles":[],"tenure":["T"],"photo":"/content/images/missing.png"}]',
    )
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow(
      'Unknown content image',
    )
    // A board photo is a repository path, as the CMS writes it.
    await writeFile(
      boardPath,
      '[{"name":"Test","roles":[],"tenure":["T"],"photo":"board/logo.png"}]',
    )
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow('/content/images/')
    // The CMS leaves out an empty roles list.
    await writeFile(boardPath, '[{"name":"Test","tenure":["T"]}]')
    expect((await compileContent(root, { images: 'remote' })).data.board).toEqual([
      { name: 'Test', roles: [], tenure: ['T'] },
    ])
    await writeFile(boardPath, '[{"name":"Test","roles":[],"tenure":[]}]')
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    await writeFile(boardPath, '[]')
    for (const invalid of [
      page.replace('title: Test\n', ''),
      page.replace('ogImage: photo.png', 'ogImage: missing.png'),
      `${page}\n<script>alert(1)</script>`,
      `${page}\n![photo](https://example.com/photo.jpg)`,
      `${page}\n[bad](javascript:alert(1))`,
      `${page}\n[bad](/\\example.com)`,
      `${page}\n# Wrong heading`,
      page.replace('ogImage', 'features: []\nogImage'),
      page.replace(
        'ogImage',
        'features:\n  - icon: flag\n    title: T\n    description: D\nogImage',
      ),
      page.replace('ogImage', 'features:\n  - icon: tag\n    title: T\nogImage'),
      page.replace(
        'ogImage',
        'features:\n  - icon: tag\n    title: T\n    description: D\n    link:\n      text: L\n      href: https://example.com\nogImage',
      ),
      page.replace(
        'ogImage',
        'features:\n  - icon: tag\n    title: T\n    description: D\n    link:\n      text: L\n      href: /\\example.com\nogImage',
      ),
      // A photo is a repository path, as the CMS writes it, with alt text.
      page.replace('ogImage', 'photo:\n  src: photo.png\n  alt: A\nogImage'),
      page.replace('ogImage', 'photo:\n  src: /content/images/missing.png\n  alt: A\nogImage'),
      page.replace('ogImage', 'photo:\n  src: /content/images/photo.png\nogImage'),
    ]) {
      await writeFile(pagePath, invalid)
      await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    }
    const feature = {
      icon: 'tag',
      title: 'Tags',
      description: 'Weekly rounds',
      link: { text: 'See the rounds', href: '/events?cal=tags' },
    }
    await writeFile(
      pagePath,
      page.replace(
        'ogImage',
        'features:\n  - icon: tag\n    title: Tags\n    description: Weekly rounds\n    link:\n      text: See the rounds\n      href: /events?cal=tags\nogImage',
      ),
    )
    expect((await compileContent(root, { images: 'remote' })).data.pages.test.features).toEqual([
      feature,
    ])
    await writeFile(
      pagePath,
      page.replace('ogImage', 'photo:\n  src: /content/images/photo.png\n  alt: A photo\nogImage'),
    )
    expect((await compileContent(root, { images: 'remote' })).data.pages.test.photo).toEqual({
      image: data.images['photo.png'],
      alt: 'A photo',
    })
    await writeFile(pagePath, page)
    await writeFile(boardPath, '{invalid json')
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    await writeFile(boardPath, '[]')
    for (const invalid of [
      [],
      [{ ...calendar, id: 'c_abc123' }],
      [{ ...calendar, slug: 'Test Slug' }],
      [{ ...calendar, icon: 'Tag' }],
      [{ ...calendar, icon: 'flag' }],
      [{ ...calendar, color: 'blue-500' }],
      [{ ...calendar, color: 'event-test' }],
      [{ ...calendar, color: 'event-tags-soft' }],
      [{ ...calendar, enabled: true }],
      [calendar, { ...calendar, slug: 'other' }],
      [calendar, { ...calendar, id: 'c_other@group.calendar.google.com' }],
    ]) {
      await writeFile(calendarsPath, JSON.stringify(invalid))
      await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('compiles blog posts newest first, with their categories and media; rejects bad posts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'mhdgc-blog-'))
  try {
    await mkdir(join(root, 'images', 'blog'), { recursive: true })
    await mkdir(join(root, 'pages'))
    await mkdir(join(root, 'blog'))
    const png = await sharp({
      create: { width: 160, height: 90, channels: 3, background: '#123456' },
    })
      .png()
      .toBuffer()
    await writeFile(join(root, 'images', 'blog', 'one.png'), png)
    await writeFile(join(root, 'images', 'blog', 'two.png'), png)
    await writeFile(join(root, 'board.json'), '[]')
    await writeFile(
      join(root, 'calendars.json'),
      JSON.stringify([
        {
          id: 'c_abc123@group.calendar.google.com',
          name: 'Test',
          slug: 'test',
          icon: 'tag',
          color: 'event-tags',
        },
      ]),
    )
    const categoriesPath = join(root, 'blog-categories.json')
    await writeFile(
      categoriesPath,
      JSON.stringify([
        { name: 'Videos', slug: 'videos' },
        { name: 'Tournament News', slug: 'tournament-news' },
      ]),
    )
    const video = [
      '---',
      'title: A video',
      'date: 2026-12-10',
      'author: Test Author',
      'categories: [tournament-news, videos]',
      'media:',
      '  type: video',
      '  url: https://youtu.be/BYpfS7tfhNI?si=share',
      '  thumbnail: /content/images/blog/one.png',
      '---',
      '',
      'The **first** paragraph, with [a link](/events) & more.',
      '',
      'The second paragraph.',
    ].join('\n')
    const photos = [
      '---',
      'title: Photos',
      "date: '2026-11-01'",
      'author: Test Author',
      'categories: [videos]',
      'media:',
      '  type: photos',
      '  photos:',
      '    - src: /content/images/blog/two.png',
      '      alt: Two',
      '    - src: /content/images/blog/one.png',
      '      alt: One',
      '---',
      '',
      `${'word '.repeat(60)}end`,
    ].join('\n')
    const plain =
      '---\ntitle: Plain\ndate: 2026-12-10\nauthor: A\ncategories: [videos]\n---\n\nText'
    const videoPath = join(root, 'blog', 'a-video.md')
    await writeFile(videoPath, video)
    await writeFile(join(root, 'blog', 'photos.md'), photos)
    await writeFile(join(root, 'blog', 'plain.md'), plain)
    await writeFile(join(root, 'blog', 'notes.txt'), 'ignored')

    const { data } = await compileContent(root, { images: 'remote' })
    // Newest first; the same day by title.
    expect(data.posts.map(({ slug }) => slug)).toEqual(['a-video', 'plain', 'photos'])
    const [first, , third] = data.posts
    expect(first).toMatchObject({
      title: 'A video',
      date: '2026-12-10',
      author: 'Test Author',
      categories: [
        { name: 'Tournament News', slug: 'tournament-news' },
        { name: 'Videos', slug: 'videos' },
      ],
      media: { type: 'video', id: 'BYpfS7tfhNI', thumbnail: data.images['blog/one.png'] },
      excerpt: 'The first paragraph, with a link & more.',
    })
    expect(first.html).toContain('<strong>first</strong>')
    expect(first.html).toContain('The second paragraph.')
    expect(third.date).toBe('2026-11-01')
    expect(third.media).toEqual({
      type: 'photos',
      photos: [
        { image: data.images['blog/two.png'], alt: 'Two' },
        { image: data.images['blog/one.png'], alt: 'One' },
      ],
    })
    // Cut at a word, under 200 characters.
    expect(third.excerpt).toMatch(/^word( word)+…$/)
    expect(third.excerpt.length).toBeLessThanOrEqual(200)
    expect(data.posts[1].media).toBeUndefined()
    // A first paragraph with no space to cut at, such as a long link, is cut short.
    await writeFile(join(root, 'blog', 'plain.md'), plain.replace('Text', 'x'.repeat(300)))
    const long = (await compileContent(root, { images: 'remote' })).data.posts.find(
      ({ slug }) => slug === 'plain',
    )
    expect(long?.excerpt).toBe(`${'x'.repeat(199)}…`)
    await writeFile(join(root, 'blog', 'plain.md'), plain)
    expect(data.blogCategories.map(({ slug }) => slug)).toEqual(['videos', 'tournament-news'])

    for (const url of ['https://www.youtube.com/watch?v=BYpfS7tfhNI', 'BYpfS7tfhNI']) {
      await writeFile(videoPath, video.replace('https://youtu.be/BYpfS7tfhNI?si=share', url))
      const compiled = await compileContent(root, { images: 'remote' })
      expect(compiled.data.posts[0].media).toMatchObject({ id: 'BYpfS7tfhNI' })
    }
    for (const invalid of [
      video.replace('title: A video\n', ''),
      video.replace('author: Test Author\n', ''),
      video.replace('date: 2026-12-10', 'date: December 10'),
      video.replace('date: 2026-12-10', "date: '2026-02-31'"),
      video.replace('[tournament-news, videos]', '[]'),
      video.replace('[tournament-news, videos]', '[news]'),
      video.replace('https://youtu.be/BYpfS7tfhNI?si=share', 'https://vimeo.com/123'),
      video.replace('/content/images/blog/one.png', '/content/images/blog/missing.png'),
      video.replace('/content/images/blog/one.png', 'blog/one.png'),
      video.replace('  type: video', '  type: audio'),
      video.replace('  thumbnail: /content/images/blog/one.png\n', ''),
      // No text, only a heading: nothing for the card's excerpt.
      video.replace(/The \*\*first[\s\S]*/, '## Only a heading'),
      `${video}\n\n![photo](/content/images/blog/one.png)`,
      video.replace('author: Test Author', 'author: Test Author\nsummary: Extra'),
    ]) {
      await writeFile(videoPath, invalid)
      await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    }
    await writeFile(videoPath, video)
    await writeFile(join(root, 'blog', 'Bad Name.md'), plain)
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow('lowercase')
    await rm(join(root, 'blog', 'Bad Name.md'))
    await writeFile(
      join(root, 'blog', 'photos.md'),
      photos.replace(/ {2}photos:[\s\S]*?---/, '  photos: []\n---'),
    )
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    await writeFile(join(root, 'blog', 'photos.md'), photos.replace('      alt: Two\n', ''))
    await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    await writeFile(join(root, 'blog', 'photos.md'), photos)
    for (const invalid of [
      [{ name: 'Videos', slug: 'Videos' }],
      [{ name: '', slug: 'videos' }],
      [
        { name: 'Videos', slug: 'videos' },
        { name: 'More videos', slug: 'videos' },
      ],
    ]) {
      await writeFile(categoriesPath, JSON.stringify(invalid))
      await expect(compileContent(root, { images: 'remote' })).rejects.toThrow()
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('compiles section pages, checks their anchors and links to them; rejects bad sections', async () => {
  const root = await mkdtemp(join(tmpdir(), 'mhdgc-sections-'))
  try {
    await mkdir(join(root, 'images', 'membership'), { recursive: true })
    await mkdir(join(root, 'pages'))
    await mkdir(join(root, 'blog'))
    await writeFile(
      join(root, 'images', 'membership', 'tags.png'),
      await sharp({ create: { width: 160, height: 90, channels: 3, background: '#123456' } })
        .png()
        .toBuffer(),
    )
    await writeFile(join(root, 'board.json'), '[]')
    await writeFile(join(root, 'blog-categories.json'), '[]')
    await writeFile(
      join(root, 'calendars.json'),
      JSON.stringify([
        {
          id: 'c_abc123@group.calendar.google.com',
          name: 'Test',
          slug: 'test',
          icon: 'tag',
          color: 'event-tags',
        },
      ]),
    )
    const membership = [
      '---',
      'title: Membership',
      'description: D',
      'sections:',
      '  - type: text',
      '    id: how-to-join',
      '    heading: How to Join',
      '    style: card',
      '    body: |',
      '      **Come** and [contact us](/about#contact-us).',
      '    button:',
      '      text: Find a Tag Match',
      '      href: /events',
      '  - type: photo-text',
      '    photo:',
      '      src: /content/images/membership/tags.png',
      '      alt: Tags',
      '    body: Your bag tag.',
      '  - type: steps',
      '    id: how-tag-matches-work',
      '    heading: How Do Tag Matches Work?',
      '    intro: Here’s how.',
      '    steps:',
      '      - title: Check In',
      '        description: Sign in.',
      '    note: A **note**.',
      '---',
      '',
    ].join('\n')
    const membershipPath = join(root, 'pages', 'membership.md')
    const aboutPath = join(root, 'pages', 'about.md')
    const homePath = join(root, 'pages', 'home.md')
    const about = '---\ntitle: Meet the Board\ndescription: D\n---\n'
    const home =
      '---\ntitle: Home\ndescription: D\nfeatures:\n  - icon: tag\n    title: T\n    description: D\n    link:\n      text: Join\n      href: /membership#how-to-join\n---\n\nSee [matches](/membership#how-tag-matches-work).\n'
    await writeFile(membershipPath, membership)
    await writeFile(aboutPath, about)
    await writeFile(homePath, home)

    const { data } = await compileContent(root, { images: 'remote' })
    expect(data.pages.membership.sections).toEqual([
      {
        type: 'text',
        id: 'how-to-join',
        heading: 'How to Join',
        html: '<p><strong>Come</strong> and <a href="/about#contact-us">contact us</a>.</p>\n',
        button: { text: 'Find a Tag Match', href: '/events' },
        style: 'card',
      },
      {
        type: 'photo-text',
        html: '<p>Your bag tag.</p>\n',
        photo: { image: data.images['membership/tags.png'], alt: 'Tags' },
        // Left unless the section says otherwise.
        photoPosition: 'left',
      },
      {
        type: 'steps',
        id: 'how-tag-matches-work',
        heading: 'How Do Tag Matches Work?',
        introHtml: '<p>Here’s how.</p>\n',
        steps: [{ title: 'Check In', description: 'Sign in.' }],
        noteHtml: '<p>A <strong>note</strong>.</p>\n',
      },
    ])
    // About has no sections yet, so it has none, and pages without them have no field.
    expect(data.pages.about.sections).toBeUndefined()
    expect(data.pages.home.sections).toBeUndefined()
    const plain = membership.replace('    style: card\n', '')
    await writeFile(
      membershipPath,
      plain.replace('    body: Your', '    photoPosition: right\n    body: Your'),
    )
    const defaults = (await compileContent(root, { images: 'remote' })).data.pages.membership
    expect(
      defaults.sections?.map((section) => ('style' in section ? section.style : section.type)),
    ).toEqual(['plain', 'photo-text', 'steps'])
    expect(defaults.sections?.[1]).toMatchObject({ photoPosition: 'right' })

    const invalid: [string, string, string?][] = [
      // An unknown type, a misspelled field or a missing required one.
      [membershipPath, membership.replace('type: steps', 'type: video')],
      [membershipPath, membership.replace('    heading: How to Join\n', '')],
      [membershipPath, membership.replace('heading: How to Join', 'title: How to Join')],
      [membershipPath, membership.replace('style: card', 'style: panel')],
      [
        membershipPath,
        membership.replace('    body: Your', '    photoPosition: top\n    body: Your'),
      ],
      [
        membershipPath,
        membership.replace(
          '      - title: Check In\n        description: Sign in.\n',
          '      []\n',
        ),
      ],
      [membershipPath, membership.replace('href: /events', 'href: https://example.com')],
      // Anchors are unique slugs, and can't take a fixed section's.
      [
        membershipPath,
        membership.replace('id: how-tag-matches-work', 'id: how-to-join'),
        'Duplicate section id',
      ],
      [membershipPath, membership.replace('id: how-to-join', 'id: How to Join')],
      [
        aboutPath,
        about.replace(
          '---\n',
          '---\nsections:\n  - type: text\n    id: contact-us\n    heading: H\n    body: B\n',
        ),
        'already has the anchor contact-us',
      ],
      // Photos are repository paths the build has, with alt text.
      [
        membershipPath,
        membership.replace('/content/images/membership/tags.png', '/content/images/missing.png'),
        'Unknown content image',
      ],
      [membershipPath, membership.replace('      alt: Tags\n', '')],
      // Section Markdown follows the page body's rules.
      [membershipPath, membership.replace('body: Your bag tag.', 'body: <b>Your</b> bag tag.')],
      [membershipPath, membership.replace('body: Your bag tag.', "body: '# Your bag tag'")],
      [
        membershipPath,
        membership.replace('note: A **note**.', 'note: "![t](https://example.com/t.png)"'),
      ],
      // A section page's text is in sections, and other pages don't show them.
      [membershipPath, `${membership}\nStray text.\n`, 'write the page'],
      [homePath, home.replace('features:', 'sections: []\nfeatures:'), "doesn't show sections"],
      // A link to a section page's anchor must name one it has.
      [
        homePath,
        home.replace('#how-to-join', '#join'),
        '/membership has no section with the id join',
      ],
      [
        membershipPath,
        membership.replace('/about#contact-us', '/about#contact'),
        '/about has no section with the id contact',
      ],
      [
        membershipPath,
        membership.replace('    id: how-tag-matches-work\n', ''),
        'how-tag-matches-work',
      ],
    ]
    for (const [path, source, message] of invalid) {
      const original = await readFile(path, 'utf8')
      await writeFile(path, source)
      await expect(compileContent(root, { images: 'remote' }), source).rejects.toThrow(message)
      await writeFile(path, original)
    }
    // Full mhdgc.org URLs and trailing slashes are checked too.
    for (const link of [
      'https://www.mhdgc.org/membership#join',
      'https://mhdgc.org/membership#join',
      '/membership/#join',
    ]) {
      await writeFile(homePath, home.replace('/membership#how-tag-matches-work', link))
      await expect(compileContent(root, { images: 'remote' }), link).rejects.toThrow(
        '/membership has no section with the id join',
      )
    }
    // Punctuation after an anchor in prose isn't part of it.
    await writeFile(
      homePath,
      `${home}\nSee /membership#how-to-join. Or [this](https://www.mhdgc.org/membership/#how-to-join).\n`,
    )
    await expect(compileContent(root, { images: 'remote' })).resolves.toBeDefined()
    // Only section pages' anchors are checked: other pages' come from their code.
    await writeFile(homePath, home.replace('/membership#how-to-join', '/events#anything'))
    await expect(compileContent(root, { images: 'remote' })).resolves.toBeDefined()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('reads banners, with optional details, tagline and end date; rejects bad banners', () => {
  const banner = {
    title: '2027 MHDGC First Tags',
    art: 'first-tags',
    link: {
      text: 'Register',
      href: 'https://www.discgolfscene.com/tournament/2027_MHDGC_First_Tags',
    },
  }
  expect(bannersSchema.parse([banner])).toEqual([banner])
  const full = { ...banner, details: 'Friday', tagline: 'Tags are fun', ends: '2027-01-01' }
  expect(bannersSchema.parse([full])).toEqual([full])
  // An uploaded image works in place of an illustration.
  const image = { src: '/content/images/banners/badge.png', alt: 'A badge' }
  expect(bannersSchema.parse([{ ...banner, art: undefined, image }])[0].image).toEqual({
    src: 'banners/badge.png',
    alt: 'A badge',
  })
  // A site path works as well as another site.
  expect(
    bannersSchema.parse([{ ...banner, link: { text: 'Events', href: '/events' } }]),
  ).toHaveLength(1)
  for (const invalid of [
    { ...banner, title: ' ' },
    { ...banner, details: '' },
    { ...banner, art: 'ice bowl' },
    // One picture: an illustration or an image, not both or neither.
    { ...banner, image },
    { ...banner, art: undefined },
    { ...banner, art: undefined, image: { src: 'banners/badge.png', alt: 'A badge' } },
    { ...banner, art: undefined, image: { src: image.src, alt: '' } },
    { ...banner, link: { text: 'Register', href: 'http://example.com' } },
    { ...banner, link: { text: 'Register', href: '//example.com' } },
    { ...banner, link: { text: 'Register', href: 'events' } },
    { ...banner, link: { text: '', href: '/events' } },
    { ...banner, ends: '2027-02-31' },
    { ...banner, ends: 'January 1' },
    { ...banner, starts: '2026-12-01' },
  ])
    expect(bannersSchema.safeParse([invalid]).success).toBe(false)
})
