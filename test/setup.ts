import '@testing-library/jest-dom/vitest'

import { setProjectAnnotations } from '@storybook/react-vite'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

import preview from '~storybook/preview'

// Stories rendered with composeStories get the same decorators, such as the router.
setProjectAnnotations(preview)

afterEach(cleanup)

// jsdom has no <dialog> methods yet: just enough for a component that opens one
// and listens for it closing. Real browsers ignore this file.
const dialog: Partial<HTMLDialogElement> = HTMLDialogElement.prototype
if (!('showModal' in dialog))
  dialog.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
if (!('close' in dialog))
  dialog.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }

// jsdom has no IntersectionObserver: in this one, everything it watches is on screen.
if (typeof window.IntersectionObserver !== 'function')
  window.IntersectionObserver = class implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = ''
    readonly scrollMargin = ''
    readonly thresholds = []
    constructor(private readonly callback: IntersectionObserverCallback) {}
    observe(target: Element) {
      this.callback([{ target, isIntersecting: true } as IntersectionObserverEntry], this)
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }

// jsdom has an empty matchMedia: this one matches nothing, such as reduced motion. A
// test that needs a match stubs its own.
if (typeof window.matchMedia !== 'function')
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }),
  })
