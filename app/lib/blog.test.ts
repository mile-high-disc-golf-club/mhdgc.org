import { describe, expect, it } from 'vitest'

import { blogPosts, photosPost, textPost, videoPost } from '~test/fixtures/blog'

import {
  categoryLink,
  filterPosts,
  parseCategories,
  postDate,
  postImage,
  postSummary,
  toggleCategory,
} from './blog'

const available = ['videos', 'tournaments', 'news']
const category = (slug: string) => ({ name: slug, slug })

describe('the category filter', () => {
  it('picks none without ?category=, so every post shows', () => {
    expect(parseCategories(new URLSearchParams(), available)).toEqual([])
    expect(parseCategories(new URLSearchParams('category='), available)).toEqual([])
  })

  it('reads the picked categories in display order, ignoring unknown ones', () => {
    const params = new URLSearchParams('category=news,nope,videos')
    expect(parseCategories(params, available)).toEqual(['videos', 'news'])
  })

  it('toggles a category, keeping other parameters and dropping an empty filter', () => {
    const on = toggleCategory(new URLSearchParams('x=1&category=news'), available, 'videos')
    expect(on.toString()).toBe('x=1&category=videos%2Cnews')
    const off = toggleCategory(on, available, 'news')
    expect(off.get('category')).toBe('videos')
    expect(toggleCategory(off, available, 'videos').has('category')).toBe(false)
  })

  it('shows posts in any picked category', () => {
    const posts = [
      { id: 1, categories: [category('videos')] },
      { id: 2, categories: [category('news'), category('tournaments')] },
      { id: 3, categories: [category('news')] },
    ]
    expect(filterPosts(posts, []).map(({ id }) => id)).toEqual([1, 2, 3])
    expect(filterPosts(posts, ['videos', 'tournaments']).map(({ id }) => id)).toEqual([1, 2])
  })

  it('links to one category', () => {
    expect(categoryLink('videos')).toBe('/blog?category=videos')
  })
})

describe('postDate', () => {
  it('shows the calendar date in any time zone', () => {
    expect(postDate('2026-12-10')).toBe('December 10, 2026')
    expect(postDate('2027-01-01')).toBe('January 1, 2027')
  })
})

describe('postImage and postSummary', () => {
  it("lead with the video's thumbnail or the first photo", () => {
    expect(videoPost.media?.type).toBe('video')
    expect(postImage(videoPost.media)).toBe(
      videoPost.media?.type === 'video' ? videoPost.media.thumbnail : undefined,
    )
    expect(postSummary(videoPost).thumbnail?.video).toBe(true)
    expect(postImage(photosPost.media)).toBe(
      photosPost.media?.type === 'photos' ? photosPost.media.photos[0].image : undefined,
    )
    expect(postSummary(photosPost).thumbnail?.video).toBe(false)
    expect(postImage(textPost.media)).toBeUndefined()
    expect(postSummary(textPost)).not.toHaveProperty('thumbnail')
  })

  it('leave the body and media out of a summary', () => {
    for (const post of blogPosts) {
      expect(postSummary(post)).not.toHaveProperty('html')
      expect(postSummary(post)).not.toHaveProperty('media')
    }
  })
})
