import { t } from '@/i18n'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Maximize,
  Minimize,
} from 'lucide-react'
import { toApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { LESSON_TYPES } from '@/lib/content'
import { useSaveLessonProgress, useStudentLesson } from './hooks'
import { useMe } from '@/auth/authContext'
import { useUiLanguage } from '@/i18n/language'
import { DATE_ONLY, formatDate } from '@/lib/dates'
import { CourseAccessError } from './AccessEnded'
import {
  defaultCaption,
  linkRenewDelay,
  PROTECTED_VIDEO,
  shouldSavePosition,
  WATERMARK_SPOTS,
} from './learn'
import { studentGet } from './session'
import { Markdown } from './Markdown'
import { BackLink, StudentShell } from './StudentShell'

/**
 * The lesson video. Starts where the student left off and saves the position every
 * 15 seconds of watching, on pause and at the end; the API completes it at 90% watched.
 *
 * Protection: no download, picture-in-picture, casting or right-click menu; the student's
 * email floats over the picture (also in full screen, which covers the whole player);
 * the video link is short-lived and tied to the student's login, so it is renewed here
 * before it expires, and again if it fails mid-way, keeping the playing position.
 * @param {{ lesson: object, courseId: string, onSave: (body: object) => void }} props
 */
function LessonVideo({ lesson, courseId, onSave }) {
  // Set from the media events (not a DOM ref, which React clears before the unmount save runs).
  const video = useRef(/** @type {HTMLVideoElement | null} */ (null))
  const player = useRef(/** @type {HTMLDivElement | null} */ (null))
  const lastSaved = useRef(/** @type {number | null} */ (null))
  const saveRef = useRef(onSave)
  useEffect(() => {
    saveRef.current = onSave
  })
  const me = useMe()
  const resumeAt = lesson.progress.positionSeconds
  // Account → Preferences → "Show captions": turn on a track in the student's language.
  const preferences = me?.preferences
  const uiLanguage = useUiLanguage()
  const showCaption = defaultCaption(lesson.captions, Boolean(preferences?.captionsEnabled), [
    preferences?.languageCode,
    uiLanguage,
  ])

  // The link being played, a fresher one waiting to be swapped in, and where to carry on after a swap.
  const [link, setLink] = useState(() => lesson.video)
  const pending = useRef(/** @type {object | null} */ (null))
  const carryOn = useRef(/** @type {{ time: number, play: boolean } | null} */ (null))
  const playing = useRef(false)
  const failures = useRef(0)

  const fetchLink = useCallback(async () => {
    const media = await studentGet(`/api/app/courses/${courseId}/lessons/${lesson.id}/media`)
    return media.video
  }, [courseId, lesson.id])

  // `reload`: after a failure, load again even when the link is unchanged (a network blip).
  const swapTo = useCallback((next, { reload = false } = {}) => {
    const v = player.current?.querySelector('video')
    pending.current = null
    if (!next || !v) return
    const same = next.url === v.currentSrc
    if (same && !reload) return
    carryOn.current = { time: v.currentTime, play: playing.current }
    if (same) v.load()
    else setLink(next)
  }, [])

  // A refetch of the lesson (e.g. on returning to the tab) brings a fresher link.
  useEffect(() => {
    if (lesson.video?.url && lesson.video.url !== link.url) pending.current = lesson.video
  }, [lesson.video, link.url])

  // Renew shortly before the link expires: swap now if paused, otherwise at the next pause
  // (or straight away if loading fails).
  useEffect(() => {
    const delay = linkRenewDelay(link.urlExpiresAt)
    if (delay === null) return
    const timer = setTimeout(async () => {
      try {
        const next = await fetchLink()
        if (playing.current) pending.current = next
        else swapTo(next)
      } catch {
        // The error handler below tries again if the old link stops working.
      }
    }, delay)
    return () => clearTimeout(timer)
  }, [link.urlExpiresAt, fetchLink, swapTo])

  const recover = async () => {
    if (failures.current >= 3) return
    failures.current += 1
    try {
      swapTo(pending.current ?? (await fetchLink()), { reload: true })
    } catch {
      // Leave the browser's own error state showing.
    }
  }

  // Uses refs only, so the same function can run when leaving the page.
  const save = useCallback((force = false) => {
    const v = video.current
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return
    const position = Math.floor(v.currentTime)
    if (!force && !shouldSavePosition(v.currentTime, lastSaved.current, v.duration)) return
    if (position === lastSaved.current) return
    lastSaved.current = position
    saveRef.current({ positionSeconds: position, durationSeconds: Math.round(v.duration) })
  }, [])
  // Leaving the page (or the lesson) keeps the latest position.
  useEffect(() => () => save(true), [save])

  // The watermark moves every 20 seconds.
  const [spot, setSpot] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSpot((s) => (s + 1) % WATERMARK_SPOTS.length), 20_000)
    return () => clearInterval(timer)
  }, [])

  // Full screen covers the player (video + watermark), not just the video.
  const [fullScreen, setFullScreen] = useState(false)
  useEffect(() => {
    const onChange = () => setFullScreen(document.fullscreenElement === player.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFullScreen = () => {
    const el = player.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen?.()
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {})
    // iPhone Safari can only put the video element itself in full screen.
    else el.querySelector('video')?.webkitEnterFullscreen?.()
  }

  return (
    <div
      ref={player}
      className="group relative overflow-hidden rounded-lg bg-black select-none [&:fullscreen]:flex [&:fullscreen]:items-center [&:fullscreen]:rounded-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        {...PROTECTED_VIDEO}
        controls
        controlsList={`${PROTECTED_VIDEO.controlsList} nofullscreen`}
        playsInline
        preload="metadata"
        src={link.url}
        crossOrigin={lesson.captions.length ? 'anonymous' : undefined}
        className="protected-video aspect-video w-full bg-black [:fullscreen_&]:aspect-auto [:fullscreen_&]:h-full"
        onDoubleClick={toggleFullScreen}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget
          video.current = v
          failures.current = 0
          const resume = carryOn.current
          if (resume) {
            // A renewed link: carry on from the same moment.
            carryOn.current = null
            v.currentTime = resume.time
            if (resume.play) v.play().catch(() => {})
            return
          }
          // Some browsers ignore `default` on tracks; set the mode as well.
          for (const track of v.textTracks) {
            track.mode = track.language === showCaption ? 'showing' : 'disabled'
          }
          if (resumeAt > 0 && resumeAt < v.duration - 5) v.currentTime = resumeAt
          lastSaved.current = resumeAt || null
        }}
        onPlay={() => {
          playing.current = true
        }}
        onTimeUpdate={() => save()}
        onPause={() => {
          playing.current = false
          save(true)
          if (pending.current) swapTo(pending.current)
        }}
        onEnded={() => save(true)}
        onError={recover}
      >
        {/* Tracks must stay outside t(): it turns a list of elements into text. */}
        {lesson.captions.map((c) => (
          <track
            key={c.languageCode}
            kind="captions"
            src={c.asset.url}
            srcLang={c.languageCode}
            label={c.languageCode.toUpperCase()}
            default={c.languageCode === showCaption}
          />
        ))}
        {t('Your browser can’t play this video.')}
      </video>
      {me?.email && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute ${WATERMARK_SPOTS[spot]} rounded bg-black/20 px-1.5 py-0.5 text-[11px] text-white/45 transition-all duration-1000 sm:text-xs`}
        >
          {me.email}
        </span>
      )}
      <Button
        type="button"
        size="icon"
        variant="secondary"
        className="absolute top-2 right-2 size-9 border border-white/25 bg-black/60 text-white hover:bg-black/80 hover:text-white"
        onClick={toggleFullScreen}
        aria-label={fullScreen ? t('Exit full screen') : t('Full screen')}
        title={fullScreen ? t('Exit full screen') : t('Full screen')}
      >
        {fullScreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
      </Button>
    </div>
  )
}

/** `/courses/:courseId/lessons/:lessonId`: study one lesson. */
export function StudentLessonPage() {
  const { courseId, lessonId } = useParams()
  const query = useStudentLesson(courseId, lessonId)
  const save = useSaveLessonProgress(courseId)
  const currentLesson = useRef(lessonId)
  useEffect(() => {
    currentLesson.current = lessonId
  }, [lessonId])
  // The status after the last save (the lesson query isn't re-read, to keep the video playing).
  const [saved, setSaved] = useState(/** @type {object | null} */ (null))
  const coursePath = `/courses/${courseId}`
  const timeZone =
    useMe()?.preferences?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
  const formatDay = (iso) => formatDate(iso, timeZone, DATE_ONLY)

  // Reset when moving to another lesson.
  const [shownLesson, setShownLesson] = useState(lessonId)
  if (shownLesson !== lessonId) {
    setShownLesson(lessonId)
    setSaved(null)
  }

  useEffect(() => {
    if (query.data) document.title = `${query.data.lesson.title} · 3D Golf`
  }, [query.data])

  if (query.isPending) {
    return (
      <StudentShell>
        <div className="grid gap-4" aria-busy="true" aria-label={t('Loading lesson')}>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="aspect-video w-full" />
        </div>
      </StudentShell>
    )
  }
  if (query.isError) {
    const forbidden = toApiError(query.error).status === 403
    return (
      <StudentShell errors={[query.error]}>
        <BackLink to={forbidden ? '/courses' : coursePath}>
          {forbidden ? t('My courses') : t('Course')}
        </BackLink>
        <CourseAccessError
          error={query.error}
          courseId={courseId}
          formatDay={formatDay}
          title={forbidden ? t('You can’t open this lesson') : t('Could not load the lesson')}
          onRetry={forbidden ? undefined : () => query.refetch()}
        />
      </StudentShell>
    )
  }

  const { lesson, module, previous, next } = query.data
  const progress = saved?.lesson.progress ?? lesson.progress
  const completed = progress.status === 'completed'
  const manualComplete = lesson.type !== 'video' || !lesson.video

  const send = (body, { announce = false } = {}) =>
    save.mutate(
      { lessonId: lesson.id, ...body },
      {
        onSuccess: (result) => {
          // A save sent while leaving a lesson must not change the next lesson's status.
          if (result.lesson.id !== currentLesson.current) return
          setSaved(result)
          const justCompleted =
            result.lesson.progress.status === 'completed' && progress.status !== 'completed'
          if (result.certificateIssued) {
            toast.success(t('You’ve earned a certificate! Find it on the course page.'))
          } else if (result.courseCompletedAt && justCompleted) {
            toast.success(t('You’ve finished every lesson in this course!'))
          } else if (justCompleted && (announce || lesson.type === 'video')) {
            toast.success(t('Lesson complete'))
          }
        },
        onError: (error) => {
          if (announce) toast.error(t(toApiError(error).message))
        },
      },
    )

  return (
    <StudentShell>
      <BackLink to={coursePath}>{t('Course outline')}</BackLink>
      <header className="grid gap-1">
        <p className="text-sm text-muted-foreground wrap-anywhere">
          {module.title} · {LESSON_TYPES[lesson.type] ?? lesson.type}
          {lesson.estimatedMinutes
            ? t(' · {estimatedMinutes} min', { estimatedMinutes: lesson.estimatedMinutes })
            : ''}
        </p>
        <h1 className="text-2xl font-semibold wrap-anywhere">{lesson.title}</h1>
        <p
          className={
            completed
              ? 'flex items-center gap-1 text-sm text-success'
              : 'text-sm text-muted-foreground'
          }
          role="status"
        >
          {completed ? (
            <>
              <CheckCircle2 className="size-4" aria-hidden="true" /> {t('Completed')}
            </>
          ) : lesson.type === 'video' && lesson.video ? (
            t('Watch at least 90% of the video to complete this lesson.')
          ) : (
            t('Mark the lesson as complete when you’ve finished it.')
          )}
        </p>
      </header>

      <Markdown className="text-muted-foreground">{lesson.summary}</Markdown>

      {lesson.type === 'video' &&
        (lesson.video ? (
          <LessonVideo
            key={lesson.id}
            lesson={lesson}
            courseId={courseId}
            onSave={(body) => send(body)}
          />
        ) : (
          <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
            {t('The video for this lesson isn’t available yet.')}
          </p>
        ))}

      {lesson.type === 'document' &&
        (lesson.document ? (
          <div className="grid gap-3">
            <object
              data={lesson.document.url}
              type="application/pdf"
              aria-label={lesson.document.title || lesson.title}
              className="hidden h-[75vh] w-full rounded-lg border bg-card md:block"
            >
              <p className="p-4 text-sm">{t('Your browser can’t show the PDF here.')}</p>
            </object>
            <Button asChild variant="outline" className="w-full sm:w-fit">
              <a href={lesson.document.url} target="_blank" rel="noopener noreferrer">
                <FileText aria-hidden="true" /> {t('Open the PDF')}
                <ExternalLink aria-hidden="true" />
                <span className="sr-only">{t('(opens in a new tab)')}</span>
              </a>
            </Button>
          </div>
        ) : (
          <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
            {t('The document for this lesson isn’t available yet.')}
          </p>
        ))}

      {lesson.body && (
        <article className="rounded-xl border bg-card p-4 sm:p-6">
          <Markdown>{lesson.body}</Markdown>
        </article>
      )}

      {lesson.resources.length > 0 && (
        <section className="grid gap-2" aria-labelledby="resources">
          <h2 id="resources" className="text-base font-semibold">
            {t('Resources')}
          </h2>
          <ul className="grid gap-2">
            {lesson.resources.map((r) => (
              <li key={r.id}>
                <a
                  href={r.asset.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm hover:bg-accent/50"
                >
                  <Download className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 wrap-anywhere">{r.title}</span>
                  <span className="sr-only">{t('(opens in a new tab)')}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {manualComplete && !completed && (
        <Button
          className="w-full sm:w-fit"
          disabled={save.isPending}
          onClick={() => send({ completed: true }, { announce: true })}
        >
          {save.isPending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 aria-hidden="true" />
          )}
          {t('Mark as complete')}
        </Button>
      )}

      <nav aria-label={t('Lessons')} className="grid gap-2 border-t pt-4 sm:grid-cols-2">
        {previous ? (
          <Button asChild variant="outline" className="h-auto min-h-11 justify-start py-2">
            <Link to={`${coursePath}/lessons/${previous.id}`}>
              <ArrowLeft aria-hidden="true" />
              <span className="grid min-w-0 text-left">
                <span className="text-xs text-muted-foreground">{t('Previous')}</span>
                <span className="truncate">{previous.title}</span>
              </span>
            </Link>
          </Button>
        ) : (
          <span className="hidden sm:block" />
        )}
        {next ? (
          <Button
            asChild
            variant={completed ? 'default' : 'outline'}
            className="h-auto min-h-11 justify-end py-2 sm:col-start-2"
          >
            <Link to={`${coursePath}/lessons/${next.id}`}>
              <span className="grid min-w-0 text-right">
                <span
                  className={completed ? 'text-xs opacity-80' : 'text-xs text-muted-foreground'}
                >
                  {t('Next')}
                </span>
                <span className="truncate">{next.title}</span>
              </span>
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button
            asChild
            variant={completed ? 'default' : 'outline'}
            className="min-h-11 sm:col-start-2"
          >
            <Link to={coursePath}>{t('Back to the course outline')}</Link>
          </Button>
        )}
      </nav>
    </StudentShell>
  )
}
