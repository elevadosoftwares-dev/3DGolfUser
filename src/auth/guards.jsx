import { t } from '@/i18n'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageLoader } from '@/components/FullPageLoader'
import { BootErrorPage } from '@/features/errors/BootErrorPage'
import { CompleteProfilePage } from '@/features/account/CompleteProfilePage'
import { useAuth, useMe } from './authContext'
import { loginUrl, safeNext } from './redirects'

/** Protected routes: waits for session restore, then requires a logged-in user. */
export function RequireAuth() {
  const { status, endReason } = useAuth()
  const me = useMe()
  const location = useLocation()

  if (status === 'loading') return <FullPageLoader label={t('Restoring your session…')} />
  if (status === 'error') return <BootErrorPage />
  if (status === 'anonymous') {
    const next = endReason === 'logout' ? null : location.pathname + location.search
    return <Navigate to={loginUrl(next, endReason)} replace />
  }
  if (!me) return <FullPageLoader />
  // Country and profession are required: ask for them before anything else.
  if (me.role === 'student' && me.profileComplete === false) return <CompleteProfilePage me={me} />
  return <Outlet />
}

/**
 * Public-only pages (login): redirect away once logged in.
 * @param {{ children: import('react').ReactNode }} props
 */
export function RedirectIfAuthenticated({ children }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader label={t('Restoring your session…')} />
  if (status === 'authenticated') {
    return <Navigate to={safeNext(new URLSearchParams(location.search).get('next'))} replace />
  }
  return children
}
