import { mkdir, copyFile } from 'node:fs/promises'

await mkdir('dist', { recursive: true })
for (const file of ['index.html', 'style.css', 'app.js', 'api.js', 'art.svg']) {
  await copyFile('src/' + file, 'dist/' + file)
}
