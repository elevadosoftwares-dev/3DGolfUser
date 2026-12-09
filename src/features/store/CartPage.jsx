import { t, tn } from '@/i18n'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Loader2, Lock, ShoppingCart, Tag, X } from 'lucide-react'
import { startCheckout } from '@/api/endpoints/store'
import { ErrorCodes, toApiError } from '@/api/errors'
import { useAuth } from '@/auth/authContext'
import { loginUrl } from '@/auth/redirects'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { formatMoney } from '@/lib/content'
import { cartActions, priceIn, useCart, useCurrency } from './cart'
import { CoverFallback, CurrencySelect } from './components'
import { useCatalog, useContentLanguage, useQuote } from './hooks'

/** Coupon field. The code is checked by the API with the cart. */
function CouponForm({ applied, error }) {
  const [code, setCode] = useState('')
  if (applied) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border border-dashed px-3 py-2 text-sm">
        <span className="inline-flex min-w-0 items-center gap-2">
          <Tag className="size-4 shrink-0 text-success" aria-hidden="true" />
          <span className="truncate">
            <strong>{applied.code}</strong> {t('applied')}
            {applied.description ? ` · ${applied.description}` : ''}
          </span>
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => cartActions.setCoupon('')}
          aria-label={t('Remove coupon {code}', { code: applied.code })}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    )
  }
  return (
    <form
      className="grid gap-1.5"
      onSubmit={(e) => {
        e.preventDefault()
        if (code.trim()) cartActions.setCoupon(code)
      }}
    >
      <Label htmlFor="coupon">{t('Coupon code')}</Label>
      <div className="flex gap-2">
        <Input
          id="coupon"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoComplete="off"
          maxLength={40}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'coupon-error' : undefined}
        />
        <Button type="submit" variant="outline">
          {t('Apply')}
        </Button>
      </div>
      {error && (
        <p id="coupon-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}

/** The shopping cart (`/cart`). Visitors can fill it; checking out needs an account. */
export function CartPage() {
  const { status } = useAuth()
  const loggedIn = status === 'authenticated'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const cancelled = params.has('cancelled')
  const cart = useCart()
  const currency = useCurrency()
  const language = useContentLanguage()
  const catalog = useCatalog()
  const quote = useQuote()

  const checkout = useMutation({
    mutationFn: () =>
      startCheckout({
        courseIds: cart.courseIds,
        currency,
        couponCode: cart.couponCode || undefined,
        language,
      }),
    onSuccess: (result) => {
      if (result.checkoutUrl) {
        // Stripe's hosted payment page; it returns to /checkout/success or back here.
        window.location.assign(result.checkoutUrl)
      } else {
        navigate(`/checkout/success?order=${result.orderId}`)
      }
    },
    onError: (error) => {
      const apiError = toApiError(error)
      if (
        apiError.code === ErrorCodes.CART_CHANGED ||
        apiError.code === ErrorCodes.COUPON_INVALID
      ) {
        queryClient.invalidateQueries({ queryKey: ['quote'] })
      }
      toast.error(t(apiError.message))
    },
  })

  if (cart.courseIds.length === 0) {
    return (
      <div className="grid gap-6">
        <PageHeader title={t('Your cart')} />
        {cancelled && <CancelledNotice onDismiss={() => setParams({}, { replace: true })} />}
        <div className="rounded-xl border bg-card">
          <EmptyState
            title={t('Your cart is empty')}
            description={t('Find a course to start learning.')}
          >
            <Button asChild className="mt-2">
              <Link to="/explore">{t('Explore courses')}</Link>
            </Button>
          </EmptyState>
        </div>
      </div>
    )
  }

  if (catalog.isPending || (loggedIn && quote.isPending)) {
    return (
      <div className="grid gap-4" aria-busy="true">
        <PageHeader title={t('Your cart')} />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    )
  }
  if (catalog.isError || (loggedIn && quote.isError)) {
    const failed = catalog.isError ? catalog : quote
    return (
      <div className="grid gap-4">
        <PageHeader title={t('Your cart')} />
        <ErrorState error={failed.error} onRetry={() => failed.refetch()} />
      </div>
    )
  }

  const byId = new Map(catalog.data.data.map((c) => [c.id, c]))
  const quoted = new Map((quote.data?.items ?? []).map((i) => [i.courseId, i]))
  // Problems: removed from the catalogue, not sold in this currency, or already owned.
  const problems = new Map((quote.data?.unavailable ?? []).map((u) => [u.courseId, u.message]))
  for (const id of cart.courseIds) {
    const course = byId.get(id)
    if (!course) problems.set(id, t('This course is no longer available'))
    else if (!priceIn(course, currency))
      problems.set(id, t('This course isn’t sold in {currency}', { currency }))
  }

  const rows = cart.courseIds.map((id) => {
    const course = byId.get(id)
    const listPrice = course ? priceIn(course, currency) : null
    const line = quoted.get(id)
    return {
      id,
      course,
      title:
        course?.title ?? quote.data?.unavailable.find((u) => u.courseId === id)?.title ?? 'Course',
      unitAmountMinor: line?.unitAmountMinor ?? listPrice?.amountMinor ?? null,
      amountMinor: line?.amountMinor ?? listPrice?.amountMinor ?? null,
      problem: problems.get(id) ?? null,
    }
  })
  const buyable = rows.filter((r) => !r.problem)
  const subtotal = loggedIn
    ? quote.data.subtotalMinor
    : buyable.reduce((s, r) => s + r.unitAmountMinor, 0)
  const discount = loggedIn ? quote.data.discountMinor : 0
  const total = subtotal - discount

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t('Your cart')}
        description={tn(cart.courseIds.length, '{count} course in cart', '{count} courses in cart')}
        actions={<CurrencySelect id="cart-currency" />}
      />
      {cancelled && <CancelledNotice onDismiss={() => setParams({}, { replace: true })} />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <ul className="grid gap-3" aria-label={t('Courses in your cart')}>
          {rows.map((r) => (
            <li key={r.id} className="flex gap-4 rounded-xl border bg-card p-3 sm:p-4">
              {r.course?.coverImage?.url ? (
                <img
                  src={r.course.coverImage.url}
                  alt=""
                  className="aspect-video w-24 shrink-0 rounded-md object-cover sm:w-36"
                />
              ) : (
                <CoverFallback className="aspect-video w-24 shrink-0 rounded-md sm:w-36 [&_svg]:size-6" />
              )}
              <div className="grid min-w-0 flex-1 content-start gap-1">
                {r.course ? (
                  <Link
                    to={`/explore/${r.course.slug}`}
                    className="font-medium wrap-anywhere hover:underline"
                  >
                    {r.title}
                  </Link>
                ) : (
                  <span className="font-medium wrap-anywhere">{r.title}</span>
                )}
                {r.problem && <p className="text-sm text-destructive">{r.problem}</p>}
                <Button
                  variant="link"
                  className="h-auto w-fit p-0 text-muted-foreground"
                  onClick={() => cartActions.remove(r.id)}
                >
                  {t('Remove')}
                  <span className="sr-only"> {r.title}</span>
                </Button>
              </div>
              {!r.problem && r.amountMinor != null && (
                <div className="shrink-0 text-right">
                  <p className="font-heading font-semibold tabular-nums">
                    {formatMoney(r.amountMinor, currency)}
                  </p>
                  {r.amountMinor < r.unitAmountMinor && (
                    <p className="text-sm text-muted-foreground line-through tabular-nums">
                      {formatMoney(r.unitAmountMinor, currency)}
                    </p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>

        <aside
          className="grid gap-4 rounded-xl border bg-card p-5 lg:sticky lg:top-6"
          aria-labelledby="summary"
        >
          <h2 id="summary" className="font-semibold">
            {t('Order summary')}
          </h2>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{t('Subtotal')}</dt>
              <dd className="tabular-nums">{formatMoney(subtotal, currency)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between gap-2 text-success">
                <dt>{t('Discount')}</dt>
                <dd className="tabular-nums">-{formatMoney(discount, currency)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-2 border-t pt-2 text-base font-semibold">
              <dt>{t('Total')}</dt>
              <dd className="tabular-nums">{formatMoney(total, currency)}</dd>
            </div>
          </dl>
          {quote.data?.taxAtCheckout && (
            <p className="text-xs text-muted-foreground">
              {t('Tax, if it applies, is added at checkout.')}
            </p>
          )}

          {problems.size > 0 && (
            <Alert variant="destructive">
              <AlertTitle>{t('Some courses can’t be bought')}</AlertTitle>
              <AlertDescription className="grid gap-2">
                <span>{t('Remove them to continue.')}</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-fit"
                  onClick={() => cartActions.removeMany([...problems.keys()])}
                >
                  {t('Remove them')}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {loggedIn ? (
            <>
              <CouponForm
                applied={quote.data?.coupon}
                error={cart.couponCode ? quote.data?.couponError : null}
              />
              <Button
                size="lg"
                disabled={
                  problems.size > 0 ||
                  buyable.length === 0 ||
                  checkout.isPending ||
                  quote.isFetching
                }
                onClick={() => checkout.mutate()}
              >
                {checkout.isPending ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Lock aria-hidden="true" />
                )}
                {total === 0 ? t('Enrol for free') : t('Checkout')}
              </Button>
              {quote.data && !quote.data.paymentsEnabled && total > 0 && (
                <p className="text-sm text-destructive">
                  {t('Online payments aren’t available right now.')}
                </p>
              )}
              {total > 0 && (
                <p className="text-xs text-muted-foreground">
                  {t('By checking out you agree to our {terms} and {refund}.', {
                    terms: (
                      <Link
                        to="/legal/terms"
                        className="underline underline-offset-4 hover:text-foreground"
                      >
                        {t('terms')}
                      </Link>
                    ),
                    refund: (
                      <Link
                        to="/legal/refund-policy"
                        className="underline underline-offset-4 hover:text-foreground"
                      >
                        {t('refund policy')}
                      </Link>
                    ),
                  })}
                </p>
              )}
              {quote.data?.testMode && total > 0 && (
                <p className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
                  {t('Test mode: no card is charged. Checkout completes the order straight away.')}
                </p>
              )}
            </>
          ) : (
            <>
              <Button asChild size="lg">
                <Link to={loginUrl('/cart')}>{t('Log in to check out')}</Link>
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                {t('New here? {link}. Your cart is kept.', {
                  link: (
                    <Link
                      to="/register"
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {t('Create an account')}
                    </Link>
                  ),
                })}
              </p>
            </>
          )}
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {t('Payments are processed securely by Stripe. We never see your card details.')}
          </p>
        </aside>
      </div>
      <Button asChild variant="link" className="w-fit px-0">
        <Link to="/explore">
          <ShoppingCart aria-hidden="true" /> {t('Keep shopping')}
        </Link>
      </Button>
    </div>
  )
}

function CancelledNotice({ onDismiss }) {
  return (
    <Alert>
      <AlertTitle>{t('Payment cancelled')}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>{t('You haven’t been charged. Your cart is still here when you’re ready.')}</span>
        <Button variant="ghost" size="sm" onClick={onDismiss}>
          {t('Dismiss')}
        </Button>
      </AlertDescription>
    </Alert>
  )
}
