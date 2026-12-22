import { afterEach, expect, test } from 'vitest'

import { fakeTurnstile } from '~/turnstile.fixtures'

import { loadTurnstile, siteKeyFor } from './turnstile'

afterEach(() => {
  delete window.turnstile
  document.head.replaceChildren()
})

const script = () => document.querySelector('script')

test("uses Cloudflare's test key on localhost and the site's key elsewhere", () => {
  expect(siteKeyFor('localhost', 'real')).toBe('1x00000000000000000000AA')
  expect(siteKeyFor('www.mhdgc.org', 'real')).toBe('real')
  expect(siteKeyFor('pr-1-mhdgc-org.example.workers.dev', 'real')).toBe('real')
})

test('tries again after the script fails, then adds it only once', async () => {
  const failed = loadTurnstile()
  script()?.dispatchEvent(new Event('error'))
  await expect(failed).rejects.toThrow()
  expect(script()).toBeNull()

  const loads = [loadTurnstile(), loadTurnstile()]
  expect(document.querySelectorAll('script')).toHaveLength(1)
  window.turnstile = fakeTurnstile()
  script()?.dispatchEvent(new Event('load'))
  expect(await Promise.all(loads)).toEqual([window.turnstile, window.turnstile])
})
