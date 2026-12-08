import { Languages } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/auth/authContext'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLanguages, useUpdatePreferences } from '@/features/account/hooks'
import { toApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import { getLanguage, t } from './index'
import { setVisitorLanguage } from './language'

/**
 * Switching the app's language: every active language in the admin's language list, shown
 * by its own name. For a logged-in student it saves the language in their account (so
 * course content follows too); for a visitor it is remembered in this browser.
 */
function useLanguageSwitch() {
  const { status } = useAuth()
  const { data: languages } = useLanguages()
  // The language on screen (stays on the previous one while a new one loads).
  const code = getLanguage()
  const update = useUpdatePreferences()

  const choose = (next) => {
    if (next === code) return
    // Visitors' choice is also the starting language when they register.
    setVisitorLanguage(next)
    if (status === 'authenticated') {
      update.mutate(
        { languageCode: next },
        { onError: (error) => toast.error(t(toApiError(error).message)) },
      )
    }
  }
  // Nothing to switch between with fewer than two languages.
  const available = Boolean(languages && languages.length > 1)
  return { languages: languages ?? [], code, choose, available, pending: update.isPending }
}

/**
 * "Language" entry with a submenu, for use inside another dropdown menu (the account menu).
 * Hidden when there is only one language.
 */
export function LanguageMenuSub() {
  const { languages, code, choose, available, pending } = useLanguageSwitch()
  if (!available) return null
  const current = languages.find((l) => l.code === code)
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={pending}>
        <Languages aria-hidden="true" />
        <span className="flex-1">{t('Language')}</span>
        <span className="text-xs text-muted-foreground" lang={code}>
          {current?.nativeName ?? code}
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-44">
        <DropdownMenuRadioGroup value={code} onValueChange={choose}>
          {languages.map((l) => (
            <DropdownMenuRadioItem key={l.code} value={l.code} lang={l.code}>
              {l.nativeName}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

/**
 * Icon button that switches the app's language (page headers).
 * @param {{ className?: string, align?: 'start' | 'center' | 'end', side?: 'top' | 'bottom' | 'left' | 'right' }} props
 */
export function LanguageToggle({ className, align = 'end', side = 'bottom' }) {
  const { languages, code, choose, available, pending } = useLanguageSwitch()
  if (!available) return null
  const current = languages.find((l) => l.code === code)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(className)}
          aria-label={t('Language: {language}. Change language', {
            language: current?.nativeName ?? code,
          })}
          disabled={pending}
        >
          <Languages aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-44">
        <DropdownMenuLabel>{t('Language')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={code} onValueChange={choose}>
          {languages.map((l) => (
            <DropdownMenuRadioItem key={l.code} value={l.code} lang={l.code}>
              {l.nativeName}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
