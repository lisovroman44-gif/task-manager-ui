import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }
createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  if (!/^\/[a-z]+\.(html|css|js|svg)$/.test(file)) return res.writeHead(404).end()
  try {
    const data = await readFile('src' + file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] + '; charset=utf-8' }).end(data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'))
