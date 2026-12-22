import type { ReactNode } from 'react'

import type { IconName } from '../icon'
import { Icon } from '../icon'
import { Text } from '../text'

export interface Feature {
  icon: IconName
  title: string
  description: string
  // A call to action after the description, such as a standalone TextLink.
  action?: ReactNode
}

// Classes for each variant, written out in full so Tailwind finds them.
const variants = {
  // No box around each feature, so a long list stays light: three across from `lg`.
  plain: {
    list: 'gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3',
    item: '',
    tile: 'bg-primary-soft text-primary-ink',
    title: 'ink',
    description: 'text-ink-muted',
  },
  // Each a navy card, two across from `md`, to set a section apart. The icons are the
  // gold accent, so they stand out from the white titles. Links and the focus outline
  // turn light, so they show on the navy.
  cards: {
    list: 'gap-4 md:grid-cols-2',
    item: 'rounded-lg bg-primary p-4 text-on-primary [--c-focus:var(--c-on-primary)] [--c-link:var(--c-on-primary)] sm:p-6',
    tile: 'bg-primary-hover text-accent',
    title: 'current',
    description: 'text-on-primary-muted',
  },
} as const

/**
 * A few things in a grid, each with an icon in a tinted tile, a title and a line or two
 * about it, such as what the club does. `plain` has no box around each one; `cards`
 * makes each a navy card with light text and gold icons. `heading` is each title's level
 * under the section's own heading. Each can end with an `action`, such as a link to read
 * more.
 */
export function FeatureList({
  features,
  heading = 'h3',
  variant = 'plain',
}: {
  features: Feature[]
  heading?: 'h2' | 'h3' | 'h4'
  variant?: keyof typeof variants
}) {
  const styles = variants[variant]
  return (
    <ul className={`grid ${styles.list}`}>
      {features.map(({ icon, title, description, action }) => (
        <li key={title} className={`flex gap-4 ${styles.item}`}>
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${styles.tile}`}
          >
            <Icon name={icon} size="lg" />
          </span>
          <div className="flex flex-col gap-1">
            <Text as={heading} size="lg" weight="semibold" color={styles.title}>
              {title}
            </Text>
            <span className={styles.description}>
              <Text.Body>{description}</Text.Body>
            </span>
            {action}
          </div>
        </li>
      ))}
    </ul>
  )
}
