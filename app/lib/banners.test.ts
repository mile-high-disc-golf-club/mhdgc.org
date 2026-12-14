import { expect, test } from 'vitest'

import { currentBanners } from './banners'

test('keeps banners with no end date and those ending today or later, in order', () => {
  const banners = [
    { title: 'Always' },
    { title: 'Yesterday', ends: '2026-12-31' },
    { title: 'Today', ends: '2027-01-01' },
    { title: 'Next year', ends: '2028-01-01' },
  ]
  expect(currentBanners(banners, '2027-01-01').map(({ title }) => title)).toEqual([
    'Always',
    'Today',
    'Next year',
  ])
})
