type Props = { size?: number; stroke?: number }

const base = (size: number, stroke: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: stroke,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
})

export function SparkIcon({ size = 16, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
    </svg>
  )
}

export function SearchIcon({ size = 18, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  )
}

export function CompassIcon({ size = 22, stroke = 1.8 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" />
    </svg>
  )
}

export function BookIcon({ size = 22, stroke = 1.8 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 016.5 3H12v18H6.5A2.5 2.5 0 014 18.5v-13z" />
      <path d="M20 5.5A2.5 2.5 0 0017.5 3H12v18h5.5A2.5 2.5 0 0020 18.5v-13z" />
    </svg>
  )
}

export function UserIcon({ size = 22, stroke = 1.8 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0115 0" />
    </svg>
  )
}

export function ArrowLeftIcon({ size = 20, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  )
}

export function SendIcon({ size = 19, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M4.5 12l15-7-5.5 15-3-6.5-6.5-1.5z" />
    </svg>
  )
}

export function ChatIcon({ size = 18, stroke = 1.9 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M20 12a7.5 7.5 0 01-11 6.7L4 20l1.3-4.2A7.5 7.5 0 1120 12z" />
    </svg>
  )
}

export function RefreshIcon({ size = 17, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M20 11a8 8 0 10-2.3 5.7" />
      <path d="M20 5v6h-6" />
    </svg>
  )
}

export function TrashIcon({ size = 17, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  )
}

export function PlusIcon({ size = 17, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function CreateIcon({ size = 22, stroke = 1.8 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  )
}

export function CorrectIcon({ size = 18, stroke = 2 }: Props) {
  return (
    <svg {...base(size, stroke)} aria-hidden="true">
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  )
}
