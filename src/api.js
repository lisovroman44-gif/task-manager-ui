export function address(input) {
  const raw = input.trim()
  try {
    const url = new URL(raw.includes('://') ? raw : 'http://' + raw)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.search || url.hash || !raw || /[?#]/.test(raw)) throw Error()
    return url.href.replace(/\/+$/, '')
  } catch {
    throw Error('Проверьте адрес сервера, например localhost:8001')
  }
}

export function filterTasks(tasks, tab) {
  return tasks.filter(task => tab === 'all' || task.completed === (tab === 'done'))
}

export function api(base, request = fetch) {
  async function send(path = '', options = {}) {
    const response = await request(base + '/tasks' + path, {
      cache: 'no-store', signal: AbortSignal.timeout(10000), ...options
    })
    if (!response.ok) throw Error('Ошибка сервера HTTP ' + response.status)
    return response.json()
  }
  return {
    async list() {
      const data = await send()
      if (!Array.isArray(data) || !data.every(t => t && Number.isInteger(t.id) &&
          typeof t.title === 'string' && typeof t.completed === 'boolean' &&
          typeof t.description === 'string')) throw Error('Неожиданный ответ сервера')
      return data
    },
    add: (title, description) => send('', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description })
    }),
    toggle: task => send('/' + task.id + '?completed=' + !task.completed, { method: 'PATCH' }),
    remove: id => send('/' + id, { method: 'DELETE' })
  }
}
