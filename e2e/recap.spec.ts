import { expect, test } from '@playwright/test'

const endpoint = '**/api/summarize'
const meeting =
  'Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.'
const result = {
  summary: 'Команда договорилась выпустить первую версию в пятницу.',
  tasks: [
    { description: 'Подготовить макет', assignee: 'Аня', deadline: null },
    { description: 'Проверить форму', assignee: 'Борис', deadline: null },
  ],
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('анализ, сверка сроков, копирование и очистка', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const allowResponse = Promise.withResolvers<void>()
  await page.route(endpoint, async (route) => {
    await allowResponse.promise
    await route.fulfill({ json: result })
  })
  const field = page.getByLabel('Текст встречи')
  await field.fill(meeting)
  const pending = page.waitForRequest(endpoint)
  await page.getByRole('button', { name: 'Проанализировать' }).click()
  expect((await pending).postDataJSON()).toEqual({ text: meeting })
  await expect(page.getByRole('button', { name: 'Анализируем…' })).toBeDisabled()
  allowResponse.resolve()
  await expect(page.getByText(result.summary)).toBeVisible()
  const tasks = page.getByRole('listitem')
  await expect(tasks).toHaveCount(2)
  await expect(tasks.nth(0)).toContainText('Аня')
  await expect(tasks.nth(1)).toContainText('Борис')
  await expect(page.getByRole('list')).not.toContainText('пятниц')
  await page.getByRole('button', { name: 'Скопировать всё' }).click()
  await expect(page.getByText('Скопировано')).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toContain(result.summary)
  expect(copied).toContain('Проверить форму — Борис')
  await page.getByRole('button', { name: 'Очистить' }).click()
  await expect(field).toHaveValue('')
  await expect(page.getByText(result.summary)).toHaveCount(0)
})

test('пустая форма не отправляет запрос', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (req) => {
    if (req.url().endsWith('/api/summarize')) requests.push(req.url())
  })
  await page.getByRole('button', { name: 'Проанализировать' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Введите текст встречи для анализа',
  )
  await expect(page.getByRole('textbox')).toBeFocused()
  expect(requests).toEqual([])
})

test('без задач, отправка с клавиатуры', async ({ page }) => {
  await page.route(endpoint, (route) =>
    route.fulfill({ json: { summary: 'Обсудили рынок.', tasks: [] } }),
  )
  await page.getByRole('textbox').fill('Мы обсудили рынок.')
  await page.getByRole('textbox').press('Control+Enter')
  await expect(page.getByText('На встрече не было обозначено конкретных задач')).toBeVisible()
})

test('после ошибки можно повторить запрос без потери текста', async ({ page }) => {
  let calls = 0
  await page.route(endpoint, (route) => {
    calls++
    if (calls === 1) return route.fulfill({ status: 429, json: { code: 'rateLimit' } })
    return route.fulfill({ json: result })
  })
  await page.getByRole('textbox').fill(meeting)
  await page.getByRole('button', { name: 'Проанализировать' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Превышен лимит')
  await expect(page.getByRole('textbox')).toHaveValue(meeting)
  await page.getByRole('button', { name: 'Проанализировать' }).click()
  await expect(page.getByText(result.summary)).toBeVisible()
  expect(calls).toBe(2)
})

test('системная тема и сохранение выбора', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.getByRole('button', { name: 'Переключить тему' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await page.getByRole('button', { name: 'Переключить тему' }).click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
})

test('реальный обработчик без ключа сохраняет введённый пример', async ({ page }) => {
  await page.getByText('Вставить пример').click()
  const text = await page.getByRole('textbox').inputValue()
  expect(text).toContain('Лена:')
  const pending = page.waitForResponse(endpoint)
  await page.getByRole('button', { name: 'Проанализировать' }).click()
  expect((await pending).status()).toBe(503)
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Сервис анализа не настроен',
  )
  await expect(page.getByRole('textbox')).toHaveValue(text)
})

test('справка открывается и закрывается с клавиатуры', async ({ page }) => {
  const help = page.getByRole('button', { name: 'Как это работает' })
  await help.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(help).toBeFocused()
})

test.describe('телефон', () => {
  test.use({
    viewport: { width: 375, height: 740 },
    isMobile: true,
    hasTouch: true,
    colorScheme: 'dark',
  })
  test('результат виден под формой без горизонтальной прокрутки', async ({ page }) => {
    await page.route(endpoint, (route) => route.fulfill({ json: result }))
    await page.getByRole('textbox').fill(meeting)
    await page.getByRole('button', { name: 'Проанализировать' }).tap()
    await expect(page.getByText(result.summary)).toBeInViewport()
    await expect(page.getByRole('list').getByText('Борис', { exact: true })).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Скопировать всё' })).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })
})
