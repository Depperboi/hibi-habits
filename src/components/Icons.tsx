import type { SVGProps } from 'react'

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number
  filled?: boolean
}

export function JapaneseIcon({ size = 24, filled = false, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {filled ? (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" />
          <path
            d="M7.5 8.5h9M12 6.5v11M9 12.2c1.1 2.2 3.1 3.7 5.8 4.4M15 11.2c-.8 2.4-2.8 4.4-6.2 5.4"
            stroke="rgb(var(--m3-secondary-container))"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <rect
            x="3.75"
            y="3.75"
            width="16.5"
            height="16.5"
            rx="4.25"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M7.75 8.75h8.5M12 6.75v10.5M9.2 12.2c1 2.1 2.9 3.5 5.4 4.1M14.8 11.4c-.7 2.2-2.6 4.1-5.8 5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  )
}

export function ReadingIcon({ size = 24, filled = false, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {filled ? (
        <path
          d="M4.5 5.25A2.25 2.25 0 0 1 6.75 3H11a2 2 0 0 1 2 2v14.25a.75.75 0 0 1-1.15.63A5.8 5.8 0 0 0 8.75 19H5.25A1.75 1.75 0 0 1 3.5 17.25v-11A1 1 0 0 1 4.5 5.25Zm15 0A2.25 2.25 0 0 0 17.25 3H13a2 2 0 0 0-2 2v14.25a.75.75 0 0 0 1.15.63 5.8 5.8 0 0 1 3.1-.88h3.5a1.75 1.75 0 0 0 1.75-1.75v-11a1 1 0 0 0-1-1Z"
          fill="currentColor"
        />
      ) : (
        <path
          d="M12 6.25c-1.45-1.4-3.6-2-6.25-2A1.75 1.75 0 0 0 4 6v11.25c0 .97.78 1.75 1.75 1.75h2.5c1.55 0 2.85.42 3.75 1.25M12 6.25c1.45-1.4 3.6-2 6.25-2A1.75 1.75 0 0 1 20 6v11.25c0 .97-.78 1.75-1.75 1.75h-2.5c-1.55 0-2.85.42-3.75 1.25M12 6.25v14"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

export function DrawingBoxIcon({ size = 24, filled = false, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {filled ? (
        <>
          <path
            d="M12 2.75 20 7.25v9.5l-8 4.5-8-4.5v-9.5l8-4.5Z"
            fill="currentColor"
          />
          <path
            d="M4.5 7.5 12 11.75l7.5-4.25M12 11.75v9"
            stroke="rgb(var(--m3-secondary-container))"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <path
          d="M12 3 19.5 7.25v9.5L12 21l-7.5-4.25v-9.5L12 3Zm0 0v9m0 0 7.5-4.75M12 12 4.5 7.25M12 12v9"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

export function JournalingIcon({ size = 24, filled = false, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {filled ? (
        <>
          <rect x="3" y="4.5" width="18" height="16.5" rx="3.5" fill="currentColor" />
          <path
            d="M8 2.75v3M16 2.75v3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="m8.75 13 2.25 2.25 4.5-4.5"
            stroke="rgb(var(--m3-secondary-container))"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <rect
            x="3.75"
            y="5"
            width="16.5"
            height="15.25"
            rx="3"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M8 3v3.25M16 3v3.25M4.25 9.25h15.5m-10.5 5 2 2 4-4"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  )
}

export function FlameIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M12.9 2.6c.4 2.4-.5 4.4-1.8 5.9-.5.6-.1 1.4.6 1.2 1.1-.3 2.3-1.2 2.9-2.5 2.5 1.8 4.4 4.7 4.4 8 0 3.7-3 6.8-7 6.8s-7-3.1-7-6.8c0-3.3 1.7-6.2 4.3-8.7 1.2-1.1 2.5-2.3 3.6-3.9Z" />
    </svg>
  )
}

export function CheckIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="m5.5 12.5 4.25 4.25L18.5 8"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PlayIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M7.5 5.4c0-1.1 1.2-1.8 2.15-1.25l9.4 5.6c.93.55.93 1.95 0 2.5l-9.4 5.6C8.7 18.4 7.5 17.7 7.5 16.6V5.4Z" />
    </svg>
  )
}

export function PauseIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect x="6" y="4.5" width="4.25" height="15" rx="1.5" />
      <rect x="13.75" y="4.5" width="4.25" height="15" rx="1.5" />
    </svg>
  )
}

export function ResetIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.5 11.5a7.5 7.5 0 1 1 2.1 5.2M4.5 6.5v5h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PlusIcon({ size = 18, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function TrashIcon({ size = 18, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.75 7h14.5M9.5 7V5.25a1.25 1.25 0 0 1 1.25-1.25h2.5a1.25 1.25 0 0 1 1.25 1.25V7m-7.75 0 .75 11.5a1.75 1.75 0 0 0 1.75 1.65h5.5a1.75 1.75 0 0 0 1.75-1.65L17.25 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ChevronLeftIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="m14.5 6.5-5.5 5.5 5.5 5.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ChevronRightIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="m9.5 6.5 5.5 5.5-5.5 5.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ChevronDownIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="m6.5 9.5 5.5 5.5 5.5-5.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function TimerIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="13.25" r="7.25" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M9.5 3.5h5M12 13.25V9.5m5.5-2.75 1.25 1.25"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SunIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.85" />
      <path
        d="M12 3v2M12 19v2M3 12h2M19 12h2M5.64 5.64l1.42 1.42M16.94 16.94l1.42 1.42M18.36 5.64l-1.42 1.42M7.06 16.94l-1.42 1.42"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function MoonIcon({ size = 20, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="M19.5 14.75A7.75 7.75 0 0 1 9.25 4.5a7.75 7.75 0 1 0 10.25 10.25Z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
