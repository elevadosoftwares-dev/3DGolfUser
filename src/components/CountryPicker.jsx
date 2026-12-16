import { t, getLanguage } from '@/i18n'
import { useMemo, useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { countryName, countryOptions } from '@/lib/profile'
import { cn } from '@/lib/utils'

/**
 * Searchable list of every country, named in the app language.
 * Use inside <FormField>, which supplies `id` and the ARIA attributes.
 * @param {object} props
 * @param {string} props.value ISO country code, or ''
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.disabled]
 */
export function CountryPicker({ value, onChange, disabled, ...aria }) {
  const [open, setOpen] = useState(false)
  const language = getLanguage()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- names change with the app language
  const options = useMemo(() => countryOptions(), [language])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
          {...aria}
        >
          <span className={cn('truncate', !value && 'text-muted-foreground')}>
            {value ? countryName(value) : t('Choose your country')}
          </span>
          <ChevronsUpDown className="opacity-50" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
        <Command>
          <CommandInput placeholder={t('Search countries…')} aria-label={t('Search countries')} />
          <CommandList>
            <CommandEmpty>{t('No country found.')}</CommandEmpty>
            {options.map((c) => (
              <CommandItem
                key={c.code}
                // Search by the shown name, the English name or the code ("இந்தியா", "India", "IN").
                value={`${c.name} ${c.english} ${c.code}`}
                onSelect={() => {
                  onChange(c.code)
                  setOpen(false)
                }}
              >
                <Check
                  className={cn('size-4', c.code === value ? 'opacity-100' : 'opacity-0')}
                  aria-hidden="true"
                />
                {c.name}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
