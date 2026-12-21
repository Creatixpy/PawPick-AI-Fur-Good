export function Mark({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg className="mark" fill={color} width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
      <g transform="rotate(-13 22 22)">
        <ellipse cx="6" cy="18.7" rx="4.4" ry="6.2" transform="rotate(-22 6 18.7)" />
        <ellipse cx="16" cy="9.5" rx="4.8" ry="6.9" transform="rotate(-9 16 9.5)" />
        <ellipse cx="28.4" cy="9.5" rx="4.8" ry="6.9" transform="rotate(9 28.4 9.5)" />
        <ellipse cx="38" cy="18.7" rx="4.4" ry="6.2" transform="rotate(22 38 18.7)" />
        <path d="M22 41.2C17 39.6 7 33 7 26.7C7 19.4 16 15.9 22 22.5C28 15.9 37 19.4 37 26.7C37 33 27 39.6 22 41.2Z" />
      </g>
    </svg>
  )
}
export function Brand() {
  return (
    <span className="brand">
      <Mark />
      PawPick
    </span>
  )
}
export function Spark() {
  return (
    <svg className="spark" viewBox="0 0 46 48" width="46" height="48" fill="none" aria-hidden="true">
      <path
        d="M7 23 14 4M18 30 36 15M22 40l18-1"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
export function HeartDoodle() {
  return (
    <svg viewBox="0 0 76 66" fill="none" aria-hidden="true" className="doodle">
      <path
        d="M22 59C20 48 5 20 13 10C21-1 36 5 37 28C52 5 72 12 66 28C61 41 35 47 22 59Z"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
export function Bowl() {
  return (
    <svg width="43" height="43" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="15" fill="#ffe5ab" />
      <g stroke="#945114" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M9 23h30l-4 10a4 4 0 0 1-4 3H17a4 4 0 0 1-4-3z" fill="#fff9e9" />
        <path d="M24 20c-1-1-9-5-6-9 1-2 5-2 6 1 2-3 5-3 6-1 3 4-4 8-6 9Z" fill="#e79538" />
        <path d="M16 27h16" />
      </g>
    </svg>
  )
}
