import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getPublicPage, listFaqs } from '@/api/endpoints/public'
import {
  createHelpRequest,
  getHelpRequest,
  getSupportContact,
  listHelpRequests,
  replyToHelpRequest,
  resolveHelpRequest,
} from '@/api/endpoints/support'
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

/** How to reach the team (managed in the admin). */
export function useSupportContact() {
  return useQuery({
    queryKey: ['public', 'support'],
    queryFn: getSupportContact,
    staleTime: 5 * 60_000,
  })
}

const REQUESTS_KEY = ['help-requests']

/** @param {'active' | 'resolved' | undefined} [status] */
export function useHelpRequests(status) {
  return useQuery({
    queryKey: [...REQUESTS_KEY, 'list', status ?? 'all'],
    queryFn: () => listHelpRequests(status ? { status } : undefined),
    refetchInterval: 2 * 60_000,
  })
}

/** How many requests have a reply the student hasn't read (menu badge). */
export function useUnreadReplies() {
  const { data } = useHelpRequests('active')
  return data?.filter((r) => r.hasNewReply).length ?? 0
}

/** @param {string} id */
export function useHelpRequest(id) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: [...REQUESTS_KEY, 'detail', id],
    queryFn: async () => {
      const request = await getHelpRequest(id)
      // Opening it marks replies as read: refresh the lists and the menu badge.
      queryClient.invalidateQueries({ queryKey: [...REQUESTS_KEY, 'list'] })
      return request
    },
  })
}

function useRequestChanged() {
  const queryClient = useQueryClient()
  return (request) => {
    queryClient.setQueryData([...REQUESTS_KEY, 'detail', request.id], request)
    queryClient.invalidateQueries({ queryKey: [...REQUESTS_KEY, 'list'] })
  }
}

export function useCreateHelpRequest() {
  const onSuccess = useRequestChanged()
  return useMutation({ mutationFn: createHelpRequest, onSuccess })
}

/** @param {string} id */
export function useReplyToHelpRequest(id) {
  const onSuccess = useRequestChanged()
  return useMutation({ mutationFn: (message) => replyToHelpRequest(id, message), onSuccess })
}

/** @param {string} id */
export function useResolveHelpRequest(id) {
  const onSuccess = useRequestChanged()
  return useMutation({ mutationFn: () => resolveHelpRequest(id), onSuccess })
}
