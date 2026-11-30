import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Content column for the learning pages (course outline, lesson, assessment, attempt).
 * The app shell around it provides navigation, the login guard and session handling.
 * @param {object} props
 * @param {unknown[]} [props.errors] kept for call sites; the API client ends expired sessions
 * @param {string} [props.className]
 * @param {import('react').ReactNode} props.children
 */
// eslint-disable-next-line no-unused-vars
export function StudentShell({ errors, className, children }) {
  return <div className={cn('mx-auto grid w-full max-w-4xl gap-5', className)}>{children}</div>
}

/**
 * "← label" link above a page title.
 * @param {{ to: string, children: import('react').ReactNode }} props
 */
export function BackLink({ to, children }) {
  return (
    <Link
      to={to}
      className="touch-target inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" /> {children}
    </Link>
  )
}
