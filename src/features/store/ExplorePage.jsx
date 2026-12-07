import { t, tn } from '@/i18n'
import { useDeferredValue, useState } from 'react'
import { Search } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { CourseCard, CurrencySelect } from './components'
import { useCatalog, useOwnedCourseIds } from './hooks'

/** The course catalogue (`/explore`). */
export function ExplorePage() {
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const catalog = useCatalog(q)
  const owned = useOwnedCourseIds()
  const courses = catalog.data?.data ?? []

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t('Explore courses')}
        description={t(
          'Certification courses from 3D Golf Decoded. Start with the free preview lessons.',
        )}
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid flex-[1_1_16rem] gap-1.5">
          <Label htmlFor="course-search" className="sr-only">
            {t('Search courses')}
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="course-search"
              type="search"
              placeholder={t('Search courses')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              autoComplete="off"
            />
          </div>
        </div>
        <CurrencySelect id="explore-currency" />
      </div>

      {catalog.isPending ? (
        <ul
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label={t('Loading courses')}
        >
          {[0, 1, 2].map((i) => (
            <li key={i} className="overflow-hidden rounded-xl border bg-card">
              <Skeleton className="aspect-video w-full rounded-none" />
              <div className="grid gap-2 p-4">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-6 w-20" />
              </div>
            </li>
          ))}
        </ul>
      ) : catalog.isError ? (
        <ErrorState
          error={catalog.error}
          onRetry={() => catalog.refetch()}
          title={t('Couldn’t load the courses')}
        />
      ) : courses.length === 0 ? (
        <EmptyState
          title={q ? `No courses match “${q}”` : t('No courses yet')}
          description={q ? t('Try a different word.') : t('New courses will appear here.')}
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground" role="status">
            {tn(courses.length, '{count} course', '{count} courses')}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <li key={c.id} className="grid">
                <CourseCard course={c} owned={owned.has(c.id)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
