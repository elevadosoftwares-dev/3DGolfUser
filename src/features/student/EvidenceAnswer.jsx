import { t } from '@/i18n'
import { useRef, useState } from 'react'
import { AlertCircle, ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { http } from '@/api/client'
import { toApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'

/** Photos and videos the server accepts (phones convert HEIC photos to JPEG for these). */
const ACCEPT = 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm'
const MB = 1024 * 1024
/** Used only if the server didn't send its rules. */
const DEFAULT_RULES = { maxFiles: 5, maxImageMb: 15, maxVideoMb: 200 }

const isVideoFile = (file) => file.type.startsWith('video/') || /\.(mov|mp4|webm)$/i.test(file.name)

/**
 * Uploaded photos and videos, with an optional remove button.
 * @param {{ files: { id: string, kind: 'image' | 'video', originalName: string, url: string }[],
 *   onRemove?: (file: object) => void, removingId?: string | null }} props
 */
export function EvidenceFiles({ files, onRemove, removingId }) {
  if (!files?.length) return null
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {files.map((f) => (
        <li key={f.id} className="grid gap-2 rounded-lg border bg-background p-2">
          {f.kind === 'video' ? (
            <video
              src={f.url}
              controls
              preload="metadata"
              playsInline
              className="aspect-video w-full rounded-md bg-black"
              aria-label={f.originalName}
            />
          ) : (
            <a href={f.url} target="_blank" rel="noreferrer" className="block">
              <img
                src={f.url}
                alt={f.originalName}
                loading="lazy"
                className="aspect-video w-full rounded-md bg-muted object-contain"
              />
            </a>
          )}
          <div className="flex min-h-9 items-center justify-between gap-2 text-xs">
            <span className="min-w-0 truncate" title={f.originalName}>
              {f.originalName}
            </span>
            {onRemove && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRemove(f)}
                disabled={removingId === f.id}
                aria-label={t('Remove {name}', { name: f.originalName })}
              >
                {removingId === f.id ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 aria-hidden="true" />
                )}
                {t('Remove')}
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * Evidence question while the attempt is open: upload photos or videos (one at a time,
 * with progress), remove them, and an optional note (handled by the caller).
 * @param {object} props
 * @param {string} props.attemptId
 * @param {object} props.question
 * @param {object[]} props.files
 * @param {(files: object[]) => void} props.onFilesChange
 * @param {(error: import('@/api/errors').ApiError) => boolean} props.onClosed true if the attempt closed meanwhile
 */
export function EvidenceInput({ attemptId, question: q, files, onFilesChange, onClosed }) {
  const inputRef = useRef(/** @type {HTMLInputElement | null} */ (null))
  const [uploading, setUploading] = useState(/** @type {{ name: string, percent: number } | null} */ (null))
  const [removingId, setRemovingId] = useState(/** @type {string | null} */ (null))
  const [error, setError] = useState(/** @type {string | null} */ (null))
  const rules = q.upload ?? DEFAULT_RULES
  const base = `/api/app/attempts/${attemptId}/answers/${q.id}/files`
  const tooMany = t('You can upload up to {count} files for this question. Remove one to add another.', {
    count: rules.maxFiles,
  })

  const tooBig = (video) =>
    video
      ? t('Videos can be at most {size} MB.', { size: rules.maxVideoMb })
      : t('Photos can be at most {size} MB.', { size: rules.maxImageMb })

  /** A readable message for a failed upload or removal. Returns null when the attempt closed. */
  const describe = (err, file) => {
    const apiError = toApiError(err)
    if (onClosed(apiError)) return null
    if (apiError.code === 'UNSUPPORTED_FILE_TYPE')
      return t('Upload a photo (JPEG, PNG or WebP) or a video (MP4, MOV or WebM).')
    if (apiError.code === 'FILE_TOO_LARGE') return tooBig(file ? isVideoFile(file) : true)
    if (apiError.code === 'TOO_MANY_FILES') return tooMany
    return t(apiError.message)
  }

  const upload = async (list) => {
    setError(null)
    let current = files
    for (const file of list) {
      if (current.length >= rules.maxFiles) {
        setError(tooMany)
        break
      }
      const video = isVideoFile(file)
      if (file.size > (video ? rules.maxVideoMb : rules.maxImageMb) * MB) {
        setError(tooBig(video))
        continue
      }
      setUploading({ name: file.name, percent: 0 })
      try {
        const form = new FormData()
        form.append('file', file)
        const reply = await http
          .post(base, form, {
            timeout: 0,
            onUploadProgress: (e) => {
              if (e.total) setUploading({ name: file.name, percent: Math.round((e.loaded * 100) / e.total) })
            },
          })
          .then((r) => r.data)
        current = reply.answer.files
        onFilesChange(current)
      } catch (err) {
        const message = describe(err, file)
        if (message === null) break
        setError(message)
      }
    }
    setUploading(null)
  }

  const remove = async (file) => {
    setError(null)
    setRemovingId(file.id)
    try {
      const reply = await http.delete(`${base}/${file.id}`).then((r) => r.data)
      onFilesChange(reply.answer.files)
    } catch (err) {
      const message = describe(err)
      if (message !== null) setError(message)
    } finally {
      setRemovingId(null)
    }
  }

  const full = files.length >= rules.maxFiles
  const busy = Boolean(uploading)
  return (
    <div className="grid gap-3">
      <EvidenceFiles files={files} onRemove={busy ? undefined : remove} removingId={removingId} />
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const list = [...(e.target.files ?? [])]
            e.target.value = ''
            if (list.length) upload(list)
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy || full || Boolean(removingId)}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
          {files.length ? t('Add another photo or video') : t('Upload a photo or video')}
        </Button>
        <span className="text-xs text-muted-foreground">
          {t('Up to {count} files. Photos up to {imageSize} MB, videos up to {videoSize} MB.', {
            count: rules.maxFiles,
            imageSize: rules.maxImageMb,
            videoSize: rules.maxVideoMb,
          })}
        </span>
      </div>
      {uploading && (
        <div className="grid gap-1" role="status" aria-live="polite">
          <span className="truncate text-xs text-muted-foreground">
            {t('Uploading {name}… {percent}%', { name: uploading.name, percent: uploading.percent })}
          </span>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${uploading.percent}%` }} />
          </div>
        </div>
      )}
      {error && (
        <p className="inline-flex items-start gap-1 text-sm text-destructive" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}
