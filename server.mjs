import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, normalize, extname } from 'node:path'
import { api } from './server/api.mjs'
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }
http.createServer(async (q, r) => {
  if (q.url.startsWith('/api/')) return api(q, r, process.env.GOOGLE_PLACES_API_KEY)
  const path = normalize(new URL(q.url, 'http://x').pathname)
  let file = join('dist', path === '/' ? 'index.html' : path)
  let body = await readFile(file).catch(() => null)
  if (!body) body = await readFile((file = 'dist/index.html'))
  r.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(body)
}).listen(process.env.PORT || 3000, () => console.log('OutSpot on http://localhost:' + (process.env.PORT || 3000)))
