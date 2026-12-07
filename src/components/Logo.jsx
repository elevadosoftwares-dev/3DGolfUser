import logoUrl from '@/assets/logo-3d-golf-decoded.png'
import { cn } from '@/lib/utils'
import { t } from '@/i18n'

/**
 * 3D Golf Decoded logo with a "Student" label. The logo has white lettering, so place it
 * on a dark surface (`bg-sidebar`), which is dark in both themes.
 * @param {{ className?: string, showLabel?: boolean, label?: string, labelClassName?: string }} props
 */
export function Logo({ className, showLabel = true, label = 'Student', labelClassName }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <img
        src={logoUrl}
        alt={t('3D Golf Decoded')}
        width={674}
        height={159}
        className="h-8 w-auto"
      />
      {showLabel && (
        <span
          className={cn(
            'rounded-sm border border-sidebar-primary/60 px-1.5 py-0.5 font-heading text-[0.65rem] font-semibold tracking-[0.2em] text-sidebar-primary uppercase',
            labelClassName,
          )}
        >
          {label}
        </span>
      )}
    </div>
  )
}
