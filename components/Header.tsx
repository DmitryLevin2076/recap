'use client'

import { useRef } from 'react'
import { Icon } from './Icon'
import styles from './Header.module.scss'

function toggleTheme() {
  const root = document.documentElement
  const dark = getComputedStyle(root).colorScheme === 'dark'
  const theme = dark ? 'light' : 'dark'
  root.dataset.theme = theme
  try {
    localStorage.setItem('theme', theme)
  } catch {
    return
  }
}

export function Header() {
  const help = useRef<HTMLDialogElement>(null)
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <div className={styles.logo}>Recap</div>
        <span className={styles.tagline}>Главное из каждой встречи</span>
        <button
          className={styles.help}
          aria-label="Как это работает"
          onClick={() => help.current?.showModal()}
        >
          <Icon name="help" size={19} />
          <span>Как это работает</span>
        </button>
        <button
          className={styles.theme}
          onClick={toggleTheme}
          aria-label="Переключить тему"
          title="Переключить тему"
        >
          <Icon name="moon" size={20} />
          <Icon name="sun" size={20} />
        </button>
      </div>
      <dialog ref={help} className={styles.dialog} aria-labelledby="guide">
        <div>
          <h2 id="guide">Как это работает</h2>
          <button aria-label="Закрыть" onClick={() => help.current?.close()}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <ol>
          <li>Вставьте расшифровку встречи или откройте пример. Лимит — 8 000 символов.</li>
          <li>
            Нажмите «Проанализировать» или Ctrl + Enter (⌘ + Enter на Mac). Текст отправится
            провайдеру языковой модели. Не передавайте конфиденциальные данные.
          </li>
          <li>
            Сверьте итоги с оригиналом. Модель может ошибаться. Скопируйте резюме, задачи или весь
            результат до изменения текста.
          </li>
        </ol>
        <p>Recap не ведёт историю встреч. После перезагрузки страницы текст и итоги исчезнут.</p>
      </dialog>
    </header>
  )
}
