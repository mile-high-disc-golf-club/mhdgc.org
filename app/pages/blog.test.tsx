import { composeStories } from '@storybook/react-vite'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

import * as stories from './blog.stories'

const { AllPosts, Filtered, TwoCategories, Empty } = composeStories(stories)

function postTitles() {
  return within(screen.getByRole('list', { name: 'Posts' }))
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent)
}

function chip(name: string) {
  return within(screen.getByRole('group', { name: 'Filter by category' })).getByRole('button', {
    name,
  })
}

test('lists every post newest first, with a chip per category and none picked', () => {
  render(<AllPosts />)
  expect(screen.getByRole('heading', { level: 1, name: 'Blog' })).toBeInTheDocument()
  expect(postTitles()).toEqual([
    'The 2015 High Plains Challenge',
    'The 2015 Peak One Mile High Classic',
    'Sample post with photos',
    'A sample post with no photos or video, and a title long enough to wrap',
  ])
  for (const name of ['Videos', 'Tournaments', 'Samples'])
    expect(chip(name)).toHaveAttribute('aria-pressed', 'false')
})

test('reads the picked categories from ?category= and shows posts in any of them', () => {
  render(<Filtered />)
  expect(chip('Videos')).toHaveAttribute('aria-pressed', 'true')
  expect(postTitles()).toEqual([
    'The 2015 High Plains Challenge',
    'The 2015 Peak One Mile High Classic',
  ])
})

test('shows posts in any of several picked categories', () => {
  render(<TwoCategories />)
  expect(chip('Videos')).toHaveAttribute('aria-pressed', 'true')
  expect(chip('Samples')).toHaveAttribute('aria-pressed', 'true')
  expect(postTitles()).toHaveLength(4)
})

test('hydrates a link to a filtered view without a mismatch, then filters', async () => {
  // The prerendered HTML has every post and no chip pressed, whatever the query.
  const html = renderToString(<Filtered />)
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.append(container)
  expect(container.querySelectorAll('[aria-pressed="true"]')).toHaveLength(0)
  expect(container.querySelectorAll('ul[aria-label="Posts"] > li')).toHaveLength(4)

  try {
    const onRecoverableError = vi.fn()
    const root = await act(() => hydrateRoot(container, <Filtered />, { onRecoverableError }))
    try {
      expect(onRecoverableError).not.toHaveBeenCalled()
      expect(chip('Videos')).toHaveAttribute('aria-pressed', 'true')
      expect(postTitles()).toHaveLength(2)
    } finally {
      act(() => {
        root.unmount()
      })
    }
  } finally {
    container.remove()
  }
})

test('filters when a chip is pressed, and shows everything again when it is unpressed', () => {
  render(<AllPosts />)
  fireEvent.click(chip('Samples'))
  expect(chip('Samples')).toHaveAttribute('aria-pressed', 'true')
  expect(postTitles()).toEqual([
    'Sample post with photos',
    'A sample post with no photos or video, and a title long enough to wrap',
  ])
  fireEvent.click(chip('Videos'))
  expect(postTitles()).toHaveLength(4)
  fireEvent.click(chip('Samples'))
  fireEvent.click(chip('Videos'))
  expect(postTitles()).toHaveLength(4)
})

test('says when there are no posts yet, without chips', () => {
  render(<Empty />)
  expect(screen.getByText('No posts yet, check back soon.')).toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'Filter by category' })).toBeNull()
})
