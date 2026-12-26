import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
// @ts-ignore plain JS module
import { api } from './server/api.mjs'
export default defineConfig(({ mode }) => {
  const key = loadEnv(mode, '.', '').GOOGLE_PLACES_API_KEY
  return { plugins: [react(), tailwind(), { name: 'api', configureServer(s) {
    s.middlewares.use((q, r, next) => q.url?.startsWith('/api/') ? api(q, r, key) : next()) } }] }
})
