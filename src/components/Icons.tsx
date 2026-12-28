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

export function DrawingIcon({ size = 24, filled = false, className, ...props }: IconProps) {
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
            d="M16.86 3.49a2.1 2.1 0 0 1 2.97 0l.68.68a2.1 2.1 0 0 1 0 2.97L9.35 18.3a2 2 0 0 1-.88.51l-3.82 1.09a.75.75 0 0 1-.92-.92l1.09-3.82a2 2 0 0 1 .51-.88L16.86 3.49Z"
            fill="currentColor"
          />
          <path
            d="m14.4 5.95 3.65 3.65"
            stroke="rgb(var(--m3-secondary-container))"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M13 20h7"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d="M16.86 3.64a1.9 1.9 0 0 1 2.69 0l.81.81a1.9 1.9 0 0 1 0 2.69L9.4 18.1a2 2 0 0 1-.88.5l-3.77 1.08a.55.55 0 0 1-.68-.68l1.08-3.77a2 2 0 0 1 .5-.88L16.86 3.64Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="m14.4 6.1 3.5 3.5M13 20h7"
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

export function VoiceIcon({ size = 24, filled = false, className, ...props }: IconProps) {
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
          <rect x="8.75" y="3.25" width="6.5" height="10.75" rx="3.25" fill="currentColor" />
          <path
            d="M5.75 11a6.25 6.25 0 0 0 12.5 0M12 17.25v3.5M9 20.75h6"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <rect
            x="9"
            y="3.5"
            width="6"
            height="10.25"
            rx="3"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M5.75 11a6.25 6.25 0 0 0 12.5 0M12 17.25v3.5M9 20.75h6"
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

export function CardsIcon({ size = 18, className, ...props }: IconProps) {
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
      <rect
        x="4"
        y="6"
        width="13.5"
        height="14.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M8.5 6V4.5A1.5 1.5 0 0 1 10 3h8.5A1.5 1.5 0 0 1 20 4.5v12a1.5 1.5 0 0 1-1.5 1.5H17.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function VolumeIcon({ size = 18, className, ...props }: IconProps) {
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
        d="M11 5.5 6.5 9H3.75A.75.75 0 0 0 3 9.75v4.5c0 .41.34.75.75.75H6.5L11 18.5V5.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M15 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.5 7.5 0 0 1 0 10.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function StarIcon({ size = 18, filled = false, className, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path
        d="m12 3.6 2.55 5.16 5.7.83-4.12 4.02.97 5.67L12 16.6l-5.1 2.68.97-5.67-4.12-4.02 5.7-.83L12 3.6Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ShuffleIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M16 4h4v4M4 19 20 4M20 16v4h-4M14 14l6 6M4 5l5 5"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function UndoIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M9 7 4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SearchIcon({ size = 17, className, ...props }: IconProps) {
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
      <circle cx="11" cy="11" r="6.75" stroke="currentColor" strokeWidth="1.85" />
      <path
        d="m16 16 4.25 4.25"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function BoltIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M13.2 3 5.5 13.5h5.8L10.8 21l7.7-10.5h-5.8L13.2 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function BridgeIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M3 15.5h18M4.5 15.5c1.2-4.2 4.2-6.5 7.5-6.5s6.3 2.3 7.5 6.5M6.5 15.5v3.5M17.5 15.5v3.5M12 9v6.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SlidersIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M4 7h10M18 7h2M4 17h4M12 17h8"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
      <circle cx="16" cy="7" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="10" cy="17" r="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

export function DownloadIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M12 4.5v10.5m0 0-4-4m4 4 4-4M4.5 18.5h15"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CloseIcon({ size = 16, className, ...props }: IconProps) {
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
        d="m6.5 6.5 11 11M17.5 6.5l-11 11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function TransFlagSwatchIcon({ size = 20, className, ...props }: IconProps) {
  const height = Math.round((size * 15) / 20)
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 20 15"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <clipPath id="trans-flag-clip">
          <rect x="0.5" y="0.5" width="19" height="14" rx="3" />
        </clipPath>
      </defs>
      <g clipPath="url(#trans-flag-clip)">
        <rect x="0" y="0" width="20" height="3" fill="#5BCEFA" />
        <rect x="0" y="3" width="20" height="3" fill="#F5A9B8" />
        <rect x="0" y="6" width="20" height="3" fill="#FFFFFF" />
        <rect x="0" y="9" width="20" height="3" fill="#F5A9B8" />
        <rect x="0" y="12" width="20" height="3" fill="#5BCEFA" />
      </g>
      <rect
        x="0.5"
        y="0.5"
        width="19"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
    </svg>
  )
}

export function BackupIcon({ size = 19, className, ...props }: IconProps) {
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
        d="M8.5 5v10.5m0 0-3.25-3.25M8.5 15.5l3.25-3.25M15.5 19V8.5m0 0-3.25 3.25M15.5 8.5l3.25 3.25"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function BellIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M6.25 10.25a5.75 5.75 0 1 1 11.5 0c0 3.15.9 4.85 1.75 5.75H4.5c.85-.9 1.75-2.6 1.75-5.75Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.75 18.75a2.4 2.4 0 0 0 4.5 0"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function BellOffIcon({ size = 16, className, ...props }: IconProps) {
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
        d="M17.75 11.6v-1.35a5.75 5.75 0 0 0-9.12-4.66M6.25 10.25c0 3.15-.9 4.85-1.75 5.75h11.6M9.75 18.75a2.4 2.4 0 0 0 4.5 0M4 4l16 16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}


