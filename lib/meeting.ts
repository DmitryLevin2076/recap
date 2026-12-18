import { z } from 'zod'

export const maxLength = 8000
export const emptyTasks = 'На встрече не было обозначено конкретных задач'

export const messages = {
  empty: 'Введите текст встречи для анализа',
  tooLong: 'Сократите текст до 8 000 символов',
  invalidRequest: 'Проверьте формат запроса и попробуйте снова.',
  unconfigured: 'Сервис анализа не настроен. Добавьте API-ключ в настройках сервера.',
  unauthorized: 'Сервис анализа отклонил API-ключ. Проверьте настройки сервера.',
  rateLimit: 'Превышен лимит запросов или токенов. Попробуйте позже.',
  tokenLimit: 'Текст превышает лимит токенов модели. Сократите его и попробуйте снова.',
  unavailable: 'Сервис анализа временно недоступен. Попробуйте позже.',
  timeout: 'Время ожидания истекло. Повторите запрос.',
  network: 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.',
  invalidResult: 'Не удалось получить корректные итоги. Повторите анализ.',
  unexpected: 'Не удалось обработать запрос. Попробуйте ещё раз.',
}

export type ErrorCode = keyof typeof messages

export const meetingSchema = z.strictObject({
  text: z.string().max(maxLength, messages.tooLong).trim().min(1, messages.empty),
})

const nonBlank = z
  .string()
  .trim()
  .refine((value) => value.length > 0)

export const resultSchema = z.strictObject({
  summary: nonBlank,
  tasks: z.array(
    z.strictObject({
      description: nonBlank,
      assignee: nonBlank.nullable(),
      deadline: nonBlank.nullable(),
    }),
  ),
})

export type MeetingResult = z.infer<typeof resultSchema>

export function formatTasks(tasks: MeetingResult['tasks']) {
  if (!tasks.length) return emptyTasks

  return tasks
    .map(({ description, assignee, deadline }, index) => {
      const owner = assignee ? ` — ${assignee}` : ''
      const due = deadline ? ` (срок: ${deadline})` : ''
      return `${index + 1}. ${description}${owner}${due}`
    })
    .join('\n')
}

export function formatResult({ summary, tasks }: MeetingResult) {
  return `Резюме\n${summary}\n\nЗадачи\n${formatTasks(tasks)}`
}
