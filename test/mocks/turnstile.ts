import type { TurnstileApi } from '~/lib'

/** Stands in for Turnstile in stories and tests, which shouldn't load its script. */
export function mockTurnstile(result: 'passes' | 'stays pending' | 'errors' = 'passes') {
  return {
    render: (_container, options) => {
      if (result === 'passes') options.callback('test-token')
      if (result === 'errors') options['error-callback']('110200')
      return 'widget'
    },
    remove: () => undefined,
  } satisfies TurnstileApi
}
