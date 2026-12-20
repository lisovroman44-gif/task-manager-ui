import { address, api, filterTasks } from './api.js'

const $ = selector => document.querySelector(selector)
const tabs = document.querySelectorAll('[data-tab]')
const storageKey = 'task-manager.server'
let server
let tasks = []
let tab = 'all'

function render() {
  const done = tasks.filter(t => t.completed).length
  $('#summary').textContent = 'Выполнено ' + done + ' из ' + tasks.length
  $('progress').max = tasks.length || 1
  $('progress').value = done
  tabs.forEach(button => button.setAttribute('aria-pressed', button.dataset.tab === tab))
  const visible = filterTasks(tasks, tab)
  $('#empty').textContent = visible.length ? '' : {
    all: 'Задач пока нет. Добавьте первую задачу выше.',
    open: 'Нет активных задач', done: 'Нет выполненных задач'
  }[tab]
  $('ul').replaceChildren(...visible.slice().reverse().map(task => {
    const row = $('template').content.firstElementChild.cloneNode(true)
    row.querySelector('b').textContent = task.title
    row.querySelector('p').textContent = task.description
    const box = row.querySelector('input')
    box.checked = task.completed
    box.setAttribute('aria-label', task.title)
    box.onchange = () => run(async () => {
      const updated = await server.toggle(task)
      Object.assign(task, updated)
    })
    row.querySelector('button').onclick = () => {
      if (confirm('Удалить задачу «' + task.title + '»?')) run(async () => {
        await server.remove(task.id)
        tasks = tasks.filter(item => item.id !== task.id)
      })
    }
    return row
  }))
}

async function run(action) {
  const error = $('[role=alert]')
  error.hidden = true
  $('main').inert = true
  $('#settings').disabled = true
  try {
    await action()
    $('#dot').className = 'online'
  } catch (e) {
    $('#dot').className = ''
    error.textContent = e instanceof TypeError || e.name === 'TimeoutError'
      ? 'Нет связи с сервером. Проверьте адрес, запуск контейнера и разрешение браузера на доступ к локальной сети.'
      : e.message
    error.hidden = false
  } finally {
    $('main').inert = false
    $('#settings').disabled = false
    if (server) render()
  }
}

function connect() {
  run(async () => {
    const base = address($('#url').value)
    const client = api(base)
    const list = await client.list()
    server = client
    tasks = list
    tab = 'all'
    $('#host').textContent = new URL(base).host
    $('#url').value = base
    $('#connect').hidden = true
    $('#board').hidden = false
    try { localStorage.setItem(storageKey, base) }
    catch { throw Error('Подключено, но браузер запретил сохранение адреса.') }
  })
}

$('#settings').onclick = () => {
  $('#connect').hidden = !!server && !$('#connect').hidden
  $('#url').focus()
}
$('#connect').onsubmit = event => {
  event.preventDefault()
  connect()
}
$('#refresh').onclick = () => run(async () => { tasks = await server.list() })
tabs.forEach(button => {
  button.onclick = () => {
    tab = button.dataset.tab
    render()
  }
})
$('#create').onsubmit = event => {
  event.preventDefault()
  const title = $('#title').value.trim()
  if (!title) return
  run(async () => {
    tasks.push(await server.add(title, $('#description').value.trim()))
    $('#create').reset()
    tab = 'all'
    $('main').inert = false
    $('#title').focus()
  })
}

try {
  const saved = localStorage.getItem(storageKey)
  if (saved) {
    $('#url').value = saved
    connect()
  }
} catch {
  // При запрете localStorage остаётся доступна форма подключения.
}
