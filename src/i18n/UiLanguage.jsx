import { Fragment, useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAppTexts, readCachedAppTexts } from './dictionaries'
import { registerDictionary, setLanguage, SOURCE_LANGUAGE } from './index'
import { useUiLanguage } from './language'

const APP_TEXTS_KEY = 'app-texts'

/**
 * Shows its children in the current language. Changing language remounts them, so every
 * `t()` call (inside components or helpers) uses the new language, and reloads data from
 * the API, which sends course content in the student's language.
 *
 * The language's text is loaded from the API first (a copy saved in the browser is used
 * meanwhile); until it arrives the previous language stays on screen. If it can't be
 * loaded, the app is shown in English.
 * @param {{ children: import('react').ReactNode }} props
 */
export function UiLanguage({ children }) {
  const wanted = useUiLanguage()
  const queryClient = useQueryClient()
  const needsTexts = wanted !== SOURCE_LANGUAGE
  const texts = useQuery({
    queryKey: [APP_TEXTS_KEY, wanted],
    queryFn: () => fetchAppTexts(wanted),
    enabled: needsTexts,
    initialData: () => (needsTexts ? readCachedAppTexts(wanted) : undefined),
    // A saved copy is shown at once but always refreshed.
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    retry: 1,
  })
  if (needsTexts && texts.data) registerDictionary(wanted, texts.data)

  const ready = !needsTexts || texts.data !== undefined || texts.isError
  const next = ready ? (needsTexts && !texts.data ? SOURCE_LANGUAGE : wanted) : null
  const [lastShown, setLastShown] = useState(next ?? SOURCE_LANGUAGE)
  if (next && next !== lastShown) setLastShown(next)
  const code = next ?? lastShown
  setLanguage(code)

  const previous = useRef(code)
  useEffect(() => {
    if (previous.current === code) return
    previous.current = code
    queryClient.invalidateQueries({
      predicate: (q) => q.queryKey[0] !== 'me' && q.queryKey[0] !== APP_TEXTS_KEY,
    })
  }, [code, queryClient])

  return <Fragment key={code}>{children}</Fragment>
}
