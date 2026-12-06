import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { understandMiddleware } from './server/understand.js'

// Serves POST /api/understand from the dev and preview servers. The Kimi
// key is read here (Node side) and is never exposed to client code.
function kimiApi(env) {
  return {
    name: 'kaarigar-kimi-api',
    configureServer(server) {
      server.middlewares.use(understandMiddleware(env))
    },
    configurePreviewServer(server) {
      server.middlewares.use(understandMiddleware(env))
    },
  }
}

export default defineConfig(({ mode }) => {
  // '' prefix: load every variable, not just VITE_* ones. These stay on the
  // server — only VITE_* variables are ever inlined into the bundle.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), kimiApi(env)],
  }
})
