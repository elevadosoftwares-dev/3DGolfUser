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
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useUpdatePreferences } from '@/features/account/hooks'
import { toApiError } from '@/api/errors'
import { cn } from '@/lib/utils'
import { t, UI_LANGUAGES } from './index'
import { setVisitorLanguage, useUiLanguage } from './language'

/**
 * Icon button that switches the app between English and Tamil. For a logged-in student it
 * saves the language in their account (so course content follows too); for a visitor it
 * is remembered in this browser.
 * @param {{ className?: string, align?: 'start' | 'center' | 'end', side?: 'top' | 'bottom' | 'left' | 'right' }} props
 */
export function LanguageToggle({ className, align = 'end', side = 'bottom' }) {
  const { status } = useAuth()
  const code = useUiLanguage()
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

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(className)}
          aria-label={t('Language: {language}. Change language', {
            language: UI_LANGUAGES[code],
          })}
          disabled={update.isPending}
        >
          <Languages aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-40">
        <DropdownMenuLabel>{t('Language')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={code} onValueChange={choose}>
          {Object.entries(UI_LANGUAGES).map(([value, name]) => (
            <DropdownMenuRadioItem key={value} value={value} lang={value}>
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
