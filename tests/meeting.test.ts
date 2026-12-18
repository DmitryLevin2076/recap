import OpenAI from 'openai'
import { expect, test } from 'vitest'
import {
  emptyTasks,
  formatTasks,
  formatResult,
  meetingSchema,
  resultSchema,
  messages,
} from '../lib/meeting'
import { modelError } from '../server/model'

test.each(['', ' \n\t ', 'а'.repeat(8001), null, 13])(
  'отклоняет некорректный текст №%#',
  (text) => {
    expect(meetingSchema.safeParse({ text }).success).toBe(false)
  },
)

test('сохраняет до 8 000 символов и убирает внешние пробелы', () => {
  const text = 'я'.repeat(8000)
  expect(meetingSchema.parse({ text }).text).toBe(text)
  expect(meetingSchema.parse({ text: '  Аня\nБорис ' }).text).toBe('Аня\nБорис')
})

const task = { description: 'Проверить форму', assignee: null, deadline: null }
const result = { summary: 'Согласовали релиз.', tasks: [task] }

test('принимает явные null и пустой массив', () => {
  expect(resultSchema.parse(result)).toEqual(result)
  expect(resultSchema.parse({ ...result, tasks: [] }).tasks).toEqual([])
})

test.each([
  {},
  { ...result, summary: ' ' },
  { ...result, tasks: null },
  { ...result, tasks: [{ ...task, deadline: 4 }] },
  { ...result, tasks: [{ description: 'Дело' }] },
  { ...result, tasks: [{ ...task, assignee: ' ' }] },
  { ...result, tasks: [{ ...task, description: '' }] },
  { ...result, extra: 1 },
])('отклоняет ответ вне схемы №%#', (data) => {
  expect(resultSchema.safeParse(data).success).toBe(false)
})

test('в копии отсутствуют пустые поля', () => {
  expect(formatResult(result)).toBe('Резюме\nСогласовали релиз.\n\nЗадачи\n1. Проверить форму')
  expect(formatTasks([])).toBe(emptyTasks)
  expect(formatTasks([{ ...task, assignee: 'Борис', deadline: 'завтра' }, task])).toBe(
    '1. Проверить форму — Борис (срок: завтра)\n2. Проверить форму',
  )
})

test('тайм-аут SDK и неизвестная ошибка не раскрывают исходный текст', () => {
  const [code, status] = modelError(new OpenAI.APIConnectionTimeoutError({ message: 'secret' }))
  expect(status).toBe(504)
  expect(messages[code]).toMatch(/Время ожидания/)
  expect(modelError(new Error('secret'))).toEqual(['unexpected', 500])
})
