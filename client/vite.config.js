import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

// https://vite.dev/config/
const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // Pastikan Vite root selalu folder client, meskipun perintah dijalankan dari folder lain.
  root: __dirname,
  plugins: [
    react(),
    {
      name: 'block-server-folder-paths',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const url = String(req.url || '')
          if (url.startsWith('/server/')) {
            res.statusCode = 404
            res.setHeader('Content-Type', 'text/plain; charset=utf-8')
            res.end('Not found')
            return
          }
          next()
        })
      },
    },
  ],
  server: {
    fs: {
      strict: true,
      allow: [__dirname],
    },
  },
})
