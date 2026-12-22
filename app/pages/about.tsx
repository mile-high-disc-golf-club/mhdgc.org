import type { ComponentProps } from 'react'

import { ContactForm, PageSections, ResponsiveImage } from '~/components'
import type { BoardMember, ContentImage, ContentSection } from '~/content'
import { Text } from '~/design-system'

export interface AboutPageProps {
  title: string
  /** Before the board, which the page always shows, then Contact Us. */
  sections: ContentSection[]
  board: (Omit<BoardMember, 'photo'> & { photo?: ContentImage })[]
  /** Sends the contact form. */
  sendMessage: ComponentProps<typeof ContactForm>['sendMessage']
}

export function AboutPage({ title, sections, board, sendMessage }: AboutPageProps) {
  return (
    <div className="flex flex-col gap-10">
      <Text.H1>{title}</Text.H1>
      <PageSections sections={sections} />
      <section aria-labelledby="meet-the-board" className="flex flex-col gap-6">
        <Text.H2 id="meet-the-board">Meet the Board</Text.H2>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {board.map((member, index) => (
            <li
              key={member.name}
              className="overflow-hidden rounded-lg border border-line bg-surface"
            >
              {member.photo ? (
                <ResponsiveImage
                  image={member.photo}
                  alt={member.name}
                  sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
                  // The first row, up to three across, is on screen as the page opens.
                  loading={index < 3 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : undefined}
                  className="aspect-square w-full object-cover"
                />
              ) : (
                <div
                  className="flex aspect-square items-center justify-center bg-primary-soft"
                  aria-hidden="true"
                >
                  <Text.H1 as="span" color="primary">
                    {member.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')}
                  </Text.H1>
                </div>
              )}
              <div className="flex flex-col gap-2 p-5">
                <Text.H3>{member.name}</Text.H3>
                {member.roles.map((role) => (
                  <Text.Body key={role} color="muted">
                    {role}
                  </Text.Body>
                ))}
                {member.tenure.map((line) => (
                  <Text.Small key={line} color="muted">
                    {line}
                  </Text.Small>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="contact-us" className="flex flex-col gap-4">
        <Text.H2 id="contact-us">Contact Us</Text.H2>
        <ContactForm sendMessage={sendMessage} />
      </section>
    </div>
  )
}
