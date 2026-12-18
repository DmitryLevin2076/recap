const paths = {
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z',
  moon: 'M20.7 14a9 9 0 1 1-10.8-10.8A8.2 8.2 0 0 0 20.7 14Z',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9.2 9a2.85 2.85 0 1 1 4.3 2.4c-1.1.6-1.5 1-1.5 2.1m0 3.3v.2',
  close: 'M6 6l12 12M6 18 18 6',
  text: 'M13.5 2.5h-7a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-11l-6-6Zm0 0v5a1 1 0 0 0 1 1h5M8.5 12.5h7m-7 4h5',
  tasks:
    'M3 6l1.75 1.75L8 4.5M3 12l1.75 1.75L8 10.5M3 18l1.75 1.75L8 16.5M11.5 6H21m-9.5 6H21m-9.5 6H21',
  example:
    'M7 5.5h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2ZM9 3h6v4H9zM9 12h6m-6 4h4',
  trash: 'M3 6h18M9 6V3h6v3M5.5 6l1 13a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7',
  copy: 'M9 9h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V9ZM5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2',
  sparkle:
    'M10 4c1.4 7 2.6 8.3 9 9.5-6.4 1.2-7.6 2.5-9 9-1.3-6.5-2.5-7.8-8.5-9C7.5 12.3 8.7 11 10 4ZM19 1v6m-3-3h6',
  lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm1.5 0V7a4.5 4.5 0 0 1 9 0v3M12 14v3',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18',
  done: 'M4 12l5 5L20 6',
  error: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM12 7v6m0 3v.4',
}

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
