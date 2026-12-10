import type { ReactNode } from 'react'

import { Icon } from './icon'
import type { IconName } from './icons'
import { Text } from './text'

export interface Feature {
  icon: IconName
  title: string
  description: string
  // A call to action after the description, such as a standalone TextLink.
  action?: ReactNode
}

// The tile behind each icon and the description's color, on the page or in a Band.
const tones = {
  page: { tile: 'bg-primary-soft text-primary-ink', description: 'text-ink-muted' },
  // In a Band, the icons are the gold accent, so they stand out from the white titles.
  band: { tile: 'bg-primary-hover text-accent', description: 'text-on-primary-muted' },
}

/**
 * A few things in a grid, each with an icon in a tinted tile, a title and a line or two
 * about it, such as what the club does. Lighter than a grid of Cards: no box around each
 * one. `heading` is each title's level under the section's own heading. `on` says what
 * it sits on: the page, or a Band, where its text turns light and its icons gold. Each
 * can end with an `action`, such as a link to read more; links in a Band are light too.
 */
export function FeatureList({
  features,
  heading = 'h3',
  on = 'page',
}: {
  features: Feature[]
  heading?: 'h2' | 'h3' | 'h4'
  on?: keyof typeof tones
}) {
  const tone = tones[on]
  return (
    <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {features.map(({ icon, title, description, action }) => (
        <li key={title} className="flex gap-4">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${tone.tile}`}
          >
            <Icon name={icon} size="lg" />
          </span>
          <div className="flex flex-col gap-1">
            <Text
              as={heading}
              size="lg"
              weight="semibold"
              color={on === 'page' ? 'ink' : 'current'}
            >
              {title}
            </Text>
            <span className={tone.description}>
              <Text.Body>{description}</Text.Body>
            </span>
            {action}
          </div>
        </li>
      ))}
    </ul>
  )
}
