import { t, tn } from '@/i18n'
import { Link } from 'react-router-dom'
import { Award, BookOpen, Clock, PlayCircle, ShoppingCart } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatMoney } from '@/lib/content'
import { cn } from '@/lib/utils'
import { CURRENCIES, cartActions, priceIn, useCart, useCurrency } from './cart'
import { formatDuration } from './format'

/**
 * The price of a course in the chosen currency.
 * @param {{ course: { prices: { currency: string, amountMinor: number }[] }, className?: string }} props
 */
export function PriceTag({ course, className }) {
  const currency = useCurrency()
  const price = priceIn(course, currency)
  if (!price) {
    return (
      <span className={cn('text-sm text-muted-foreground', className)}>
        {t('Not sold in {currency}', { currency: currency })}
      </span>
    )
  }
  return (
    <span className={cn('font-heading font-semibold tabular-nums', className)}>
      {price.amountMinor === 0 ? t('Free') : formatMoney(price.amountMinor, currency)}
    </span>
  )
}

/** Currency picker for prices and checkout. */
export function CurrencySelect({ className, id = 'currency' }) {
  const currency = useCurrency()
  if (CURRENCIES.length < 2) return null
  return (
    <Select value={currency} onValueChange={cartActions.setCurrency}>
      <SelectTrigger id={id} className={cn('w-28', className)} aria-label={t('Currency')}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CURRENCIES.map((c) => (
          <SelectItem key={c} value={c}>
            {c}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Cart icon with the number of courses in it. */
export function CartLink({ className, onClick }) {
  const { courseIds } = useCart()
  const count = courseIds.length
  return (
    <Link
      to="/cart"
      onClick={onClick}
      className={cn(
        'relative inline-flex size-10 items-center justify-center rounded-md transition-colors focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/60 focus-visible:outline-none',
        className,
      )}
      aria-label={count ? tn(count, 'Cart, {count} course', 'Cart, {count} courses') : t('Cart')}
    >
      <ShoppingCart className="size-5" aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-sidebar-primary text-[0.7rem] font-semibold text-sidebar-primary-foreground"
        >
          {count}
        </span>
      )}
    </Link>
  )
}

/** Placeholder artwork when a course has no cover image. */
export function CoverFallback({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex items-center justify-center bg-sidebar bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--sidebar-primary)_35%,transparent),transparent_60%)]',
        className,
      )}
    >
      <PlayCircle className="size-12 text-sidebar-primary" />
    </div>
  )
}

/**
 * A course in the catalogue grid.
 * @param {{ course: import('@/api/endpoints/store').CatalogCourse, owned?: boolean }} props
 */
export function CourseCard({ course, owned = false }) {
  const duration = formatDuration(course.stats.estimatedMinutes)
  return (
    <article className="group relative grid grid-rows-[auto_1fr] overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
      {course.coverImage?.url ? (
        <img
          src={course.coverImage.url}
          alt=""
          className="aspect-video w-full object-cover"
          loading="lazy"
        />
      ) : (
        <CoverFallback className="aspect-video w-full" />
      )}
      <div className="grid content-start gap-2 p-4">
        <h3 className="line-clamp-2 font-semibold wrap-anywhere">
          <Link
            to={`/explore/${course.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:underline"
          >
            {course.title}
          </Link>
        </h3>
        {course.summary && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{course.summary}</p>
        )}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <BookOpen className="size-3.5" aria-hidden="true" />{' '}
            {t('{lessonCount} lessons', { lessonCount: course.stats.lessonCount })}
          </span>
          {duration && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden="true" /> {duration}
            </span>
          )}
          {course.certificate && (
            <span className="inline-flex items-center gap-1">
              <Award className="size-3.5" aria-hidden="true" /> {t('Certificate')}
            </span>
          )}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {owned ? (
            <Badge variant="outline" className="border-transparent bg-success-soft text-success">
              {t('Enrolled')}
            </Badge>
          ) : (
            <PriceTag course={course} className="text-lg" />
          )}
          {course.previewLessonCount > 0 && !owned && (
            <Badge variant="outline" className="font-normal">
              {t('Free preview')}
            </Badge>
          )}
        </div>
      </div>
    </article>
  )
}
