import { index, route, type RouteConfig } from '@react-router/dev/routes'

// Every path here without a parameter is prerendered, and so is each blog post
// (react-router.config.ts).
export default [
  index('routes/home.tsx'),
  route('events', 'routes/events.tsx'),
  route('blog', 'routes/blog.tsx'),
  // Each post is prerendered too; react-router.config.ts lists them.
  route('blog/:slug', 'routes/blog-post.tsx'),
  route('membership', 'routes/membership.tsx'),
  route('about', 'routes/about.tsx'),
  route('donate', 'routes/donate.tsx'),
  // Anything else: rendered by the Worker with a 404 status.
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig
