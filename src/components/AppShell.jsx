import { t, tn } from '@/i18n'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Award,
  BookOpen,
  ChevronsUpDown,
  CircleHelp,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  ShoppingCart,
  UserCircle,
} from 'lucide-react'
import { useAuth, useMe } from '@/auth/authContext'
import { Logo } from '@/components/Logo'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { LanguageWelcomeDialog } from '@/features/account/LanguageWelcomeDialog'
import { useUnreadReplies } from '@/features/help/hooks'
import { CartLink } from '@/features/store/components'
import { cn } from '@/lib/utils'
import { useCart } from '@/features/store/cart'
import { LanguageMenuSub, LanguageToggle } from '@/i18n/LanguageToggle'
import { ThemeMenuSub, ThemeToggle } from '@/theme/ThemeToggle'

/** Ghost icon buttons placed on the (always dark) sidebar. */
const SIDEBAR_ICON_BUTTON =
  'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring/60 dark:hover:bg-sidebar-accent'

const NAV_ITEMS = [
  {
    to: '/',
    get label() {
      return t('Dashboard')
    },
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/courses',
    get label() {
      return t('My courses')
    },
    icon: BookOpen,
  },
  {
    to: '/certificates',
    get label() {
      return t('Certificates')
    },
    icon: Award,
  },
  {
    to: '/explore',
    get label() {
      return t('Explore courses')
    },
    icon: Compass,
  },
  {
    to: '/cart',
    get label() {
      return t('Cart')
    },
    icon: ShoppingCart,
  },
  {
    to: '/orders',
    get label() {
      return t('Orders')
    },
    icon: Receipt,
  },
  {
    to: '/account',
    get label() {
      return t('Settings')
    },
    icon: Settings,
  },
  {
    to: '/help',
    get label() {
      return t('Help & support')
    },
    icon: CircleHelp,
  },
]

/** @param {{ onNavigate?: () => void }} props */
function SidebarNav({ onNavigate }) {
  // Replies from the support team the student hasn't opened yet.
  const unread = useUnreadReplies()
  const inCart = useCart().courseIds.length
  // Small count bubble next to a menu item.
  const counts = {
    '/help': unread > 0 && {
      value: unread,
      label: tn(unread, '{count} new reply', '{count} new replies'),
    },
    '/cart': inCart > 0 && {
      value: inCart,
      label: tn(inCart, '{count} course', '{count} courses'),
    },
  }
  return (
    <nav aria-label={t('Main')} className="grid gap-1 px-3">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              'focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/60 focus-visible:outline-none',
              isActive && 'bg-sidebar-accent text-sidebar-accent-foreground',
            )
          }
        >
          <Icon className="size-4" aria-hidden="true" />
          <span className="flex-1">{label}</span>
          {counts[to] && (
            <span
              className="min-w-5 rounded-full bg-sidebar-primary px-1.5 text-center text-xs font-semibold text-sidebar-primary-foreground tabular-nums"
              aria-label={counts[to].label}
            >
              {counts[to].value}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function initials(me) {
  return `${me?.firstName?.[0] ?? ''}${me?.lastName?.[0] ?? ''}`.toUpperCase() || '?'
}

/** The student's name, with Settings and Log out. */
function UserMenu({ onNavigate }) {
  const me = useMe()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-auto min-w-0 flex-1 justify-start gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5 text-left text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-sidebar-ring/60 dark:hover:bg-sidebar-accent"
          aria-label={t('Account menu for {firstName} {lastName}', {
            firstName: me?.firstName,
            lastName: me?.lastName,
          })}
        >
          <Avatar className="size-9 shrink-0" aria-hidden="true">
            {me?.avatarUrl && <AvatarImage src={me.avatarUrl} alt="" />}
            <AvatarFallback className="bg-sidebar-primary font-heading text-sm font-semibold text-sidebar-primary-foreground">
              {initials(me)}
            </AvatarFallback>
          </Avatar>
          <span className="grid min-w-0 flex-1">
            <span className="truncate font-medium">
              {me?.firstName} {me?.lastName}
            </span>
            <span className="truncate text-xs text-sidebar-muted-foreground">{me?.email}</span>
          </span>
          <ChevronsUpDown className="size-4 text-sidebar-muted-foreground" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-64">
        <DropdownMenuLabel className="grid font-normal">
          <span className="truncate font-medium">
            {me?.firstName} {me?.lastName}
          </span>
          <span className="truncate text-xs text-muted-foreground">{me?.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            onNavigate?.()
            navigate('/account')
          }}
        >
          <UserCircle aria-hidden="true" /> {t('Profile & settings')}
        </DropdownMenuItem>
        <LanguageMenuSub />
        <ThemeMenuSub />
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleLogout} disabled={loggingOut}>
          <LogOut aria-hidden="true" /> {loggingOut ? t('Logging out…') : t('Log out')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** @param {{ onNavigate?: () => void }} props */
function SidebarContents({ onNavigate }) {
  return (
    <div className="flex h-full flex-col gap-6 py-4">
      <div className="px-6">
        <Logo />
      </div>
      <div className="flex-1 overflow-y-auto">
        <SidebarNav onNavigate={onNavigate} />
      </div>
      {/* Cart is in the menu above; language and theme are in the account menu. */}
      <div className="flex border-t border-sidebar-border px-3 pt-3">
        <UserMenu onNavigate={onNavigate} />
      </div>
    </div>
  )
}

/** Sidebar layout for logged-in pages. The sidebar becomes a drawer below the `lg` breakpoint. */
export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('Skip to content')}
      </a>

      <aside className="hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContents />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">{t('Navigation')}</SheetTitle>
          <SheetDescription className="sr-only">{t('Main menu and account')}</SheetDescription>
          <SidebarContents onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 text-sidebar-foreground lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            className={SIDEBAR_ICON_BUTTON}
            onClick={() => setMobileOpen(true)}
            aria-label={t('Open navigation')}
            aria-expanded={mobileOpen}
          >
            <Menu aria-hidden="true" />
          </Button>
          {/* No room for the "Student" badge beside three icons on small phones. */}
          <Logo className="min-w-0" labelClassName="hidden min-[440px]:inline" />
          <CartLink className={cn('ml-auto', SIDEBAR_ICON_BUTTON)} />
          <LanguageToggle className={SIDEBAR_ICON_BUTTON} />
          <ThemeToggle className={SIDEBAR_ICON_BUTTON} />
        </header>
        <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
      <LanguageWelcomeDialog />
    </div>
  )
}
