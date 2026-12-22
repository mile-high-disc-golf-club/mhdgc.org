// Site-wide values shared by routes. Page copy and the board list live in content/ (see CONTENT.md).

export const siteName = 'Mile High Disc Golf Club'

// Canonical URLs, social cards and the sitemap use this host, whichever host serves the page.
export const siteUrl = 'https://www.mhdgc.org'

// The Cloudflare Web Analytics site token for www.mhdgc.org. It's public, since
// it's in every page. Setting it to '' turns analytics off. See Analytics in the README.
export const webAnalyticsToken = '6c61cde4505440d8824483d33777dad6'

// The site key of the contact form's Cloudflare Turnstile widget. It's public, and its
// secret key is a Worker secret. Without one, the form only works on localhost. See
// the README.
export const turnstileSiteKey = '0x4AAAAAAG8f0aHc8bNxEiyy'

export function pageTitle(page?: string) {
  return page ? `${page} · ${siteName}` : siteName
}

export const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/events', label: 'Events' },
  { to: '/blog', label: 'Blog' },
  { to: '/membership', label: 'Membership' },
  { to: '/about', label: 'About' },
  { to: '/donate', label: 'Donate' },
] as const

// Linked straight to the sites, not through the Google Site's redirect wrapper.
export const socialLinks = [
  { href: 'https://www.facebook.com/groups/mhdgc/', label: 'Facebook', icon: 'facebook' },
  { href: 'https://www.instagram.com/mhdgc_co/', label: 'Instagram', icon: 'instagram' },
] as const
