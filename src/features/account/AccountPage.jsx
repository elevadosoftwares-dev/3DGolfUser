import { t } from '@/i18n'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PreferencesTab } from './PreferencesTab'
import { PrivacyTab } from './PrivacyTab'
import { ProfileTab } from './ProfileTab'
import { SecurityTab } from './SecurityTab'
import { SessionsTab } from './SessionsTab'

const TABS = [
  {
    value: 'profile',
    get label() {
      return t('Profile')
    },
    Component: ProfileTab,
  },
  {
    value: 'security',
    get label() {
      return t('Security')
    },
    Component: SecurityTab,
  },
  {
    value: 'preferences',
    get label() {
      return t('Preferences')
    },
    Component: PreferencesTab,
  },
  {
    value: 'sessions',
    get label() {
      return t('Devices')
    },
    Component: SessionsTab,
  },
  {
    value: 'privacy',
    get label() {
      return t('Privacy')
    },
    Component: PrivacyTab,
  },
]

/** `/account`: the student's own settings. The tab is kept in `?tab=`. */
export function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('tab')
  const tab = TABS.some((t) => t.value === requested) ? requested : 'profile'

  return (
    <>
      <PageHeader
        title={t('Settings')}
        description={t('Your profile, password, language, notifications, devices and privacy.')}
      />
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setSearchParams(value === 'profile' ? {} : { tab: value }, { replace: true })
        }
      >
        {/* Grid on phones, one row from `sm` up. */}
        <TabsList className="mb-4 grid w-full grid-cols-3 gap-1 group-data-[orientation=horizontal]/tabs:h-auto sm:inline-flex sm:w-fit sm:gap-0">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="h-8">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ value, Component }) => (
          <TabsContent key={value} value={value}>
            <Component />
          </TabsContent>
        ))}
      </Tabs>
    </>
  )
}
