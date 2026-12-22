import { wordmarkUrl } from '~/brand'
import { EventCard, HomeBanner, PostCard, ResponsiveImage, TextLink } from '~/components'
import type { ContentFeature, ContentPage, ContentPhoto, PostSummary } from '~/content'
import { FeatureList, type IconName, LoadingRegion, Prose, Text } from '~/design-system'
import { type Banner, type Calendar, type EventsState, nextEvents } from '~/lib'

export interface HomePageProps {
  /** The banner's slides that haven't ended, in order. With none, there's no banner. */
  banners: Banner[]
  welcome: ContentPage
  activities: { title: string; features: (ContentFeature & { icon: IconName })[] }
  involved: ContentPage
  photo: ContentPhoto
  /** The newest few blog posts. */
  posts: PostSummary[]
  calendars: Calendar[]
  events: EventsState
}

// The calendars whose next event the page shows: a tag round and a tournament.
const nextCalendars = ['tags', 'tournaments']

export function HomePage({
  banners,
  welcome,
  activities,
  involved,
  photo,
  posts,
  calendars,
  events,
}: HomePageProps) {
  return (
    <div className="flex flex-col gap-12">
      {banners.length > 0 && (
        // The full width of the window, flush under the header: the negative margins
        // undo SiteLayout's `main` padding and width. SiteLayout clips the few pixels
        // a scrollbar adds to 100vw.
        <div className="mx-[calc(50%-50vw)] -mt-8 -mb-4">
          <HomeBanner banners={banners} />
        </div>
      )}
      <section aria-labelledby="welcome" className="grid items-center gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-6">
          {/* The wordmark is the page's heading, so it reads as the club's name. The
              content page's title, a welcome, would only repeat it. */}
          <Text.H1 id="welcome">
            <img
              src={wordmarkUrl}
              alt="Mile High Disc Golf Club"
              width={513}
              height={162}
              className="h-auto w-full max-w-md"
            />
          </Text.H1>
          <Prose html={welcome.html} />
        </div>
        <ResponsiveImage
          image={photo.image}
          alt={photo.alt}
          sizes="(min-width: 768px) 480px, 100vw"
          loading="eager"
          fetchPriority="high"
          className="rounded-lg"
        />
      </section>
      <section aria-labelledby="activities" className="flex flex-col gap-4">
        <Text.H2 id="activities">{activities.title}</Text.H2>
        <FeatureList
          variant="cards"
          features={activities.features.map(({ link, ...feature }) => ({
            ...feature,
            action: link && (
              <TextLink to={link.href} standalone>
                {link.text}
              </TextLink>
            ),
          }))}
        />
      </section>
      <section aria-labelledby="involved" className="flex flex-col gap-4">
        <Text.H2 id="involved">{involved.title}</Text.H2>
        <Prose html={involved.html} />
        <NextUp calendars={calendars} events={events} />
      </section>
      {posts.length > 0 && (
        <section aria-labelledby="from-the-blog" className="flex flex-col gap-4">
          <Text.H2 id="from-the-blog">From the Blog</Text.H2>
          <ul aria-labelledby="from-the-blog" className="grid gap-6 md:grid-cols-2">
            {posts.map((post) => (
              <li key={post.slug}>
                <PostCard post={post} heading="h3" />
              </li>
            ))}
          </ul>
          <TextLink to="/blog" standalone>
            All posts
          </TextLink>
        </section>
      )}
    </div>
  )
}

// The next event on each of `nextCalendars`, each linking to it on the Events page.
// They load in the browser, so the prerendered page shows two empty cards until then.
function NextUp({ calendars, events }: { calendars: Calendar[]; events: EventsState }) {
  // An event whose calendar isn't in calendars.json is left out, so the empty state
  // shows rather than an empty list.
  const next =
    events.status === 'ready'
      ? nextEvents(events.response.events, { now: events.now, calendars: nextCalendars }).flatMap(
          ({ day, event }) => {
            const calendar = calendars.find(({ slug }) => slug === event.calendar)
            return calendar ? [{ day, event, calendar }] : []
          },
        )
      : []
  return (
    <div className="flex flex-col gap-4">
      <Text.H3 id="next-up">Next up</Text.H3>
      <LoadingRegion busy={events.status === 'loading'} label="Loading events…">
        {/* As tall as an EventCard whose title fits on one line, so the page doesn't
            shift when the cards load. Change it with EventCard's padding or type. */}
        {events.status === 'loading' && (
          <div aria-hidden className="grid gap-4 md:grid-cols-2">
            <div className="h-28.5 rounded-lg border border-line bg-surface" />
            <div className="h-28.5 rounded-lg border border-line bg-surface" />
          </div>
        )}
        {events.status === 'error' && (
          <Text.Body color="muted">Events couldn&apos;t load. Try again later.</Text.Body>
        )}
        {events.status === 'ready' &&
          (next.length > 0 ? (
            <ul aria-labelledby="next-up" className="grid gap-4 md:grid-cols-2">
              {next.map(({ day, event, calendar }) => (
                <li key={`${event.calendar}-${event.id}`} className="flex flex-col">
                  <EventCard
                    event={event}
                    calendar={calendar}
                    day={day}
                    now={events.now}
                    heading="h4"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Text.Body color="muted">No upcoming events, check back soon.</Text.Body>
          ))}
      </LoadingRegion>
    </div>
  )
}
