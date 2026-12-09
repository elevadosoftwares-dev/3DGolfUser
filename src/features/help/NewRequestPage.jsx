import { t } from '@/i18n'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { FormField, SubmitButton } from '@/components/form'
import { PageHeader } from '@/components/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useStudentCourses } from '@/features/student/hooks'
import { useCreateHelpRequest, useSupportContact } from './hooks'
import {
  CATEGORY_CHOICES,
  COURSE_TOPICS,
  DATA_REQUEST_CHOICES,
  draftFromParams,
  responseTimeText,
} from './support'

const NO_COURSE = '__none__'

/** Default subject for personal data requests, so students don't have to think of one. */
const DATA_SUBJECTS = {
  get export() {
    return t('Copy of my personal data')
  },
  get correction() {
    return t('Correct my details')
  },
  get deletion() {
    return t('Delete my account')
  },
}

/** `/help/new`: send a question to the support team. */
export function NewRequestPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const create = useCreateHelpRequest()
  const contact = useSupportContact().data
  const courses = useStudentCourses()
  const courseList = courses.data?.data ?? []
  const [draft, setDraft] = useState(() => {
    const d = draftFromParams(params)
    return { ...d, subject: d.dataRequest ? DATA_SUBJECTS[d.dataRequest] : d.subject }
  })
  const [errors, setErrors] = useState(/** @type {Record<string, string>} */ ({}))
  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }))
  const showCourse = COURSE_TOPICS.has(draft.category) && courseList.length > 0
  const isData = draft.category === 'data_request'

  const onSubmit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!draft.category) next.category = t('Choose a topic')
    if (isData && !draft.dataRequest) next.dataRequest = t('Choose what you need')
    if (draft.subject.trim().length < 3) next.subject = t('Write a short subject')
    if (!draft.message.trim()) next.message = t('Tell us how we can help')
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      const request = await create.mutateAsync({
        category: draft.category,
        ...(isData ? { dataRequest: draft.dataRequest } : {}),
        courseId: showCourse && draft.courseId ? draft.courseId : null,
        subject: draft.subject.trim(),
        message: draft.message.trim(),
      })
      toast.success(t('Request sent. We’ll email you when we reply.'))
      navigate(`/help/requests/${request.id}`, { replace: true })
    } catch (err) {
      const apiError = toApiError(err)
      if (apiError.sessionEnded) return
      const fieldErrors = {}
      for (const d of apiError.details) if (d.field) fieldErrors[d.field] = t(d.message)
      setErrors(Object.keys(fieldErrors).length ? fieldErrors : { form: t(apiError.message) })
    }
  }

  return (
    <>
      <Link
        to="/help"
        className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {t('Help & support')}
      </Link>
      <PageHeader
        title={t('Contact support')}
        description={
          contact?.responseTimeHours
            ? t('We usually reply {time}. You’ll get our answer by email and here in the app.', {
                time: responseTimeText(contact.responseTimeHours),
              })
            : t('You’ll get our answer by email and here in the app.')
        }
      />
      <form onSubmit={onSubmit} noValidate className="grid max-w-2xl gap-5">
        {errors.form && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{errors.form}</AlertDescription>
          </Alert>
        )}
        <FormField id="help-topic" label={t('What is it about?')} error={errors.category}>
          <Select
            value={draft.category}
            onValueChange={(v) =>
              setDraft((d) => ({
                ...d,
                category: v,
                dataRequest: v === 'data_request' ? d.dataRequest : '',
              }))
            }
          >
            <SelectTrigger
              id="help-topic"
              className="w-full sm:w-96"
              aria-invalid={errors.category ? true : undefined}
              aria-describedby={errors.category ? 'help-topic-error' : undefined}
            >
              <SelectValue placeholder={t('Choose a topic')} />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_CHOICES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        {isData && (
          <>
            <FormField id="help-data" label={t('What do you need?')} error={errors.dataRequest}>
              <Select
                value={draft.dataRequest}
                onValueChange={(v) =>
                  setDraft((d) => ({
                    ...d,
                    dataRequest: v,
                    // Fill in the subject unless the student wrote their own.
                    subject:
                      !d.subject || Object.values(DATA_SUBJECTS).includes(d.subject)
                        ? DATA_SUBJECTS[v]
                        : d.subject,
                  }))
                }
              >
                <SelectTrigger
                  id="help-data"
                  className="w-full sm:w-96"
                  aria-invalid={errors.dataRequest ? true : undefined}
                  aria-describedby={errors.dataRequest ? 'help-data-error' : undefined}
                >
                  <SelectValue placeholder={t('Choose one')} />
                </SelectTrigger>
                <SelectContent>
                  {DATA_REQUEST_CHOICES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <Alert>
              <ShieldCheck aria-hidden="true" />
              <AlertDescription>
                {draft.dataRequest === 'export'
                  ? t(
                      'You can also download your data straight away from Settings › Privacy. We answer data requests within one month.',
                    )
                  : draft.dataRequest === 'deletion'
                    ? t(
                        'We’ll remove your name, email, phone and photo and close your account. You’ll lose access to your courses and certificates can no longer be downloaded. Records we must keep (payments, certificates issued) are kept without your name. We answer within one month.',
                      )
                    : t(
                        'You can change your name, phone and email yourself in Settings › Profile. Tell us anything else that’s wrong. We answer data requests within one month.',
                      )}
              </AlertDescription>
            </Alert>
          </>
        )}

        {showCourse && (
          <FormField id="help-course" label={t('Which course?')} optional>
            <Select
              value={draft.courseId || NO_COURSE}
              onValueChange={(v) => set('courseId', v === NO_COURSE ? '' : v)}
            >
              <SelectTrigger id="help-course" className="w-full sm:w-96">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_COURSE}>{t('Not about one course')}</SelectItem>
                {courseList.map((c) => (
                  <SelectItem key={c.courseId} value={c.courseId}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        )}

        <FormField id="help-subject" label={t('Subject')} error={errors.subject}>
          <Input
            value={draft.subject}
            maxLength={200}
            onChange={(e) => set('subject', e.target.value)}
            placeholder={t('e.g. The lesson video won’t play')}
          />
        </FormField>
        <FormField
          id="help-message"
          label={t('Message')}
          error={errors.message}
          description={t(
            'Include anything that helps: what you did, what happened, and any error message.',
          )}
        >
          <Textarea
            rows={7}
            maxLength={10000}
            value={draft.message}
            onChange={(e) => set('message', e.target.value)}
          />
        </FormField>
        <div>
          <SubmitButton pending={create.isPending}>{t('Send request')}</SubmitButton>
        </div>
      </form>
    </>
  )
}
