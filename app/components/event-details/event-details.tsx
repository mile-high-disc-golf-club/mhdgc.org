import type { CalendarEvent, DescriptionParagraph } from '~/../shared/api'
import { Text } from '~/design-system'

import { TextLink } from '../text-link'

/** Description shared by list panels and the event overlay. */
export function EventDetails({ event }: { event: CalendarEvent }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {event.description.length > 0 && <Description paragraphs={event.description} />}
    </div>
  )
}

function Description({ paragraphs }: { paragraphs: DescriptionParagraph[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 wrap-anywhere">
      {paragraphs.map((segments, index) => (
        // Paragraphs have no identity of their own and never reorder.
        <Text.Body key={index} color="muted">
          {segments.map((segment, part) =>
            typeof segment === 'string' ? (
              segment
            ) : (
              <TextLink key={part} to={segment.href} newTab>
                {segment.text === segment.href
                  ? new URL(segment.href).host.replace(/^www\./, '')
                  : segment.text}
              </TextLink>
            ),
          )}
        </Text.Body>
      ))}
    </div>
  )
}
