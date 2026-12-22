import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import sharp from 'sharp'

import type { ContentImage } from '../app/content'
import { contentAssetsOrigin } from '../shared/content-assets.ts'

/**
 * `remote`: image URLs point at the R2 bucket, which `bun run images:upload`
 * fills (scripts/upload-content-images.ts). `local`: each original is served as
 * is from /content-assets/, with no AVIF or WebP versions, for `bun run dev` and
 * builds without R2. Neither mode encodes anything, so both take milliseconds.
 */
export type ImageMode = 'remote' | 'local'

export type ImageFormat = 'avif' | 'webp' | 'jpeg' | 'png'
export interface ImageVariant {
  /** The R2 object key, such as `v1/0123456789abcdef/640.avif`. */
  key: string
  format: ImageFormat
  width: number
}
export interface ImagePlan {
  /** The first 16 hex digits of the original's SHA-256. */
  hash: string
  /** The folder in the bucket that holds every variant, such as `v1/0123456789abcdef/`. */
  prefix: string
  width: number
  height: number
  /** Full size, as JPEG, or PNG for images with transparency. */
  fallback: ImageVariant
  sources: { format: 'avif' | 'webp'; variants: ImageVariant[] }[]
}

// Part of every key. Bump it when the encoding below changes (formats, widths,
// quality), so the new files get new URLs instead of replacing cached ones.
// Nothing else changes a key: after a Sharp or libavif upgrade, existing files
// stay as they were encoded and only new photos use the new encoder. Bump it
// too if the upgrade's output should replace them.
const encodingVersion = 'v1'
const sourceWidths = [320, 640, 960, 1440]
const extensions: Record<ImageFormat, string> = {
  avif: 'avif',
  webp: 'webp',
  jpeg: 'jpg',
  png: 'png',
}

/**
 * Which files an original becomes, from its header alone. Only an image with an
 * alpha channel is decoded, to check whether it really has transparency.
 */
export async function planImage(original: Buffer): Promise<ImagePlan> {
  const hash = createHash('sha256').update(original).digest('hex').slice(0, 16)
  const meta = await sharp(original).metadata()
  // The size after EXIF rotation, which is how the image is encoded and shown.
  const { width, height } = meta.autoOrient
  const opaque = !meta.hasAlpha || (await sharp(original).stats()).isOpaque
  const prefix = `${encodingVersion}/${hash}/`
  function variant(format: ImageFormat, variantWidth: number): ImageVariant {
    return {
      key: `${prefix}${variantWidth}.${extensions[format]}`,
      format,
      width: variantWidth,
    }
  }
  // Never enlarged: only widths up to the original's, plus the original's own.
  const widths = [...new Set([...sourceWidths, width].filter((w) => w <= width))].sort(
    (a, b) => a - b,
  )
  return {
    hash,
    prefix,
    width,
    height,
    fallback: variant(opaque ? 'jpeg' : 'png', width),
    sources: (['avif', 'webp'] as const).map((format) => ({
      format,
      variants: widths.map((w) => variant(format, w)),
    })),
  }
}

/** Encodes one variant. Only the upload script calls this, never the build. */
export function encodeVariant(original: Buffer, plan: ImagePlan, variant: ImageVariant) {
  const image = sharp(original).rotate()
  // The fallback is full size, so it isn't resampled.
  if (variant.width !== plan.width) image.resize({ width: variant.width })
  return image.toFormat(variant.format).toBuffer()
}

/** The paths of the originals inside `content/images`, such as `board/jane-doe.jpg`. */
export async function listContentImages(root: string) {
  const imagesRoot = join(root, 'images')
  const files = (await readdir(imagesRoot, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => relative(imagesRoot, join(entry.parentPath, entry.name)).replaceAll(sep, '/'))
    // Skips hidden files and folders, such as .gitkeep.
    .filter((path) => !path.split('/').some((segment) => segment.startsWith('.')))
    .sort()
  for (const file of files)
    if (!/\.(jpe?g|png|webp|avif)$/i.test(file))
      throw new Error(`content/images/${file}: use JPEG, PNG, WebP or AVIF`)
  return files
}

function remoteImage(plan: ImagePlan): ContentImage {
  const url = (variant: ImageVariant) => `${contentAssetsOrigin}/${variant.key}`
  return {
    src: url(plan.fallback),
    width: plan.width,
    height: plan.height,
    sources: plan.sources.map(({ format, variants }) => ({
      type: `image/${format}`,
      srcSet: variants.map((variant) => `${url(variant)} ${variant.width}w`).join(', '),
    })),
  }
}

/** Every photo in `content/images`, by its path there, and the files the site itself serves. */
export async function compileImages(root: string, mode: ImageMode) {
  const images: Record<string, ContentImage> = {}
  // Only `local` mode serves files from the site itself: path to bytes.
  const assets = new Map<string, Buffer>()
  for (const file of await listContentImages(root)) {
    const original = await readFile(join(root, 'images', file))
    const plan = await planImage(original)
    if (mode === 'remote') {
      images[file] = remoteImage(plan)
    } else {
      const extension = file
        .slice(file.lastIndexOf('.') + 1)
        .toLowerCase()
        .replace('jpeg', 'jpg')
      const path = `/content-assets/${plan.hash}.${extension}`
      assets.set(path, original)
      images[file] = { src: path, width: plan.width, height: plan.height, sources: [] }
    }
  }
  return { images, assets }
}
