import { t } from '@/i18n'
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  Clock,
  FileText,
  Mail,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { useMe } from '@/auth/authContext'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Skeleton } from '@/components/ui/skeleton'
import { Markdown } from '@/features/student/Markdown'
import { useFaqs, useHelpRequests, useSupportContact } from './hooks'
import { RequestList } from './HelpRequestsPage'
import { responseTimeText } from './support'

const POLICIES = [
  {
    slug: 'terms',
    get label() {
      return t('Terms and conditions')
    },
  },
  {
    slug: 'privacy-policy',
    get label() {
      return t('Privacy policy')
    },
  },
  {
    slug: 'refund-policy',
    get label() {
      return t('Refund policy')
    },
  },
]

/** @param {{ faq: import('@/api/endpoints/public').PublicFaq }} props */
function FaqItem({ faq }) {
  return (
    <Collapsible className="group rounded-lg border bg-card">
      <CollapsibleTrigger className="touch-target flex w-full items-center justify-between gap-3 p-4 text-left font-medium focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
        <span className="wrap-anywhere">{faq.question}</span>
        <ChevronDown
          className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180"
          aria-hidden="true"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-4 pb-4 text-sm">
        <Markdown>{faq.answer}</Markdown>
      </CollapsibleContent>
    </Collapsible>
  )
}

function SupportCard() {
  const me = useMe()
  const { data: contact, isPending } = useSupportContact()
  const subject = encodeURIComponent(t('Help with my 3D Golf account'))
  const body = encodeURIComponent(
    `${t('Hello,')}\n\n\n—\n${me?.firstName ?? ''} ${me?.lastName ?? ''}\n${me?.email ?? ''}`,
  )
  const linkClass =
    'touch-target inline-flex items-center gap-2 text-primary underline-offset-4 hover:underline'
  return (
    <section
      aria-labelledby="contact-title"
      className="grid gap-3 rounded-xl border bg-card p-4 sm:p-5"
    >
      <h2 id="contact-title" className="text-lg font-semibold">
        {t('Contact support')}
      </h2>
      <p className="text-sm text-muted-foreground">
        {t(
          'Can’t find an answer? Ask us about your account, courses, payments or certificates. You can also ask for a copy of your personal data or for your account to be deleted.',
        )}
      </p>
      <Button asChild className="justify-self-start">
        <Link to="/help/new">
          <MessageSquarePlus aria-hidden="true" /> {t('Send us a message')}
        </Link>
      </Button>
      {contact?.responseTimeHours ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="size-4" aria-hidden="true" />
          {t('We usually reply {time}.', { time: responseTimeText(contact.responseTimeHours) })}
        </p>
      ) : null}
      {isPending ? (
        <Skeleton className="h-12" />
      ) : contact?.email || contact?.phone ? (
        <div className="grid gap-1 border-t pt-3 text-sm">
          <span className="text-muted-foreground">{t('Or reach us directly:')}</span>
          <ul className="grid gap-1">
            {contact.email && (
              <li>
                <a
                  href={`mailto:${contact.email}?subject=${subject}&body=${body}`}
                  className={linkClass}
                >
                  <Mail className="size-4" aria-hidden="true" /> {contact.email}
                </a>
              </li>
            )}
            {contact.phone && (
              <li>
                <a href={`tel:${contact.phone.replace(/\s+/g, '')}`} className={linkClass}>
                  <Phone className="size-4" aria-hidden="true" /> {contact.phone}
                </a>
              </li>
            )}
          </ul>
          {contact.hours && <span className="text-muted-foreground">{contact.hours}</span>}
        </div>
      ) : null}
    </section>
  )
}

/** The student's open requests, if any. */
function MyRequests() {
  const { data } = useHelpRequests('active')
  const { data: resolved } = useHelpRequests('resolved')
  if (!data || (data.length === 0 && !resolved?.length)) return null
  return (
    <section aria-labelledby="requests-title" className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="requests-title" className="text-lg font-semibold">
          {t('My help requests')}
        </h2>
        <Link
          to="/help/requests"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          {t('See all')}
        </Link>
      </div>
      {data.length === 0 ? (
        <p className="rounded-lg border bg-card p-3 text-sm text-muted-foreground">
          {t('You have no open requests.')}
        </p>
      ) : (
        <RequestList requests={data.slice(0, 3)} />
      )}
    </section>
  )
}

/** `/help`: FAQs, support contact and policies. */
export function HelpPage() {
  const faqs = useFaqs()
  return (
    <>
      <PageHeader
        title={t('Help & support')}
        description={t('Answers to common questions and how to reach us.')}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="grid gap-6">
          <MyRequests />
          <section aria-labelledby="faq-title" className="grid gap-3">
            <h2 id="faq-title" className="text-lg font-semibold">
              {t('Frequently asked questions')}
            </h2>
            {faqs.isPending ? (
              <div className="grid gap-2" aria-busy="true">
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </div>
            ) : faqs.isError ? (
              <ErrorState
                error={faqs.error}
                onRetry={() => faqs.refetch()}
                title={t('Could not load FAQs')}
              />
            ) : faqs.data.length === 0 ? (
              <div className="rounded-xl border bg-card">
                <EmptyState
                  title={t('No FAQs yet')}
                  description={t('Contact support with any questions.')}
                />
              </div>
            ) : (
              <div className="grid gap-2">
                {faqs.data.map((faq) => (
                  <FaqItem key={faq.id} faq={faq} />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="grid gap-4">
          <SupportCard />
          <section
            aria-labelledby="policies-title"
            className="grid gap-3 rounded-xl border bg-card p-4 sm:p-5"
          >
            <h2 id="policies-title" className="text-lg font-semibold">
              {t('Policies')}
            </h2>
            <ul className="grid gap-1 text-sm">
              {POLICIES.map((p) => (
                <li key={p.slug}>
                  <Link
                    to={`/legal/${p.slug}`}
                    className="touch-target inline-flex items-center gap-2 text-primary underline-offset-4 hover:underline"
                  >
                    <FileText className="size-4" aria-hidden="true" /> {p.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/verify"
                  className="touch-target inline-flex items-center gap-2 text-primary underline-offset-4 hover:underline"
                >
                  <ShieldCheck className="size-4" aria-hidden="true" /> {t('Verify a certificate')}
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
