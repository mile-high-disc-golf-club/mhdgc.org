import { contentAssetsOrigin } from '~/../shared/content-assets'
import { readPage, readSections } from '~/.server'
import { MembershipPage } from '~/pages/membership'
import { pageMeta } from '~/seo'

import type { Route } from './+types/membership'

// The page's photos come from the image host, so connect to it before the HTML
// reaches them.
export const links: Route.LinksFunction = () => [{ rel: 'preconnect', href: contentAssetsOrigin }]

export function loader() {
  const { title, description, ogImage } = readPage('membership')
  return { title, description, ogImage, sections: readSections('membership') }
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return pageMeta('/membership', loaderData)
}

export default function MembershipRoute({ loaderData }: Route.ComponentProps) {
  return <MembershipPage {...loaderData} />
}
