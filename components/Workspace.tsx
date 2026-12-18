'use client'

import { useRef, useState, type FormEvent } from 'react'
import {
  maxLength,
  meetingSchema,
  messages,
  resultSchema,
  type MeetingResult,
} from '../lib/meeting'
import { Icon } from './Icon'
import { Results } from './Results'
import styles from './Workspace.module.scss'

const example = `Лена: Договорились выпустить первую версию в пятницу.

Аня: Я подготовлю макет новой страницы завтра.

Борис: А я проверю форму регистрации на телефоне.

Саша: Обновлю инструкцию к четвергу.`

function errorMessage(body: unknown) {
  if (body && typeof body === 'object' && 'code' in body) {
    const code = body.code
    if (typeof code === 'string' && Object.hasOwn(messages, code))
      return messages[code as keyof typeof messages]
  }
  return messages.unexpected
}

export function Workspace() {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<MeetingResult | null>(null)
  const [error, setError] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const output = useRef<HTMLElement>(null)
  const overLimit = text.length > maxLength
  const validationError = overLimit ? messages.tooLong : error

  function edit(value: string) {
    setText(value)
    setResult(null)
    setError('')
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    const meeting = meetingSchema.safeParse({ text })
    if (!meeting.success) {
      setError(meeting.error.issues[0].message)
      field.current?.focus()
      return
    }

    setLoading(true)
    setError('')
    setResult(null)
    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(meeting.data),
        signal: AbortSignal.timeout(40000),
      })
      const body: unknown = await response.json().catch((cause: unknown) => {
        if (cause instanceof SyntaxError) return null
        throw cause
      })
      if (!response.ok) {
        setError(errorMessage(body))
        return
      }
      const parsed = resultSchema.safeParse(body)
      if (!parsed.success) {
        setError(messages.invalidResult)
        return
      }
      setResult(parsed.data)
      if (window.matchMedia('(max-width: 850px)').matches) {
        requestAnimationFrame(() => output.current?.scrollIntoView({ block: 'start' }))
      }
    } catch (cause) {
      setError(
        cause instanceof DOMException && cause.name === 'TimeoutError'
          ? messages.timeout
          : messages.network,
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className={styles.main}>
      <div className={styles.title}>
        <h1>Анализ встречи</h1>
        <button
          className={styles.example}
          disabled={loading}
          onClick={() => {
            edit(example)
            field.current?.focus()
          }}
        >
          <Icon name="example" />
          Вставить пример
        </button>
      </div>
      <div className={styles.grid}>
        <form className={styles.panel} onSubmit={analyze}>
          <div className={styles.heading}>
            <h2>
              <label htmlFor="meeting">
                <Icon name="text" size={22} />
                Текст встречи
              </label>
            </h2>
            <button
              className={styles.action}
              type="button"
              disabled={!text || loading}
              onClick={() => {
                edit('')
                field.current?.focus()
              }}
            >
              <Icon name="trash" size={17} />
              Очистить
            </button>
          </div>
          <textarea
            id="meeting"
            placeholder="Вставьте сюда расшифровку встречи…"
            value={text}
            onChange={(event) => edit(event.target.value)}
            readOnly={loading}
            ref={field}
            spellCheck={false}
            aria-describedby="count feedback"
            aria-invalid={overLimit || error === messages.empty}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }}
          />
          <div className={styles.bottom}>
            <div className={styles.counter} id="count" data-over={overLimit}>
              {text.length.toLocaleString('ru-RU')} / {maxLength.toLocaleString('ru-RU')} символов
            </div>
            <div id="feedback" role="alert">
              {validationError && (
                <p className={styles.error}>
                  <Icon name="error" />
                  {validationError}
                </p>
              )}
            </div>
            <button
              type="submit"
              aria-keyshortcuts="Control+Enter Meta+Enter"
              className={styles.submit}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className={styles.spinner} />
                  Анализируем…
                </>
              ) : (
                <>
                  <Icon name="sparkle" size={21} />
                  Проанализировать
                </>
              )}
            </button>
          </div>
        </form>
        <section className={styles.panel} aria-labelledby="result-title" ref={output}>
          <Results result={result} loading={loading} />
        </section>
      </div>
      <p className={styles.privacy}>
        <Icon name="lock" size={16} />
        Recap не сохраняет тексты встреч и результаты анализа
      </p>
    </main>
  )
}
