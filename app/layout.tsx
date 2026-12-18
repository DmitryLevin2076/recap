import type { Metadata } from 'next'
import '@fontsource-variable/inter'
import './globals.scss'

export const metadata: Metadata = {
  title: 'Recap — Главное из каждой встречи',
  description:
    'Главное из каждой встречи. Recap превращает расшифровку встречи в краткое резюме и список задач с ответственными и сроками.',
}

const initTheme = `try{const theme=localStorage.getItem('theme');if(theme==='light'||theme==='dark')document.documentElement.dataset.theme=theme}catch{}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initTheme }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
