import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function collectRelativeFiles(dir: string, baseDir: string = dir): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectRelativeFiles(fullPath, baseDir))
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, fullPath).split(path.sep).join('/')
      if (rel !== 'sw.js') {
        files.push(rel)
      }
    }
  }
  return files.sort()
}

function offlineServiceWorkerPlugin(): Plugin {
  let outDir = 'dist'
  return {
    name: 'offline-service-worker-precache',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js')
      if (!fs.existsSync(swPath)) return

      const assets = collectRelativeFiles(outDir)
      const hash = crypto.createHash('sha256')
      for (const rel of assets) {
        hash.update(rel)
        hash.update(fs.readFileSync(path.join(outDir, rel)))
      }
      const cacheName = `hibi-offline-${hash.digest('hex').slice(0, 10)}`

      const source = fs.readFileSync(swPath, 'utf-8')
      const updated = source
        .replace(/const CACHE_NAME = '[^']*';/, `const CACHE_NAME = '${cacheName}';`)
        .replace(
          /const PRECACHE_PATHS = \[[^\]]*\];/,
          `const PRECACHE_PATHS = ${JSON.stringify(assets)};`,
        )

      fs.writeFileSync(swPath, updated, 'utf-8')
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), offlineServiceWorkerPlugin()],
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    sourcemap: false,
  },
})
