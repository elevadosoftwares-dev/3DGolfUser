import { t } from '@/i18n'
import { Monitor, Moon, Sun } from 'lucide-react'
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
import { cn } from '@/lib/utils'
import { useTheme } from './themeContext'

const OPTIONS = [
  {
    value: 'light',
    get label() {
      return t('Light')
    },
    icon: Sun,
  },
  {
    value: 'dark',
    get label() {
      return t('Dark')
    },
    icon: Moon,
  },
  {
    value: 'system',
    get label() {
      return t('System')
    },
    icon: Monitor,
  },
]

/**
 * "Theme" entry with a Light / Dark / System submenu, for use inside another dropdown menu
 * (the account menu).
 */
export function ThemeMenuSub() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const Icon = resolvedTheme === 'dark' ? Moon : Sun
  const current = OPTIONS.find((o) => o.value === theme)?.label ?? ''
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Icon aria-hidden="true" />
        <span className="flex-1">{t('Theme')}</span>
        <span className="text-xs text-muted-foreground">{current}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-40">
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {OPTIONS.map(({ value, label, icon: OptionIcon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <OptionIcon aria-hidden="true" /> {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

/**
 * Icon button that opens a Light / Dark / System menu.
 * @param {{ className?: string, align?: 'start' | 'center' | 'end', side?: 'top' | 'bottom' | 'left' | 'right' }} props
 */
export function ThemeToggle({ className, align = 'end', side = 'bottom' }) {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const Icon = resolvedTheme === 'dark' ? Moon : Sun
  const current = OPTIONS.find((o) => o.value === theme)?.label ?? ''

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(className)}
          aria-label={t('Theme: {current}. Change theme', { current: current })}
        >
          <Icon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-40">
        <DropdownMenuLabel>{t('Theme')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {OPTIONS.map(({ value, label, icon: OptionIcon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <OptionIcon aria-hidden="true" /> {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
