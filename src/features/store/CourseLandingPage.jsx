import { displayLocale, t } from '@/i18n'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Award,
  BookOpen,
  CalendarClock,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Globe,
  PlayCircle,
  ShoppingCart,
  Type,
  Video,
} from 'lucide-react'
import { ErrorState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { Markdown } from '@/features/student/Markdown'
import { PROTECTED_VIDEO } from '@/features/student/learn'
import { cartActions, priceIn, useCart, useCurrency } from './cart'
import { CoverFallback, CurrencySelect, PriceTag } from './components'
import { formatAccess, formatDuration } from './format'
import { useCatalogCourse, useOwnedCourseIds, usePreviewLesson } from './hooks'

const TYPE_ICON = { video: Video, document: FileText, text: Type }

/** "en" → "English" in the browser's language. */
function displayLanguage(code) {
  try {
    return (
      new Intl.DisplayNames(displayLocale(), { type: 'language' }).of(
        code,
      ) ?? code
    )
  } catch {
    return code.toUpperCase()
  }
}

/** A free preview lesson, shown in a dialog with the other previews to switch to. */
function PreviewDialog({ slug, courseTitle, lessonId, onLessonChange, onClose }) {
  const query = usePreviewLesson(slug, lessonId)
  const data = query.data
  const lesson = data?.lesson

  return (
    <Dialog open={Boolean(lessonId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogDescription>
            {t('Course preview · {courseTitle}', { courseTitle: courseTitle })}
          </DialogDescription>
          <DialogTitle className="wrap-anywhere">{lesson?.title ?? t('Loading…')}</DialogTitle>
        </DialogHeader>
        {query.isPending ? (
          <Skeleton className="aspect-video w-full" />
        ) : query.isError ? (
          <ErrorState
            error={query.error}
            onRetry={() => query.refetch()}
            title={t('Couldn’t load the preview')}
          />
        ) : (
          <div className="grid gap-4">
            {lesson.type === 'video' && lesson.video && (
              <video
                {...PROTECTED_VIDEO}
                key={lesson.id}
                controls
                autoPlay
                playsInline
                preload="metadata"
                crossOrigin={lesson.captions.length ? 'anonymous' : undefined}
                className="aspect-video w-full rounded-lg bg-black"
              >
                <source src={lesson.video.url} type={lesson.video.mimeType} />
                {lesson.captions.map((c) => (
                  <track
                    key={c.languageCode}
                    kind="captions"
                    src={c.asset.url}
                    srcLang={c.languageCode}
                    label={c.languageCode.toUpperCase()}
                  />
                ))}
              </video>
            )}
            {lesson.type === 'document' && lesson.document && (
              <Button asChild variant="outline" className="w-full sm:w-fit">
                <a href={lesson.document.url} target="_blank" rel="noopener noreferrer">
                  <FileText aria-hidden="true" /> {t('Open the PDF')}{' '}
                  <ExternalLink aria-hidden="true" />
                  <span className="sr-only">{t('(opens in a new tab)')}</span>
                </a>
              </Button>
            )}
            <Markdown className="text-muted-foreground">{lesson.summary}</Markdown>
            {lesson.body && (
              <article className="rounded-lg border bg-card p-4">
                <Markdown>{lesson.body}</Markdown>
              </article>
            )}
            {lesson.resources.length > 0 && (
              <ul className="grid gap-2">
                {lesson.resources.map((r) => (
                  <li key={r.id}>
                    <a
                      href={r.asset.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-11 items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm hover:bg-accent/50"
                    >
                      <Download className="size-4 text-primary" aria-hidden="true" /> {r.title}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {data.previews.length > 1 && (
              <section aria-labelledby="more-previews" className="grid gap-2 border-t pt-4">
                <h3 id="more-previews" className="text-sm font-semibold">
                  {t('Free sample lessons')}
                </h3>
                <ul className="grid gap-1">
                  {data.previews.map((p) => {
                    const Icon = TYPE_ICON[p.type] ?? PlayCircle
                    const current = p.id === lesson.id
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => onLessonChange(p.id)}
                          aria-current={current ? 'true' : undefined}
                          className={cn(
                            'flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-accent',
                            current && 'bg-accent font-medium',
                          )}
                        >
                          <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                          <span className="wrap-anywhere">{p.title}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** The purchase card: price, add to cart / buy now, and what the course includes. */
function PurchaseCard({ course, owned, firstPreview, onPreview }) {
  const navigate = useNavigate()
  const { courseIds } = useCart()
  const currency = useCurrency()
  const inCart = courseIds.includes(course.id)
  const price = priceIn(course, currency)
  const duration = formatDuration(course.stats.estimatedMinutes)

  const includes = [
    duration && { icon: Clock, text: `${duration} of content` },
    {
      icon: BookOpen,
      text: t('{lessonCount} lessons in {moduleCount} sections', {
        lessonCount: course.stats.lessonCount,
        moduleCount: course.stats.moduleCount,
      }),
    },
    course.stats.videoCount > 0 && { icon: Video, text: `${course.stats.videoCount} videos` },
    course.stats.documentCount > 0 && {
      icon: FileText,
      text: t('{documentCount} PDF lessons', { documentCount: course.stats.documentCount }),
    },
    course.stats.resourceCount > 0 && {
      icon: Download,
      text: t('{resourceCount} downloadable resources', {
        resourceCount: course.stats.resourceCount,
      }),
    },
    { icon: CalendarClock, text: formatAccess(course.accessDurationDays) },
    course.certificate && {
      icon: Award,
      text: `Certificate: ${course.certificate.credentialName}`,
    },
  ].filter(Boolean)

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <button
        type="button"
        disabled={!firstPreview}
        onClick={() => firstPreview && onPreview(firstPreview)}
        className="group relative block w-full disabled:cursor-default"
        aria-label={firstPreview ? t('Preview this course') : undefined}
      >
        {course.coverImage?.url ? (
          <img src={course.coverImage.url} alt="" className="aspect-video w-full object-cover" />
        ) : (
          <CoverFallback className="aspect-video w-full" />
        )}
        {firstPreview && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pt-8 pb-3 text-center text-sm font-semibold text-white group-hover:underline">
            {t('Preview this course')}
          </span>
        )}
      </button>
      <div className="grid gap-4 p-5">
        {owned ? (
          <>
            <p className="font-medium">{t('You’re enrolled in this course.')}</p>
            <Button asChild size="lg">
              <Link to={`/courses/${course.id}`}>{t('Go to course')}</Link>
            </Button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <PriceTag course={course} className="text-3xl" />
              <CurrencySelect id="course-currency" />
            </div>
            {price ? (
              <div className="grid gap-2">
                {inCart ? (
                  <Button asChild size="lg">
                    <Link to="/cart">
                      <ShoppingCart aria-hidden="true" /> {t('Go to cart')}
                    </Link>
                  </Button>
                ) : (
                  <Button size="lg" onClick={() => cartActions.add(course.id)}>
                    <ShoppingCart aria-hidden="true" /> {t('Add to cart')}
                  </Button>
                )}
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    cartActions.add(course.id)
                    navigate('/cart')
                  }}
                >
                  {t('Buy now')}
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t('This course isn’t sold in {currency}. Choose another currency.', {
                  currency: currency,
                })}
              </p>
            )}
          </>
        )}
        <div className="grid gap-2">
          <h2 className="text-sm font-semibold">{t('This course includes')}</h2>
          <ul className="grid gap-1.5 text-sm">
            {includes.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-2">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/** Curriculum accordion with the free preview lessons playable. */
function Curriculum({ course, onPreview }) {
  const [open, setOpen] = useState(() => new Set(course.modules.slice(0, 1).map((m) => m.id)))
  const allOpen = open.size === course.modules.length
  const duration = formatDuration(course.stats.estimatedMinutes)

  return (
    <section aria-labelledby="curriculum" className="grid gap-3">
      <h2 id="curriculum" className="text-xl font-semibold">
        {t('Course content')}
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {t('{moduleCount} sections · {lessonCount} lessons', {
            moduleCount: course.stats.moduleCount,
            lessonCount: course.stats.lessonCount,
          })}
          {duration ? t(' · {duration} total', { duration }) : ''}
        </span>
        <Button
          variant="link"
          className="h-auto p-0"
          onClick={() => setOpen(allOpen ? new Set() : new Set(course.modules.map((m) => m.id)))}
        >
          {allOpen ? t('Collapse all sections') : t('Expand all sections')}
        </Button>
      </div>
      <div className="divide-y overflow-hidden rounded-xl border">
        {course.modules.map((m) => {
          const minutes = m.lessons.reduce((s, l) => s + (l.estimatedMinutes ?? 0), 0)
          const isOpen = open.has(m.id)
          return (
            <Collapsible
              key={m.id}
              open={isOpen}
              onOpenChange={(v) =>
                setOpen((prev) => {
                  const next = new Set(prev)
                  if (v) next.add(m.id)
                  else next.delete(m.id)
                  return next
                })
              }
            >
              <CollapsibleTrigger className="flex min-h-12 w-full items-center gap-3 bg-muted/50 px-4 py-3 text-left hover:bg-muted">
                <ChevronDown
                  className={cn('size-4 shrink-0 transition-transform', isOpen && 'rotate-180')}
                  aria-hidden="true"
                />
                <span className="flex-1 font-medium wrap-anywhere">{m.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {t('{length} lessons', { length: m.lessons.length })}
                  {minutes ? ` · ${formatDuration(minutes)}` : ''}
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul className="grid gap-1 px-4 py-3">
                  {m.lessons.map((l) => {
                    const Icon = TYPE_ICON[l.type] ?? PlayCircle
                    return (
                      <li key={l.id} className="flex min-h-9 items-center gap-3 text-sm">
                        <Icon
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        {l.isPreview ? (
                          <button
                            type="button"
                            onClick={() => onPreview(l.id)}
                            className="flex-1 text-left text-primary underline-offset-4 hover:underline wrap-anywhere"
                          >
                            {l.title}
                          </button>
                        ) : (
                          <span className="flex-1 wrap-anywhere">{l.title}</span>
                        )}
                        {l.isPreview && (
                          <button
                            type="button"
                            onClick={() => onPreview(l.id)}
                            className="shrink-0 text-xs font-medium text-primary hover:underline"
                            aria-label={t('Preview {title}', { title: l.title })}
                          >
                            {t('Preview')}
                          </button>
                        )}
                        {l.estimatedMinutes && (
                          <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                            {t('{estimatedMinutes} min', { estimatedMinutes: l.estimatedMinutes })}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </CollapsibleContent>
            </Collapsible>
          )
        })}
      </div>
    </section>
  )
}

/** A course's sales page (`/explore/:slug`). */
export function CourseLandingPage() {
  const { slug } = useParams()
  const query = useCatalogCourse(slug)
  const owned = useOwnedCourseIds()
  const [previewId, setPreviewId] = useState(/** @type {string | null} */ (null))

  if (query.isPending) {
    return (
      <div className="grid gap-6" aria-busy="true">
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <div className="grid gap-4">
        <ErrorState
          error={query.error}
          onRetry={() => query.refetch()}
          title={t('Couldn’t load this course')}
        />
        <Button asChild variant="outline" className="mx-auto w-fit">
          <Link to="/explore">{t('Browse all courses')}</Link>
        </Button>
      </div>
    )
  }

  const course = query.data
  const firstPreview = course.modules.flatMap((m) => m.lessons).find((l) => l.isPreview)?.id ?? null

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <header className="grid gap-3 rounded-xl bg-sidebar p-6 text-sidebar-foreground md:p-8">
        <nav aria-label={t('Breadcrumb')} className="text-sm">
          <Link to="/explore" className="text-sidebar-primary hover:underline">
            {t('Explore courses')}
          </Link>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere md:text-3xl">
          {course.title}
        </h1>
        {course.summary && (
          <p className="text-base text-sidebar-foreground/85 md:text-lg">{course.summary}</p>
        )}
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-sidebar-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Globe className="size-4" aria-hidden="true" /> {displayLanguage(course.languageCode)}
          </span>
          {course.certificate && (
            <span className="inline-flex items-center gap-1">
              <Award className="size-4" aria-hidden="true" /> {t('Certificate on completion')}
            </span>
          )}
          {course.publishedAt && (
            <span>
              {t('Last updated')}{' '}
              {new Date(course.publishedAt).toLocaleDateString(
                displayLocale(),
                {
                  month: 'long',
                  year: 'numeric',
                },
              )}
            </span>
          )}
        </p>
      </header>

      <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <PurchaseCard
          course={course}
          owned={owned.has(course.id)}
          firstPreview={firstPreview}
          onPreview={setPreviewId}
        />
      </aside>

      <div className="grid min-w-0 gap-8">
        {course.description && (
          <section aria-labelledby="about" className="grid gap-3">
            <h2 id="about" className="sr-only">
              {t('About this course')}
            </h2>
            <div className="rounded-xl border bg-card p-5 md:p-6">
              <Markdown>{course.description}</Markdown>
            </div>
          </section>
        )}
        <Curriculum course={course} onPreview={setPreviewId} />
      </div>

      <PreviewDialog
        slug={course.slug}
        courseTitle={course.title}
        lessonId={previewId}
        onLessonChange={setPreviewId}
        onClose={() => setPreviewId(null)}
      />
    </div>
  )
}
