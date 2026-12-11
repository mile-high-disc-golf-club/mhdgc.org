import { composeStories } from '@storybook/react-vite'
import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'

import { sectionPages } from '~/../content.config'

import * as stories from './about.stories'

const { Default, WithoutPhotos } = composeStories(stories)

// The stories render content/board.json, which the board edits in the CMS, so
// these check how the page shows any board rather than who is on it.
const board = Default.args.board ?? []
const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')

test('renders every board member in order, with their roles, tenure and photo', () => {
  render(<Default />)
  const cards = within(screen.getByRole('region', { name: 'Meet the Board' })).getAllByRole(
    'listitem',
  )
  expect(board.length).toBeGreaterThan(0)
  expect(cards).toHaveLength(board.length)
  board.forEach((member, index) => {
    const card = within(cards[index])
    expect(card.getByRole('heading', { name: member.name })).toBeInTheDocument()
    for (const line of [...member.roles, ...member.tenure])
      expect(card.getByText(line)).toBeInTheDocument()
    if (member.photo) {
      expect(card.getByRole('img', { name: member.name })).toBeInTheDocument()
    } else {
      expect(card.getByText(initials(member.name))).toBeInTheDocument()
      expect(card.queryByRole('img')).not.toBeInTheDocument()
    }
  })
})

test("shows a member's initials in place of a missing photo", () => {
  render(<WithoutPhotos />)
  const cards = within(screen.getByRole('region', { name: 'Meet the Board' })).getAllByRole(
    'listitem',
  )
  board.forEach((member, index) => {
    expect(within(cards[index]).getByText(initials(member.name))).toBeInTheDocument()
    expect(within(cards[index]).queryByRole('img')).not.toBeInTheDocument()
  })
})

test('provides a lazy contact embed and an accessible fallback link', () => {
  render(<Default />)
  expect(screen.getByRole('heading', { name: 'Contact Us' })).toHaveAttribute('id', 'contact-us')
  const form = screen.getByTitle('Contact Us: Name, Email and Comment')
  expect(form).toHaveAttribute('loading', 'lazy')
  const fallback = screen.getByRole('link', { name: 'Open the contact form opens in a new tab' })
  expect(fallback).toHaveAttribute('target', '_blank')
  expect(form.getAttribute('src')).toBe(`${fallback.getAttribute('href')}?embedded=true`)
  // The embedded form comes first, with the new-tab link below it as the fallback.
  expect(form.compareDocumentPosition(fallback) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

test('places the introduction before the board with a single h1 and nested member headings', () => {
  render(<Default />)
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  const title = screen.getByRole('heading', { level: 1, name: 'About MHDGC' })
  const introduction = screen.getByText(/primary goal is to raise money for Food Bank/)
  const boardSection = screen.getByRole('region', { name: 'Meet the Board' })
  expect(
    title.compareDocumentPosition(introduction) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  expect(
    introduction.compareDocumentPosition(boardSection) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  expect(
    within(boardSection).getByRole('heading', { level: 2, name: 'Meet the Board' }),
  ).toBeInTheDocument()
  for (const member of board)
    expect(
      within(boardSection).getByRole('heading', { level: 3, name: member.name }),
    ).toBeInTheDocument()
})

test('keeps the board and contact sections when no introduction is provided', () => {
  const { container } = render(<Default sections={[]} />)
  const boardSection = screen.getByRole('region', { name: 'Meet the Board' })
  expect(container.querySelector('h1')?.nextElementSibling).toBe(boardSection)
  expect(screen.getByRole('region', { name: 'Contact Us' })).toBeInTheDocument()
})

test('has every fixed anchor that content.config.ts keeps sections from taking', () => {
  const { container } = render(<Default />)
  for (const id of sectionPages.about.fixedAnchors)
    expect(container.querySelector(`[id="${id}"]`)).not.toBeNull()
})
