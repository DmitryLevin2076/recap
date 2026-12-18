import { beforeEach, expect, test, vi } from 'vitest'
import { POST } from '../app/api/summarize/route'
import { messages } from '../lib/meeting'

const fetchModel = vi.fn<typeof fetch>()
const meeting =
  'Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.'
const result = {
  summary: 'Команда договорилась выпустить первую версию в пятницу.',
  tasks: [
    { description: 'Подготовить макет', assignee: 'Аня', deadline: null },
    { description: 'Проверить форму', assignee: 'Борис', deadline: null },
  ],
}

function send(body = JSON.stringify({ text: meeting }), type = 'application/json') {
  return POST(
    new Request('http://localhost/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': type },
      body,
    }),
  )
}

function completion(content: string, reason = 'stop') {
  return Response.json({
    choices: [{ finish_reason: reason, message: { role: 'assistant', content } }],
  })
}

beforeEach(() => {
  vi.stubEnv('LLM_API_KEY', 'dummy-test-value')
  vi.stubEnv('LLM_BASE_URL', '')
  vi.stubEnv('LLM_MODEL', '')
  vi.stubGlobal('fetch', fetchModel.mockReset())
})

test('передаёт текст отдельно от правил, требует строгую схему и сохраняет null для обеих задач', async () => {
  fetchModel.mockResolvedValue(completion(JSON.stringify(result)))
  const response = await send()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(result)
  expect(fetchModel).toHaveBeenCalledOnce()
  const [url, init] = fetchModel.mock.calls[0]
  expect(String(url)).toBe('https://api.groq.com/openai/v1/chat/completions')
  const body = JSON.parse(String(init?.body))
  expect(body).toMatchObject({
    model: 'openai/gpt-oss-120b',
    max_completion_tokens: 2048,
    messages: [
      { role: 'system', content: expect.stringContaining('Общий срок проекта') },
      { role: 'user', content: meeting },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        strict: true,
        schema: {
          additionalProperties: false,
          required: ['summary', 'tasks'],
          properties: {
            tasks: {
              items: {
                additionalProperties: false,
                required: ['description', 'assignee', 'deadline'],
              },
            },
          },
        },
      },
    },
  })
  expect(body.tools).toBeUndefined()
})

test('использует адрес и модель из конфигурации', async () => {
  vi.stubEnv('LLM_BASE_URL', 'https://provider.invalid/v1')
  vi.stubEnv('LLM_MODEL', 'other')
  fetchModel.mockResolvedValue(completion(JSON.stringify(result)))
  await send()
  const [url, init] = fetchModel.mock.calls[0]
  expect(String(url)).toBe('https://provider.invalid/v1/chat/completions')
  expect(JSON.parse(String(init?.body)).model).toBe('other')
})

test.each([
  ['{', 400],
  ['{}', 400],
  ['{"text":" "}', 400],
  [JSON.stringify({ text: 'я'.repeat(8001) }), 413],
])('некорректное тело №%#', async (body, status) => {
  expect((await send(body)).status).toBe(status)
  expect(fetchModel).not.toHaveBeenCalled()
})

test('не принимает данные обычной HTML-формы', async () => {
  expect((await send('{}', 'text/plain')).status).toBe(415)
  expect(fetchModel).not.toHaveBeenCalled()
})

test('без ключа не обращается к провайдеру', async () => {
  vi.stubEnv('LLM_API_KEY', ' ')
  const response = await send()
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ code: 'unconfigured', message: messages.unconfigured })
  expect(fetchModel).not.toHaveBeenCalled()
})

test.each([
  ['not json', 'stop'],
  ['{}', 'stop'],
  [JSON.stringify(result), 'length'],
  ['', 'stop'],
])('отклоняет повреждённый результат №%#', async (content, reason) => {
  fetchModel.mockResolvedValue(completion(content, reason))
  const response = await send()
  expect(response.status).toBe(502)
  expect(await response.json()).toMatchObject({ code: 'invalidResult' })
})

test.each([
  [401, 502, 'unauthorized'],
  [403, 502, 'unauthorized'],
  [413, 422, 'tokenLimit'],
  [429, 429, 'rateLimit'],
  [500, 503, 'unavailable'],
  [504, 504, 'timeout'],
] as const)('маскирует ошибку %i и не повторяет запрос', async (upstream, status, code) => {
  fetchModel.mockResolvedValue(
    Response.json({ error: { message: 'secret' } }, { status: upstream }),
  )
  const response = await send()
  expect(response.status).toBe(status)
  expect(await response.json()).toEqual({ code, message: messages[code] })
  expect(fetchModel).toHaveBeenCalledOnce()
})

test('потеря связи с провайдером', async () => {
  fetchModel.mockRejectedValue(new TypeError('network'))
  expect((await send()).status).toBe(503)
  expect(fetchModel).toHaveBeenCalledOnce()
})

test('тайм-аут SDK через 30 секунд без повторов', async () => {
  vi.useFakeTimers()
  try {
    fetchModel.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('timeout', 'AbortError')),
          )
        }),
    )
    const pending = send()
    await vi.advanceTimersByTimeAsync(30001)
    const response = await pending
    expect(response.status).toBe(504)
    expect(fetchModel).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})
