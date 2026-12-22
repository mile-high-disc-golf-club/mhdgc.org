import { join } from 'node:path'
import type { Plugin } from 'vite'

import { compileContent } from './compile.ts'
import type { ImageMode } from './images.ts'

/** Node-only Vite plugin: the Worker receives JSON and the client receives HTML. */
export function contentPlugin(): Plugin {
  let root: string
  let compiled: ReturnType<typeof compileContent> | undefined
  let building = false
  let images: ImageMode = 'local'
  function compile() {
    return (compiled ??= compileContent(root, { images }))
  }
  return {
    name: 'repo-content',
    configResolved(config) {
      root = join(config.root, 'content')
      building = config.command === 'build'
      // A build links to the encoded images in R2. CONTENT_IMAGES=local builds
      // with the originals instead, for when R2 isn't set up. Everything else,
      // such as `bun run dev`, serves the originals.
      if (building) {
        const mode = process.env.CONTENT_IMAGES ?? 'remote'
        if (mode !== 'remote' && mode !== 'local')
          throw new Error(`CONTENT_IMAGES must be remote or local, not ${mode}`)
        images = mode
      }
    },
    // Only a build compiles up front. Other commands, such as `react-router
    // typegen`, compile when something loads the content or an image.
    async buildStart() {
      if (!building) return
      const result = await compile()
      if (this.environment.name === 'client')
        for (const [path, source] of result.assets)
          this.emitFile({ type: 'asset', fileName: path.slice(1), source })
    },
    resolveId(id) {
      if (id === 'virtual:repo-content') return '\0repo-content'
    },
    async load(id) {
      if (id === '\0repo-content')
        return `export const content = ${JSON.stringify((await compile()).data)}`
    },
    configureServer(server) {
      server.watcher.add(root)
      server.watcher.on('all', (_event, path) => {
        if (path.startsWith(root)) {
          compiled = undefined
          const module = server.environments.ssr.moduleGraph.getModuleById('\0repo-content')
          if (module) server.environments.ssr.moduleGraph.invalidateModule(module)
          server.ws.send({ type: 'full-reload' })
        }
      })
      server.middlewares.use((req, res, next) => {
        // Ignores query strings, such as a cache-busting ?t=.
        const path = new URL(req.url ?? '/', 'http://localhost').pathname
        if (!path.startsWith('/content-assets/')) {
          next()
          return
        }
        void compile()
          .then(({ assets }) => {
            const bytes = assets.get(path)
            if (!bytes) {
              next()
              return
            }
            const extension = path.split('.').pop()
            res.setHeader('Content-Type', extension === 'jpg' ? 'image/jpeg' : `image/${extension}`)
            res.end(bytes)
          })
          .catch(next)
      })
    },
  }
}
