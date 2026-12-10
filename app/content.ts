/** Serializable build output; no rendering or image-processing dependencies. */
export interface ContentImage {
  src: string
  width: number
  height: number
  sources: { type: 'image/avif' | 'image/webp'; srcSet: string }[]
}

export interface ContentPage {
  title: string
  description: string
  ogImage?: ContentImage
  photo?: ContentPhoto
  features?: ContentFeature[]
  html: string
}

/** A page's main photo, such as the Home page's course photo, with its alt text. */
export interface ContentPhoto {
  image: ContentImage
  alt: string
}

/** One of a page's `features`, such as an activity in the Home page's What We Do. */
export interface ContentFeature {
  /** An icon from the design system's `icons.ts`, checked like a calendar's. */
  icon: string
  title: string
  description: string
  /** A call to action after the description: its text, and a path on the site. */
  link?: { text: string; href: string }
}

export interface BoardMember {
  name: string
  roles: string[]
  tenure: string[]
  photo?: string
}

/** A public Google Calendar, from `content/calendars.json`. */
export interface CalendarConfig {
  /** The full Google Calendar ID, ending `@group.calendar.google.com`. */
  id: string
  name: string
  /** Used in `?cal=` and as `calendar` in `/api/events`. */
  slug: string
  /**
   * An icon from the design system's `icons.ts`. The build checks it, and
   * `Calendar` in `~/lib` narrows the type for the app.
   */
  icon: string
  /** An `event-*` color token from `colors.ts`, checked and narrowed the same way. */
  color: string
}

/** A blog category, from `content/blog-categories.json`. */
export interface BlogCategory {
  name: string
  /** Used in `/blog?category=`, so changing one breaks shared links. */
  slug: string
}

/** A post's optional media: one YouTube video, or one or more photos. */
export type PostMedia =
  | { type: 'video'; /** The YouTube video ID. */ id: string; thumbnail: ContentImage }
  | { type: 'photos'; photos: ContentPhoto[] }

/** A blog post, from `content/blog/<slug>.md`. */
export interface BlogPost {
  /** The file's name and the post's path: `/blog/<slug>`. */
  slug: string
  title: string
  /** `YYYY-MM-DD`. */
  date: string
  /** A board member's name. */
  author: string
  categories: BlogCategory[]
  media?: PostMedia
  /** The first paragraph as plain text, for cards and search results. */
  excerpt: string
  html: string
}

/** A post as a card shows it: no body, and only the photo its card leads with. */
export interface PostSummary extends Omit<BlogPost, 'media' | 'html'> {
  /** The video's thumbnail or the first photo, when the post has media. */
  thumbnail?: { image: ContentImage; video: boolean }
}

export interface ContentData {
  pages: Record<string, ContentPage>
  board: BoardMember[]
  calendars: CalendarConfig[]
  blogCategories: BlogCategory[]
  /** Newest first. */
  posts: BlogPost[]
  images: Record<string, ContentImage>
}
