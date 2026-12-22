import { useId } from 'react'

import type { ContentSection } from '~/content'
import { Card, Prose, Text } from '~/design-system'

import { ButtonLink } from '../button-link'
import { ResponsiveImage } from '../responsive-image'

/**
 * A page's `sections`, in order, as siblings, so the page's own gap spaces them.
 * Each heading is an `h2` under the page's `h1` and names its section, and a section's
 * `id` is its anchor, so `/membership#how-to-join` scrolls to it. Sections sit near the top of
 * a page, so the first photo loads first.
 */
export function PageSections({ sections }: { sections: ContentSection[] }) {
  const firstPhoto = sections.findIndex((section) => section.type === 'photo-text')
  return sections.map((section, index) => (
    // Sections can lack an id, and the list only changes with a new build.
    <PageSection key={index} section={section} priority={index === firstPhoto} />
  ))
}

function PageSection({ section, priority }: { section: ContentSection; priority: boolean }) {
  const headingId = useId()
  const heading = section.heading && <Text.H2 id={headingId}>{section.heading}</Text.H2>
  // The anchor is on the section, so it works with or without a heading.
  const props = { id: section.id, 'aria-labelledby': section.heading ? headingId : undefined }
  switch (section.type) {
    case 'text': {
      const content = (
        <>
          {heading}
          <Prose html={section.html} />
          {section.button && (
            <div>
              <ButtonLink to={section.button.href}>{section.button.text}</ButtonLink>
            </div>
          )}
        </>
      )
      return section.style === 'card' ? (
        <section {...props}>
          <Card>{content}</Card>
        </section>
      ) : (
        <section {...props} className="flex flex-col gap-4">
          {content}
        </section>
      )
    }
    case 'photo-text':
      return (
        <section {...props} className="grid items-start gap-6 md:grid-cols-2">
          {/* First in the page's order, so on phones the photo is above the text. */}
          <div className={section.photoPosition === 'right' ? 'md:order-last' : undefined}>
            <ResponsiveImage
              image={section.photo.image}
              alt={section.photo.alt}
              sizes="(min-width: 768px) 480px, 100vw"
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
              className="rounded-lg"
            />
          </div>
          {heading ? (
            <div className="flex flex-col gap-4">
              {heading}
              <Prose html={section.html} />
            </div>
          ) : (
            <Prose html={section.html} />
          )}
        </section>
      )
    case 'steps':
      return (
        <section {...props} className="flex flex-col gap-4">
          {heading}
          {section.introHtml && <Prose html={section.introHtml} />}
          <Prose>
            <ol>
              {section.steps.map((step, index) => (
                // Steps can share a title, and the list only changes with a new build.
                <li key={index}>
                  {/* Prose makes it semibold; block puts the description on the next line. */}
                  <strong className="block">{step.title}</strong> {step.description}
                </li>
              ))}
            </ol>
          </Prose>
          {section.noteHtml && <Prose html={section.noteHtml} />}
        </section>
      )
  }
}
