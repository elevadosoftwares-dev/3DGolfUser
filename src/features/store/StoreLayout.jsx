import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth, useMe } from '@/auth/authContext'
import { loginUrl } from '@/auth/redirects'
import { AppShell } from '@/components/AppShell'
import { FullPageLoader } from '@/components/FullPageLoader'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LanguageToggle } from '@/i18n/LanguageToggle'
import { ThemeToggle } from '@/theme/ThemeToggle'
import { CartLink } from './components'
import { t } from '@/i18n'

const ON_DARK =
  'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring/60 dark:hover:bg-sidebar-accent'

/** Top bar layout for visitors who are not logged in. */
function PublicStoreShell() {
  const location = useLocation()
  const next = location.pathname + location.search
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('Skip to content')}
      </a>
      <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 md:px-8">
          <Link
            to="/explore"
            className="mr-2 rounded-md focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/60 focus-visible:outline-none"
          >
            {/* The label doesn't fit beside the cart and Sign up on phones. */}
            <Logo label={t('Courses')} labelClassName="hidden sm:inline-block" />
          </Link>
          <nav aria-label={t('Main')} className="hidden sm:block">
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  ON_DARK,
                  isActive && 'bg-sidebar-accent',
                )
              }
            >
              {t('Explore courses')}
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <CartLink className={ON_DARK} />
            <LanguageToggle className={ON_DARK} />
            <ThemeToggle className={ON_DARK} />
            <Button asChild variant="ghost" className={cn('hidden sm:inline-flex', ON_DARK)}>
              <Link to={loginUrl(next)}>{t('Log in')}</Link>
            </Button>
            <Button
              asChild
              className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
            >
              <Link to="/register">{t('Sign up')}</Link>
            </Button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none md:px-8 md:py-8">
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>
      <footer className="border-t px-4 py-6 text-sm text-muted-foreground md:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2">
          <span>{t('© {fullYear} 3D Golf Decoded', { fullYear: new Date().getFullYear() })}</span>
          <Link to="/legal/terms" className="hover:text-foreground hover:underline">
            {t('Terms')}
          </Link>
          <Link to="/legal/privacy-policy" className="hover:text-foreground hover:underline">
            {t('Privacy')}
          </Link>
          <Link to={loginUrl(next)} className="hover:text-foreground hover:underline sm:hidden">
            {t('Log in')}
          </Link>
        </div>
      </footer>
    </div>
  )
}

/**
 * Store pages (catalogue, course pages, cart) are open to everyone: logged-in students see them
 * inside the usual sidebar layout, visitors get a simple top bar.
 */
export function StoreLayout() {
  const { status } = useAuth()
  const me = useMe()
  if (status === 'loading' || (status === 'authenticated' && !me)) {
    return <FullPageLoader label={t('Loading…')} />
  }
  return status === 'authenticated' ? <AppShell /> : <PublicStoreShell />
}
