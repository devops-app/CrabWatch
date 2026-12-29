import { useTranslations } from 'next-intl'
import { getStoreLinks } from '@/lib/storeLinks'

function GooglePlayIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M3.6 2.3 13.7 12 3.6 21.7c-.4-.2-.6-.6-.6-1.1V3.4c0-.5.2-.9.6-1.1Z" />
      <path fill="#FBBC04" d="M17.4 8.6 13.7 12l3.7 3.4 3.9-2.2c1.1-.6 1.1-2.1 0-2.8l-3.9-2.2Z" />
      <path fill="#4285F4" d="M3.6 2.3c.3-.2.8-.2 1.2 0l12.6 6.3L13.7 12 3.6 2.3Z" />
      <path fill="#34A853" d="M3.6 21.7c.3.2.8.2 1.2 0l12.6-6.3L13.7 12 3.6 21.7Z" />
    </svg>
  )
}

function AppleIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M16.7 12.9c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.5-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.3 2.5 1.3 0 1.8-.8 3.4-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.2-2.5.5-.7.7-1.2 1-1.7-2.2-1-3.9-2.4-4-5.2ZM14.2 5.6c.7-.8 1.1-1.9 1-3-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.5Z" />
    </svg>
  )
}

const STORE_META = {
  googlePlay: { Icon: GooglePlayIcon, small: 'downloadApp.googlePlay.small', large: 'downloadApp.googlePlay.large' },
  appStore: { Icon: AppleIcon, small: 'downloadApp.appStore.small', large: 'downloadApp.appStore.large' },
} as const

interface StoreBadgesProps {
  /** Render badges in a row (default) or stacked vertically. */
  layout?: 'row' | 'column'
  className?: string
}

/**
 * Store download badges for the CrabWatch mobile app.
 * Renders nothing when no store URL is configured.
 */
export default function StoreBadges({ layout = 'row', className = '' }: StoreBadgesProps): React.JSX.Element | null {
  const t = useTranslations()
  const links = getStoreLinks()
  if (links.length === 0) return null

  return (
    <div className={`flex ${layout === 'column' ? 'flex-col' : 'flex-wrap justify-center'} gap-3 ${className}`}>
      {links.map(({ id, url }) => {
        const { Icon, small, large } = STORE_META[id]
        return (
          <a
            key={id}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t(large)}
            className="inline-flex items-center gap-3 rounded-lg bg-gray-900 px-4 py-2.5 text-white shadow-sm transition-colors hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 focus-visible:ring-offset-2"
          >
            <Icon />
            <span className="text-left leading-tight">
              <span className="block text-[11px] uppercase tracking-wide text-gray-300">{t(small)}</span>
              <span className="block text-base font-semibold">{t(large)}</span>
            </span>
          </a>
        )
      })}
    </div>
  )
}
