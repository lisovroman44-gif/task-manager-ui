import test from 'node:test'
import assert from 'node:assert/strict'
import { address, api, filterTasks } from '../src/api.js'

test('normalize server addresses', () => {
  assert.equal(address(' localhost:8001/ '), 'http://localhost:8001')
  assert.equal(address('https://example.org/api/'), 'https://example.org/api')
})

test('reject invalid servers', () => {
  for (const value of ['', 'ftp://host', 'http://a:b@host', 'host:99999', 'host/?a']) {
    assert.throws(() => address(value))
  }
})

const task = { id: 3, title: 'Тест', description: '', completed: false }
test('filter by completion', () => {
  const list = [task, { ...task, completed: true }]
  assert.deepEqual(filterTasks(list, 'all'), list)
  assert.deepEqual(filterTasks(list, 'open'), [task])
  assert.deepEqual(filterTasks(list, 'done'), [list[1]])
})

test('FastAPI request methods, query parameters and body', async () => {
  const calls = []
  const client = api('http://localhost', async (url, opts) => {
    calls.push([opts.method || 'GET', url, opts.body])
    return Response.json([task])
  })
  assert.deepEqual(await client.list(), [task])
  await client.add('Тест', '')
  await client.toggle(task)
  await client.toggle({ ...task, completed: true })
  await client.remove(3)
  const path = 'http://localhost/tasks'
  assert.deepEqual(calls, [
    ['GET', path, undefined],
    ['POST', path, JSON.stringify({ title: 'Тест', description: '' })],
    ['PATCH', path + '/3?completed=true', undefined],
    ['PATCH', path + '/3?completed=false', undefined],
    ['DELETE', path + '/3', undefined]
  ])
})

test('report HTTP errors and incompatible responses', async () => {
  await assert.rejects(api('', async () => new Response(null, { status: 404 })).list(), /404/)
  await assert.rejects(api('', async () => Response.json([{}])).list(), /ответ/)
})
