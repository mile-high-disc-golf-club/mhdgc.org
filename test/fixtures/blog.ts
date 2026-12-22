// Blog posts for stories and tests, not shipped with the site. The two video posts
// match content/blog; the others are samples, to show photos, a post without media
// and a long title.
import classic from '~/../content/images/blog/bypfs7tfhni.jpg'
import challenge from '~/../content/images/blog/f2dkiwxatsy.jpg'
import course from '~/../content/images/home/course.jpg'
import bagTags from '~/../content/images/membership/bag-tags.jpg'
import type { BlogCategory, BlogPost, ContentImage } from '~/content'
import { postSummary } from '~/lib'

function image(src: string, width: number, height: number): ContentImage {
  return { src, width, height, sources: [] }
}

const videos = { name: 'Videos', slug: 'videos' }
const tournaments = { name: 'Tournaments', slug: 'tournaments' }
const samples = { name: 'Samples', slug: 'samples' }
export const blogCategories: BlogCategory[] = [videos, tournaments, samples]

const challengeText =
  'Vintage tournament from 2015 featuring Colorado legends: Eagle McMahon, Joe Rovere, Nate Metzler, Pat Blazek, and J.C. Kester.'
const classicText =
  'Vintage tournament from 2015 featuring Joe Rovere, J.C. Kester, Gabe Franklin, and Chris Thomas.'
const sampleText =
  'A sample post for stories and tests. Its first paragraph is long enough to show how a card cuts an excerpt to two lines, so the cards in a row stay the same height whatever their posts say.'

export const videoPost: BlogPost = {
  slug: 'the-2015-high-plains-challenge',
  title: 'The 2015 High Plains Challenge',
  date: '2026-12-10',
  author: 'Harriette Shakeri',
  categories: [videos, tournaments],
  media: { type: 'video', id: 'F2DkIwXATsY', thumbnail: image(challenge, 1280, 720) },
  excerpt: challengeText,
  html: `<p>${challengeText}</p>\n`,
}

export const photosPost: BlogPost = {
  slug: 'sample-photos',
  title: 'Sample post with photos',
  date: '2026-11-02',
  author: 'Harriette Shakeri',
  categories: [samples],
  media: {
    type: 'photos',
    photos: [
      {
        image: image(course, 1280, 891),
        alt: 'Disc golf basket among evergreen trees, with gondolas and mountains beyond',
      },
      { image: image(bagTags, 1152, 1152), alt: 'Sample photo of bag tags' },
      { image: image(classic, 1280, 720), alt: 'Sample photo of a tournament round' },
    ],
  },
  excerpt: sampleText,
  html: `<p>${sampleText}</p>\n<h2>A heading</h2>\n<p>More sample text, with <a href="/events">a link</a>.</p>\n`,
}

export const textPost: BlogPost = {
  slug: 'sample-text-only',
  title: 'A sample post with no photos or video, and a title long enough to wrap',
  date: '2026-10-15',
  author: 'Harriette Shakeri',
  categories: [samples, tournaments],
  excerpt: sampleText,
  html: `<p>${sampleText}</p>\n`,
}

export const blogPosts: BlogPost[] = [
  videoPost,
  {
    slug: 'the-2015-peak-one-mile-high-classic',
    title: 'The 2015 Peak One Mile High Classic',
    date: '2026-12-10',
    author: 'Harriette Shakeri',
    categories: [videos, tournaments],
    media: { type: 'video', id: 'BYpfS7tfhNI', thumbnail: image(classic, 1280, 720) },
    excerpt: classicText,
    html: `<p>${classicText}</p>\n`,
  },
  photosPost,
  textPost,
]

export const postSummaries = blogPosts.map(postSummary)
