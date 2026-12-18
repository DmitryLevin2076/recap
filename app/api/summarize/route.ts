import { meetingSchema, messages, type ErrorCode } from '../../../lib/meeting'
import { modelError, summarize } from '../../../server/model'

export const maxDuration = 40

function failure(code: ErrorCode, status: number) {
  return Response.json({ code, message: messages[code] }, { status })
}

export async function POST(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return failure('invalidRequest', 415)
  }

  const body: unknown = await request.json().catch(() => null)
  const meeting = meetingSchema.safeParse(body)
  if (!meeting.success) {
    const issue = meeting.error.issues[0]
    if (issue.code === 'too_big') return failure('tooLong', 413)
    if (issue.code === 'too_small') return failure('empty', 400)
    return failure('invalidRequest', 400)
  }

  const key = process.env.LLM_API_KEY?.trim()
  if (!key) return failure('unconfigured', 503)

  try {
    const result = await summarize(meeting.data.text, key)
    if (!result) return failure('invalidResult', 502)
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return failure(...modelError(error))
  }
}
