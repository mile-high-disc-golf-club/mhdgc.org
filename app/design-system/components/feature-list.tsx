import { Icon } from './icon'
import type { IconName } from './icons'
import { Text } from './text'

export interface Feature {
  icon: IconName
  title: string
  description: string
}

/**
 * A few things in a grid, each with an icon in a tinted tile, a title and a line or two
 * about it, such as what the club does. Lighter than a grid of Cards: no box around each
 * one. `heading` is each title's level under the section's own heading.
 */
export function FeatureList({
  features,
  heading = 'h3',
}: {
  features: Feature[]
  heading?: 'h2' | 'h3' | 'h4'
}) {
  return (
    <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {features.map(({ icon, title, description }) => (
        <li key={title} className="flex gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-ink">
            <Icon name={icon} size="lg" />
          </span>
          <div className="flex flex-col gap-1">
            <Text as={heading} size="lg" weight="semibold" color="ink">
              {title}
            </Text>
            <Text.Body color="muted">{description}</Text.Body>
          </div>
        </li>
      ))}
    </ul>
  )
}
