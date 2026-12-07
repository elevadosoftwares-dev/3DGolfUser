import { useQuery } from '@tanstack/react-query'
import { getPublicPage, listFaqs } from '@/api/endpoints/public'
import { useContentLanguage } from '@/features/store/hooks'

/** FAQs in the student's language (falls back to the default language). */
export function useFaqs() {
  const language = useContentLanguage()
  return useQuery({
    queryKey: ['public', 'faqs', language ?? null],
    queryFn: () => listFaqs(language),
    staleTime: 5 * 60_000,
  })
}

/**
 * A published content page (terms, privacy-policy, refund-policy…).
 * @param {string} slug
 * @param {string} [language]
 */
export function usePublicPage(slug, language) {
  return useQuery({
    queryKey: ['public', 'page', slug, language ?? null],
    queryFn: () => getPublicPage(slug, language),
    staleTime: 5 * 60_000,
  })
}

/** Support contact details configured for this deployment. */
export const SUPPORT = {
  email: import.meta.env.VITE_SUPPORT_EMAIL || '',
  phone: import.meta.env.VITE_SUPPORT_PHONE || '',
}
