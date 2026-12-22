// Cloudflare Turnstile, the contact form's spam check.
// https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/

const scriptSrc = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

// Cloudflare's public test key, which always passes. It goes with the test secret key
// in .dev.vars.example. A production secret key rejects its tokens.
const testSiteKey = '1x00000000000000000000AA'

/** The parts of Turnstile's API the site uses. */
export type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      action: string
      size: 'flexible'
      theme: 'light'
      'response-field': boolean
      callback: (token: string) => void
      'expired-callback': () => void
      /** Returning true stops Turnstile from logging the error itself. */
      'error-callback': (code: string) => boolean
    },
  ) => string | null | undefined
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

/**
 * Every host serves the same HTML, so the browser picks the key. The site's own works
 * only on the hostnames set on its widget: the site and its PR previews.
 */
export function siteKeyFor(hostname: string, siteKey: string): string {
  return ['localhost', '127.0.0.1'].includes(hostname) ? testSiteKey : siteKey
}

let loading: Promise<TurnstileApi> | undefined

/** Adds Turnstile's script to the page once. After a failure, the next call tries again. */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      loading = undefined
      script.remove()
      reject(new Error("Turnstile's script didn't load."))
    }
    script.src = scriptSrc
    script.onerror = fail
    script.onload = () => {
      if (window.turnstile) resolve(window.turnstile)
      else fail()
    }
    document.head.append(script)
  })
  return loading
}
