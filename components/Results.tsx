import { useEffect, useState } from 'react'
import { emptyTasks, formatTasks, formatResult, type MeetingResult } from '../lib/meeting'
import { Icon } from './Icon'
import styles from './Workspace.module.scss'

function Copy({ label, value, full = false }: { label: string; value: string; full?: boolean }) {
  const [status, setStatus] = useState('')
  const copied = status === 'Скопировано'
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(''), 2600)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Скопировано')
    } catch {
      setStatus('Не удалось скопировать. Выделите текст вручную.')
    }
  }

  return (
    <div className={styles.copy}>
      <button aria-label={label} title={label} onClick={copy} className={styles.action}>
        <Icon name={copied ? 'done' : 'copy'} size={17} />
        {full && label}
      </button>
      <span role="status">{status}</span>
    </div>
  )
}

export function Results({ result, loading }: { result: MeetingResult | null; loading: boolean }) {
  return (
    <>
      <div className={styles.heading}>
        <h2 id="result-title">
          <Icon name="tasks" size={23} />
          Итоги встречи
        </h2>
        {result && <Copy label="Скопировать всё" value={formatResult(result)} full />}
      </div>
      {!result && (
        <div className={styles.empty} role="status">
          {loading ? (
            <>
              <div className={styles.wave} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
              <h3>Анализируем встречу</h3>
              <p>Выделяем договорённости и задачи…</p>
            </>
          ) : (
            <>
              <DocumentArt />
              <h3>Здесь появятся итоги</h3>
              <p>
                После анализа вы увидите краткое резюме и список задач с ответственными и сроками
              </p>
            </>
          )}
        </div>
      )}
      {result && (
        <div
          className={styles.result}
          tabIndex={0}
          aria-label="Результат анализа"
          role="region"
          aria-live="polite"
        >
          <div className={styles.row}>
            <h3>Резюме</h3>
            <Copy label="Скопировать резюме" value={result.summary} />
          </div>
          <p>{result.summary}</p>
          <div className={styles.row}>
            <h3>
              Задачи <span>{result.tasks.length}</span>
            </h3>
            {result.tasks.length > 0 && (
              <Copy label="Скопировать задачи" value={formatTasks(result.tasks)} />
            )}
          </div>
          {!result.tasks.length && <p>{emptyTasks}</p>}
          <ol>
            {result.tasks.map(({ description, assignee, deadline }, index) => (
              <li key={index}>
                <strong>{description}</strong>
                {(assignee || deadline) && (
                  <div>
                    {assignee && (
                      <span>
                        <Icon name="person" size={16} />
                        {assignee}
                      </span>
                    )}
                    {deadline && (
                      <span>
                        <Icon name="calendar" size={16} />
                        {deadline}
                      </span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  )
}

function DocumentArt() {
  return (
    <svg width="184" height="144" viewBox="0 0 184 144" fill="none" aria-hidden="true">
      <g transform="rotate(-11 84 74)">
        <rect
          x="45"
          y="22"
          width="78"
          height="99"
          rx="10"
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth="1.3"
        />
      </g>
      <g transform="rotate(8 98 72)" strokeLinecap="round">
        <rect
          x="59"
          y="17"
          width="80"
          height="105"
          rx="10"
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
        <path d="M75 36h27" stroke="var(--ink)" strokeWidth="5" />
        <path
          d="M75 49h47M75 58h37M90 78h29M90 92h22M90 106h26"
          stroke="var(--ink)"
          opacity=".45"
          strokeWidth="3.5"
        />
        <path
          d="m74 77 3 3 5-6m-8 17 3 3 5-6m-8 17 3 3 5-6"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="133" cy="107" r="20" fill="#675edf" stroke="var(--surface)" strokeWidth="3" />
      <path
        d="m125 107 5 5 10-11"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M34 20q1 11 11 12-10 1-11 12-1-11-11-12 10-1 11-12ZM152 45q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8Z"
        fill="var(--ink)"
      />
      <circle cx="24" cy="87" r="2.5" fill="var(--ink)" />
      <circle cx="161" cy="79" r="2" fill="var(--ink)" />
    </svg>
  )
}
