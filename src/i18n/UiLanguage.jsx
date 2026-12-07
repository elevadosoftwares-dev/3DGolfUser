import { Fragment, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { setLanguage } from './index'
import { useUiLanguage } from './language'

/**
 * Shows its children in the current language. Changing language remounts them, so every
 * `t()` call (inside components or helpers) uses the new language, and reloads data from
 * the API, which sends course content in the student's language.
 * @param {{ children: import('react').ReactNode }} props
 */
export function UiLanguage({ children }) {
  const code = useUiLanguage()
  const queryClient = useQueryClient()
  const previous = useRef(code)
  setLanguage(code)

  useEffect(() => {
    if (previous.current === code) return
    previous.current = code
    queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
  }, [code, queryClient])

  return <Fragment key={code}>{children}</Fragment>
}
