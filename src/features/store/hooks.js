import { useQuery } from '@tanstack/react-query'
import {
  getCatalogCourse,
  getOrder,
  getPreviewLesson,
  listCatalog,
  listOrders,
  quoteCart,
} from '@/api/endpoints/store'
import { useAuth, useMe } from '@/auth/authContext'
import { studentGet } from '@/features/student/session'
import { useCart, useCurrency } from './cart'

/** Content language: the student's preference when logged in, else the browser's. */
export function useContentLanguage() {
  const me = useMe()
  if (me?.preferences?.languageCode) return me.preferences.languageCode
  const browser = typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2) : undefined
  return browser || undefined
}

export function useCatalog(q) {
  const language = useContentLanguage()
  return useQuery({
    queryKey: ['catalog', language ?? null, q ?? ''],
    queryFn: () => listCatalog({ language, q: q || undefined }),
    staleTime: 60_000,
  })
}

/** @param {string} slug */
export function useCatalogCourse(slug) {
  const language = useContentLanguage()
  return useQuery({
    queryKey: ['catalog', 'course', slug, language ?? null],
    queryFn: () => getCatalogCourse(slug, language),
    staleTime: 60_000,
  })
}

/**
 * @param {string} slug
 * @param {string | null} lessonId
 */
export function usePreviewLesson(slug, lessonId) {
  const language = useContentLanguage()
  return useQuery({
    queryKey: ['catalog', 'preview', slug, lessonId, language ?? null],
    queryFn: () => getPreviewLesson(slug, lessonId, language),
    enabled: Boolean(lessonId),
    // Media links are signed and expire.
    staleTime: 0,
    gcTime: 60_000,
  })
}

/** The priced cart for the logged-in student (needs login: it checks their enrolments). */
export function useQuote() {
  const { status } = useAuth()
  const cart = useCart()
  const currency = useCurrency()
  const language = useContentLanguage()
  const body = {
    courseIds: cart.courseIds,
    currency,
    couponCode: cart.couponCode || undefined,
    language,
  }
  return useQuery({
    queryKey: ['quote', body],
    queryFn: () => quoteCart(body),
    enabled: status === 'authenticated' && cart.courseIds.length > 0,
    placeholderData: (previous) => previous,
  })
}

export function useOrders() {
  return useQuery({ queryKey: ['orders'], queryFn: listOrders })
}

/**
 * Polls while the payment is still being confirmed.
 * @param {string | null} id
 */
export function useOrder(id) {
  return useQuery({
    queryKey: ['orders', id],
    queryFn: () => getOrder(id),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      const tries = query.state.dataUpdateCount
      return (status === 'pending' || status === 'processing') && tries < 40 ? 3000 : false
    },
  })
}

/** Ids of the courses the logged-in student can already study (empty when logged out). */
export function useOwnedCourseIds() {
  const { status } = useAuth()
  const query = useQuery({
    queryKey: ['student', 'courses'],
    queryFn: () => studentGet('/api/app/courses'),
    enabled: status === 'authenticated',
  })
  const active = (query.data?.data ?? []).filter((c) => c.status === 'active')
  return new Set(active.map((c) => c.courseId))
}
