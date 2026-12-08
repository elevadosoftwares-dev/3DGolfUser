import { createBrowserRouter } from 'react-router-dom'
import { RedirectIfAuthenticated, RequireAuth } from '@/auth/guards'
import { AppShell } from '@/components/AppShell'
import { FullPageLoader } from '@/components/FullPageLoader'
import { LoginPage } from '@/features/auth/LoginPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { NotFoundPage } from '@/features/errors/NotFoundPage'
import { StoreLayout } from '@/features/store/StoreLayout'

const RELOADED_KEY = '3dg.user.chunkReload'

/**
 * Loads a code-split module. If it fails because the app changed since this tab opened
 * (a new deploy, or a dev-server update), reloads the page once to get the new version.
 * @template T
 * @param {() => Promise<T>} load
 * @returns {Promise<T>}
 */
async function loadFresh(load) {
  try {
    const module = await load()
    sessionStorage.removeItem(RELOADED_KEY)
    return module
  } catch (error) {
    let reloaded = false
    try {
      reloaded = sessionStorage.getItem(RELOADED_KEY) === '1'
      sessionStorage.setItem(RELOADED_KEY, '1')
    } catch {
      reloaded = true // storage blocked: don't risk a reload loop
    }
    if (!reloaded) {
      window.location.reload()
      return new Promise(() => {}) // wait for the reload
    }
    throw error
  }
}

/**
 * Load a page module on demand (code splitting).
 * @param {() => Promise<Record<string, import('react').ComponentType<any>>>} load
 * @param {string} name export name
 * @param {object} [props] props for the component
 */
const page = (load, name, props) => async () => {
  const Component = (await loadFresh(load))[name]
  return { Component: props ? () => <Component {...props} /> : Component }
}

const pub = () => import('@/features/auth/publicPages')
const player = () => import('@/features/student/playerPages')
const store = () => import('@/features/store/storePages')

/**
 * The public paths are opened from email links and must match the backend exactly
 * (USER_APP_URL + /verify-email, /reset-password, /accept-invite, /confirm-email-change,
 * and CERTIFICATE_VERIFY_URL = USER_APP_URL/verify).
 */
export const routes = [
  {
    path: '/login',
    element: (
      <RedirectIfAuthenticated>
        <LoginPage />
      </RedirectIfAuthenticated>
    ),
  },
  {
    path: '/register',
    lazy: async () => {
      const { RegisterPage } = await loadFresh(pub)
      return {
        Component: () => (
          <RedirectIfAuthenticated>
            <RegisterPage />
          </RedirectIfAuthenticated>
        ),
      }
    },
  },
  { path: '/forgot-password', lazy: page(pub, 'ForgotPasswordPage') },
  { path: '/reset-password', lazy: page(pub, 'SetPasswordPage', { mode: 'reset' }) },
  { path: '/accept-invite', lazy: page(pub, 'SetPasswordPage', { mode: 'invite' }) },
  { path: '/verify-email', lazy: page(pub, 'VerifyEmailPage') },
  { path: '/confirm-email-change', lazy: page(pub, 'ConfirmEmailChangePage') },
  // Public certificate check; the QR code on each certificate links here.
  { path: '/verify', lazy: page(pub, 'VerifyCertificatePage') },
  { path: '/verify/:number', lazy: page(pub, 'VerifyCertificatePage') },
  { path: '/legal/:slug', lazy: page(pub, 'LegalPage') },
  // The store is open to visitors; logged-in students see it inside their usual layout.
  {
    element: <StoreLayout />,
    children: [
      { path: '/explore', lazy: page(store, 'ExplorePage') },
      { path: '/explore/:slug', lazy: page(store, 'CourseLandingPage') },
      { path: '/cart', lazy: page(store, 'CartPage') },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          {
            path: 'courses',
            lazy: page(() => import('@/features/student/StudentCoursesPage'), 'StudentCoursesPage'),
          },
          { path: 'courses/:courseId', lazy: page(player, 'StudentCoursePage') },
          { path: 'courses/:courseId/lessons/:lessonId', lazy: page(player, 'StudentLessonPage') },
          {
            path: 'courses/:courseId/assessments/:assessmentId',
            lazy: page(player, 'StudentAssessmentPage'),
          },
          { path: 'attempts/:attemptId', lazy: page(player, 'StudentAttemptPage') },
          {
            path: 'certificates',
            lazy: page(
              () => import('@/features/certificates/CertificatesPage'),
              'CertificatesPage',
            ),
          },
          // Stripe returns here after payment (backend USER_APP_URL + /checkout/success).
          { path: 'checkout/success', lazy: page(store, 'CheckoutSuccessPage') },
          { path: 'orders', lazy: page(store, 'OrdersPage') },
          { path: 'orders/:orderId', lazy: page(store, 'OrderPage') },
          {
            path: 'account',
            lazy: page(() => import('@/features/account/AccountPage'), 'AccountPage'),
          },
          {
            path: 'help',
            lazy: page(() => import('@/features/help/HelpPage'), 'HelpPage'),
          },
          {
            path: 'help/new',
            lazy: page(() => import('@/features/help/NewRequestPage'), 'NewRequestPage'),
          },
          {
            path: 'help/requests',
            lazy: page(() => import('@/features/help/HelpRequestsPage'), 'HelpRequestsPage'),
          },
          // Linked from support emails (backend USER_APP_URL + /help/requests/:id).
          {
            path: 'help/requests/:id',
            lazy: page(() => import('@/features/help/HelpRequestPage'), 'HelpRequestPage'),
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes, {
  hydrateFallbackElement: <FullPageLoader />,
})
