/**
 * Student profile fields: country and profession. Both are required for students.
 * Codes match the API (src/lib/profile.js); names are shown in the app language.
 * @module lib/profile
 */
import { z } from 'zod'
import { displayLocale, t } from '@/i18n'

/** ISO 3166-1 alpha-2 codes accepted by the API. */
export const COUNTRY_CODES = (
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW ' +
  'BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI ' +
  'FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN ' +
  'IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME ' +
  'MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF ' +
  'PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV ' +
  'SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE ' +
  'YT ZA ZM ZW'
).split(' ')

/**
 * A country's name in the app language ("IN" → "India" / "இந்தியா" / "भारत").
 * @param {string | null | undefined} code
 */
export function countryName(code) {
  if (!code) return ''
  try {
    return new Intl.DisplayNames(displayLocale() ?? 'en', { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

/** Every country as { code, name, english }, sorted by name in the app language. */
export function countryOptions() {
  const collator = new Intl.Collator(displayLocale())
  let english = (code) => code
  try {
    const names = new Intl.DisplayNames('en', { type: 'region' })
    english = (code) => names.of(code) ?? code
  } catch {
    // Older browsers: search by code only.
  }
  return COUNTRY_CODES.map((code) => ({ code, name: countryName(code), english: english(code) })).sort(
    (a, b) => collator.compare(a.name, b.name),
  )
}

/** Profession keys, in the order shown. */
export const PROFESSIONS = /** @type {const} */ ([
  'golf_coach',
  'fitness_coach',
  'golf_learner',
  'golf_enthusiast',
  'biomedical_expert',
  'other',
])

/** Profession labels in the app language. */
export function professionLabel(key) {
  const labels = {
    golf_coach: t('Golf Coach'),
    fitness_coach: t('Fitness Coach'),
    golf_learner: t('Golf Learner'),
    golf_enthusiast: t('Golf Enthusiast'),
    biomedical_expert: t('Biomedical Expert'),
    other: t('Other'),
  }
  return labels[key] ?? key ?? ''
}

/** "Golf Coach", or the student's own words for "Other". */
export function describeProfession(profession, professionOther) {
  if (profession === 'other' && professionOther) return professionOther
  return professionLabel(profession)
}

/** Zod fields for the form (messages are translated where they are shown). */
export const profileFields = {
  country: z.string().min(1, 'Choose your country'),
  profession: z.string().min(1, 'Choose your profession'),
  professionOther: z.string().trim().max(100, 'Use at most 100 characters'),
}

/** Adds "Other: tell us your profession" to a schema with the fields above. */
export const withProfessionRule = (schema) =>
  schema.superRefine((v, ctx) => {
    if (v.profession === 'other' && !v.professionOther?.trim()) {
      ctx.addIssue({ code: 'custom', path: ['professionOther'], message: 'Tell us your profession' })
    }
  })

/**
 * The fields to send to the API from form values.
 * @param {{ country: string, profession: string, professionOther?: string }} v
 */
export const profilePayload = (v) => ({
  country: v.country,
  profession: v.profession,
  ...(v.profession === 'other' ? { professionOther: v.professionOther?.trim() } : {}),
})
