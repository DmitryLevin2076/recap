// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Workspace } from '../components/Workspace'
import { emptyTasks, formatResult, formatTasks, messages } from '../lib/meeting'

const fetchServer = vi.fn<typeof fetch>()
const result = {
  summary: 'Релиз согласован.',
  tasks: [
    { description: 'Подготовить макет', assignee: 'Аня', deadline: 'завтра' },
    { description: 'Проверить форму', assignee: null, deadline: null },
  ],
}
const input = () => screen.getByRole('textbox', { name: 'Текст встречи' })
const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  vi.stubGlobal('fetch', fetchServer.mockReset())
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  render(<Workspace />)
})
afterEach(cleanup)

test('ввод, счётчик, очистка и пример без автоотправки', async () => {
  const user = userEvent.setup()
  await user.type(input(), 'Текст')
  expect(screen.getByText('5 / 8 000 символов')).toBeVisible()
  await user.click(button('Очистить'))
  expect(input()).toHaveValue('')
  expect(button('Очистить')).toBeDisabled()
  await user.click(button('Вставить пример'))
  expect(input()).toHaveDisplayValue(/Лена:/)
  expect(fetchServer).not.toHaveBeenCalled()
})

test.each([
  ['', messages.empty],
  ['  \n', messages.empty],
  ['a'.repeat(8001), messages.tooLong],
])('не отправляет некорректный текст №%#', (text, message) => {
  fireEvent.change(input(), { target: { value: text } })
  fireEvent.click(button('Проанализировать'))
  expect(screen.getByRole('alert')).toHaveTextContent(message)
  expect(input()).toHaveFocus()
  expect(fetchServer).not.toHaveBeenCalled()
})

function submit() {
  fireEvent.change(input(), { target: { value: 'План встречи' } })
  fireEvent.click(button('Проанализировать'))
}

test('блокирует повторный запрос и изменение текста до ответа', async () => {
  const pending = Promise.withResolvers<Response>()
  fetchServer.mockReturnValue(pending.promise)
  submit()
  expect(button('Анализируем…')).toBeDisabled()
  expect(input()).toHaveAttribute('readonly')
  expect(button('Очистить')).toBeDisabled()
  fireEvent.keyDown(input(), { key: 'Enter', ctrlKey: true })
  fireEvent.click(button('Анализируем…'))
  expect(fetchServer).toHaveBeenCalledOnce()
  pending.resolve(Response.json(result))
  expect(await screen.findByText(result.summary)).toBeVisible()
  expect(button('Проанализировать')).toBeEnabled()
})

test('показывает задачи без пустых полей и сбрасывает устаревшие итоги', async () => {
  fetchServer.mockResolvedValue(Response.json(result))
  submit()
  expect(await screen.findByText(result.summary)).toBeVisible()
  const tasks = screen.getAllByRole('listitem')
  expect(tasks[0]).toHaveTextContent('Подготовить макетАнязавтра')
  expect(tasks[1].textContent).toBe('Проверить форму')
  fireEvent.change(input(), { target: { value: 'Другое' } })
  expect(screen.queryByText(result.summary)).not.toBeInTheDocument()
})

test('объясняет отсутствие задач', async () => {
  fetchServer.mockResolvedValue(Response.json({ ...result, tasks: [] }))
  submit()
  expect(await screen.findByText(emptyTasks)).toBeVisible()
})

test('сохраняет текст при ошибке и позволяет повторить запрос', async () => {
  fetchServer
    .mockResolvedValueOnce(Response.json({ code: 'rateLimit', message: 'secret' }, { status: 429 }))
    .mockResolvedValueOnce(Response.json(result))
  submit()
  expect(await screen.findByText(messages.rateLimit)).toBeVisible()
  expect(input()).toHaveValue('План встречи')
  expect(screen.queryByText('secret')).not.toBeInTheDocument()
  fireEvent.click(button('Проанализировать'))
  expect(await screen.findByText(result.summary)).toBeVisible()
  expect(fetchServer).toHaveBeenCalledTimes(2)
})

test.each([
  [() => Promise.reject(new TypeError()), messages.network],
  [() => Promise.resolve(Response.json({})), messages.invalidResult],
  [() => Promise.resolve(new Response('secret', { status: 500 })), messages.unexpected],
  [() => Promise.reject(new DOMException('timeout', 'TimeoutError')), messages.timeout],
] as const)('показывает безопасную ошибку №%#', async (request, message) => {
  fetchServer.mockImplementation(request)
  submit()
  expect(await screen.findByText(message)).toBeVisible()
  expect(input()).toHaveValue('План встречи')
})

test.each([
  ['Скопировать резюме', result.summary],
  ['Скопировать задачи', formatTasks(result.tasks)],
  ['Скопировать всё', formatResult(result)],
])('%s', async (label, value) => {
  const user = userEvent.setup()
  fetchServer.mockResolvedValue(Response.json(result))
  submit()
  await screen.findByText(result.summary)
  await user.click(button(label))
  expect(await navigator.clipboard.readText()).toBe(value)
  expect(screen.getByText('Скопировано')).toBeVisible()
})

test('сообщает об отказе буфера обмена', async () => {
  const user = userEvent.setup()
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
  fetchServer.mockResolvedValue(Response.json(result))
  submit()
  await screen.findByText(result.summary)
  await user.click(button('Скопировать всё'))
  expect(await screen.findByText(/Не удалось скопировать/)).toBeVisible()
})
