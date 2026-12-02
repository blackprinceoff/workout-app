import type { ReactNode } from 'react'

function sigilFor(bossId: string): ReactNode {
  switch (bossId) {
    case 'iron_colossus':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
          <path d="M32 12 48 22v20L32 52 16 42V22Z" strokeOpacity="0.9" />
          <path d="M32 20 41 26v13l-9 6-9-6V26Z" strokeOpacity="0.55" />
          <path d="M32 24v18M24 30h16" strokeOpacity="0.9" />
        </g>
      )
    case 'smog_wraith':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M18 26c4-5 10-5 14 0s10 5 14 0" strokeOpacity="0.9" />
          <path d="M18 34c4-5 10-5 14 0s10 5 14 0" strokeOpacity="0.65" />
          <path d="M18 42c4-5 10-5 14 0s10 5 14 0" strokeOpacity="0.4" />
          <circle cx="32" cy="32" r="17" strokeOpacity="0.25" strokeDasharray="2 4" />
        </g>
      )
    case 'breath_chimera':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
          <circle cx="32" cy="20" r="6" strokeOpacity="0.9" />
          <circle cx="21" cy="38" r="6" strokeOpacity="0.65" />
          <circle cx="43" cy="38" r="6" strokeOpacity="0.65" />
          <path d="M32 26v8M27 34h10" strokeOpacity="0.8" />
          <path d="M28 43l-3 4M36 43l3 4" strokeOpacity="0.9" />
        </g>
      )
    case 'core_specter':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M32 14 46 32 32 50 18 32Z" strokeOpacity="0.9" />
          <circle cx="32" cy="32" r="9" strokeOpacity="0.6" />
          <path d="M32 23v18M23 32h18" strokeOpacity="0.45" />
        </g>
      )
    case 'tension_hydra':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
          <path d="M20 46c0-8 6-8 6-16s8-8 8-16" strokeOpacity="0.9" />
          <path d="M44 46c0-8-6-8-6-16s-8-8-8-16" strokeOpacity="0.55" />
          <circle cx="34" cy="16" r="2.4" fill="currentColor" stroke="none" />
          <circle cx="30" cy="16" r="2.4" fill="currentColor" stroke="none" />
          <path d="M22 48h20" strokeOpacity="0.5" />
        </g>
      )
    case 'thorn_warden':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M32 12 46 19v13c0 9-6 15-14 20-8-5-14-11-14-20V19Z" strokeOpacity="0.9" />
          <path d="M32 22v18M25 27l14 8M39 27l-14 8" strokeOpacity="0.5" />
          <path d="M32 8v6M18 16l4 4M46 16l-4 4" strokeOpacity="0.8" />
        </g>
      )
    default:
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M32 14 46 32 32 50 18 32Z" strokeOpacity="0.8" />
        </g>
      )
  }
}

export function BossSigil({
  bossId,
  size = 76,
  className,
}: {
  bossId: string
  size?: number
  className?: string
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.4" />
      <circle
        cx="32"
        cy="32"
        r="25"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1"
        strokeDasharray="3 5"
      />
      {sigilFor(bossId)}
    </svg>
  )
}
