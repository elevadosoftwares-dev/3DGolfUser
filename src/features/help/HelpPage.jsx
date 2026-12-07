import { t } from '@/i18n'
import { Link } from 'react-router-dom'
import { ChevronDown, FileText, Mail, Phone, ShieldCheck } from 'lucide-react'
import { useMe } from '@/auth/authContext'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Skeleton } from '@/components/ui/skeleton'
import { Markdown } from '@/features/student/Markdown'
import { SUPPORT, useFaqs } from './hooks'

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
  const subject = encodeURIComponent('Help with my 3D Golf account')
  const body = encodeURIComponent(
    `Hello,\n\n[Describe your question here]\n\n—\nName: ${me?.firstName ?? ''} ${me?.lastName ?? ''}\nAccount email: ${me?.email ?? ''}`,
  )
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
          'Can’t find an answer? Get in touch about your account, courses, payments or certificates. You can also ask us to export or delete your personal data.',
        )}
      </p>
      {SUPPORT.email || SUPPORT.phone ? (
        <ul className="grid gap-2 text-sm">
          {SUPPORT.email && (
            <li>
              <a
                href={`mailto:${SUPPORT.email}?subject=${subject}&body=${body}`}
                className="touch-target inline-flex items-center gap-2 text-primary underline-offset-4 hover:underline"
              >
                <Mail className="size-4" aria-hidden="true" /> {SUPPORT.email}
              </a>
            </li>
          )}
          {SUPPORT.phone && (
            <li>
              <a
                href={`tel:${SUPPORT.phone.replace(/\s+/g, '')}`}
                className="touch-target inline-flex items-center gap-2 text-primary underline-offset-4 hover:underline"
              >
                <Phone className="size-4" aria-hidden="true" /> {SUPPORT.phone}
              </a>
            </li>
          )}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t('Support contact details are coming soon.')}
        </p>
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
