// The illustrations a Home page banner can show, by the name content/banners.json
// uses. Each has a wide version for desktop and a narrow one for phones, in
// ./index.ts. This file has no imports, so content.config.ts can check names
// against it in Node. The CMS offers the same names (public/admin/config.yml).
export const bannerArtNames = ['first-tags', 'ice-bowl', 'club'] as const

export type BannerArtName = (typeof bannerArtNames)[number]
