import { useEffect, useEffectEvent, useRef } from 'react'

import { loadTurnstile, siteKeyFor } from '~/lib'
import { turnstileSiteKey } from '~/site'

/**
 * Cloudflare's spam check, which usually passes without the visitor doing anything.
 * `onToken` gets a token to send with the form, then null when it expires, until the
 * widget gets another. A token works once, so give this a new `key` after using one.
 * `onError` runs when the check can't load or run; a token can still follow, since the
 * widget retries.
 */
export function Turnstile({
  onToken,
  onError,
}: {
  onToken: (token: string | null) => void
  onError: () => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const handleToken = useEffectEvent(onToken)
  const handleError = useEffectEvent(onError)

  useEffect(() => {
    const element = container.current
    if (!element) return
    let widget: string | null | undefined
    let unmounted = false

    async function show(element: HTMLElement) {
      const sitekey = siteKeyFor(location.hostname, turnstileSiteKey)
      try {
        if (!sitekey) throw new Error('turnstileSiteKey is not set in app/site.ts.')
        const turnstile = await loadTurnstile()
        // Unmounted while the script loaded.
        if (unmounted) return
        widget = turnstile.render(element, {
          sitekey,
          action: 'contact',
          size: 'flexible',
          theme: 'light',
          // The form sends the token from onToken, so it needs no hidden input.
          'response-field': false,
          callback: (token) => {
            handleToken(token)
          },
          'expired-callback': () => {
            handleToken(null)
          },
          'error-callback': (code) => {
            console.error(`Turnstile: error ${code}`)
            handleToken(null)
            handleError()
            return true
          },
        })
      } catch (error) {
        console.error(error)
        if (!unmounted) handleError()
      }
    }

    // Contact Us is at the end of a long page, so most visits never load the script.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        void show(element)
      },
      { rootMargin: '400px' },
    )
    observer.observe(element)
    return () => {
      unmounted = true
      observer.disconnect()
      if (widget) window.turnstile?.remove(widget)
    }
  }, [])

  // The widget's height, held from the start so the form doesn't jump when it loads.
  return <div ref={container} className="min-h-[65px]" />
}
