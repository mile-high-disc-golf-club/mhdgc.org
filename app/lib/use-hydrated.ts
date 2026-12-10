import { useSyncExternalStore } from 'react'

function subscribe() {
  return () => {}
}

/**
 * False while the prerendered HTML is rendered and hydrated, true after, and true at
 * once on a client-side navigation. For state the HTML can't know, such as the query
 * string of a prerendered page: render what the HTML has until it's true, so hydration
 * matches.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
