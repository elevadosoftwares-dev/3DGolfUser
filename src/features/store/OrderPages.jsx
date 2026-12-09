import { t } from '@/i18n'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  Receipt,
  XCircle,
} from 'lucide-react'
import { downloadReceipt } from '@/api/endpoints/store'
import { toApiError } from '@/api/errors'
import { FormattedDate } from '@/components/FormattedDate'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState, ErrorState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatMoney } from '@/lib/content'
import { filenameFromDisposition, saveBlob } from '@/lib/download'
import { cn } from '@/lib/utils'
import { BackLink } from '@/features/student/StudentShell'
import { cartActions } from './cart'
import { isRetakeFeeOrder, orderItemPath } from './format'
import { useOrder, useOrders } from './hooks'

const STATUS = {
  pending: {
    get label() {
      return t('Awaiting payment')
    },
    className: 'bg-muted text-muted-foreground',
  },
  processing: {
    get label() {
      return t('Processing')
    },
    className: 'bg-warning-soft text-warning',
  },
  paid: {
    get label() {
      return t('Paid')
    },
    className: 'bg-success-soft text-success',
  },
  failed: {
    get label() {
      return t('Failed')
    },
    className: 'bg-destructive/10 text-destructive',
  },
  expired: {
    get label() {
      return t('Expired')
    },
    className: 'bg-muted text-muted-foreground',
  },
  refunded: {
    get label() {
      return t('Refunded')
    },
    className: 'bg-muted text-muted-foreground',
  },
  partially_refunded: {
    get label() {
      return t('Partly refunded')
    },
    className: 'bg-warning-soft text-warning',
  },
}
const HAS_RECEIPT = new Set(['paid', 'refunded', 'partially_refunded'])

export function OrderStatusBadge({ status }) {
  const s = STATUS[status] ?? { label: status, className: '' }
  return (
    <Badge variant="outline" className={cn('border-transparent', s.className)}>
      {s.label}
    </Badge>
  )
}

function ReceiptButton({ order, variant = 'outline' }) {
  const [busy, setBusy] = useState(false)
  if (!HAS_RECEIPT.has(order.status)) return null
  return (
    <Button
      variant={variant}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const { blob, filename } = await downloadReceipt(order.id)
          saveBlob(blob, filenameFromDisposition(filename, `receipt-${order.number}.pdf`))
        } catch (error) {
          toast.error(t(toApiError(error).message))
        } finally {
          setBusy(false)
        }
      }}
    >
      {busy ? (
        <Loader2 className="animate-spin" aria-hidden="true" />
      ) : (
        <Download aria-hidden="true" />
      )}
      {t('Download receipt')}
    </Button>
  )
}

/** Totals table shared by the order page and the success page. */
function OrderSummary({ order }) {
  const money = (v) => formatMoney(v, order.currency)
  return (
    <div className="rounded-xl border bg-card">
      <ul className="divide-y">
        {order.items.map((i) => (
          <li
            key={i.courseId}
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
          >
            <span className="min-w-0 flex-1 wrap-anywhere">{i.title}</span>
            <span className="text-right tabular-nums">
              {i.discountMinor > 0 && (
                <span className="mr-2 text-sm text-muted-foreground line-through">
                  {money(i.unitAmountMinor)}
                </span>
              )}
              {money(i.amountMinor)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-1.5 border-t px-4 py-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">{t('Subtotal')}</dt>
          <dd className="tabular-nums">{money(order.subtotalMinor)}</dd>
        </div>
        {order.discountMinor > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              {t('Discount')}
              {order.couponCode ? ` (${order.couponCode})` : ''}
            </dt>
            <dd className="tabular-nums">-{money(order.discountMinor)}</dd>
          </div>
        )}
        {order.taxMinor > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t('Tax')}</dt>
            <dd className="tabular-nums">{money(order.taxMinor)}</dd>
          </div>
        )}
        <div className="flex justify-between text-base font-semibold">
          <dt>{t('Total')}</dt>
          <dd className="tabular-nums">{money(order.totalMinor)}</dd>
        </div>
        {order.refundedMinor > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t('Refunded')}</dt>
            <dd className="tabular-nums">-{money(order.refundedMinor)}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

/** Where Stripe sends the student back after paying (`/checkout/success?order=`). */
export function CheckoutSuccessPage() {
  const [params] = useSearchParams()
  const id = params.get('order')
  const query = useOrder(id)
  const queryClient = useQueryClient()
  const order = query.data
  const paid = order?.status === 'paid'
  const retake = order ? isRetakeFeeOrder(order) : false

  useEffect(() => {
    if (!paid) return
    if (!isRetakeFeeOrder(order)) {
      cartActions.removeMany(order.items.map((i) => i.courseId))
      cartActions.setCoupon('')
    }
    // New courses and the orders list.
    queryClient.invalidateQueries({ queryKey: ['student'] })
    queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
  }, [paid, order, queryClient])

  if (!id) {
    return <ErrorState error={new Error('No order to show')} title={t('Order not found')} />
  }
  if (query.isPending) {
    return (
      <Waiting
        title={t('Confirming your payment…')}
        text={t('This usually takes a few seconds.')}
      />
    )
  }
  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  if (order.status === 'pending' || order.status === 'processing') {
    const gaveUp = !query.isFetching && query.dataUpdateCount >= 40
    return (
      <Waiting
        title={
          order.status === 'processing'
            ? t('Your payment is being processed')
            : t('Confirming your payment…')
        }
        text={
          order.status === 'processing' || gaveUp
            ? retake
              ? t(
                  'Some payment methods take a little longer. We’ll email you as soon as it’s confirmed, and your retake will unlock.',
                )
              : t(
                  'Some payment methods take a little longer. We’ll email you as soon as it’s confirmed, and your courses will appear under My courses.',
                )
            : t('This usually takes a few seconds. Please don’t close this page.')
        }
        spinning={!gaveUp && order.status === 'pending'}
      >
        <Button asChild variant="outline">
          <Link to={`/orders/${order.id}`}>{t('View order')}</Link>
        </Button>
      </Waiting>
    )
  }

  if (!paid) {
    return (
      <div className="mx-auto grid max-w-xl justify-items-center gap-3 py-10 text-center">
        <XCircle className="size-12 text-destructive" aria-hidden="true" />
        <h1 className="text-2xl font-semibold">{t('The payment didn’t go through')}</h1>
        <p className="text-muted-foreground">
          {order.failureReason ?? t('Nothing was charged.')}{' '}
          {retake ? t('You can try again.') : t('Your cart is still saved, so you can try again.')}
        </p>
        <Button asChild>
          {retake ? (
            <Link to={orderItemPath(order.items[0])}>{t('Back to the assessment')}</Link>
          ) : (
            <Link to="/cart">{t('Back to cart')}</Link>
          )}
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <div className="grid justify-items-center gap-2 pt-4 text-center" role="status">
        <CheckCircle2 className="size-12 text-success" aria-hidden="true" />
        <h1 className="text-2xl font-semibold">
          {retake ? t('Your retake is unlocked') : t('You’re enrolled!')}
        </h1>
        <p className="text-muted-foreground">
          {retake
            ? t(
                'Order {number} is paid and a receipt is on its way. You can start your retake now.',
                {
                  number: order.number,
                },
              )
            : t('Order {number} is complete. A confirmation email is on its way.', {
                number: order.number,
              })}
        </p>
      </div>
      <ul className="grid gap-2">
        {order.items.map((i) => (
          <li
            key={i.courseId}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
          >
            <span className="min-w-0 flex-1 font-medium wrap-anywhere">{i.title}</span>
            <Button asChild>
              <Link to={orderItemPath(i)}>
                {i.purpose === 'retake_fee' ? t('Start retake') : t('Start learning')}
              </Link>
            </Button>
          </li>
        ))}
      </ul>
      <OrderSummary order={order} />
      <div className="flex flex-wrap gap-2">
        <ReceiptButton order={order} />
        <Button asChild variant="ghost">
          <Link to="/orders">{t('All orders')}</Link>
        </Button>
      </div>
    </div>
  )
}

function Waiting({ title, text, spinning = true, children }) {
  return (
    <div
      className="mx-auto grid max-w-xl justify-items-center gap-3 py-10 text-center"
      role="status"
    >
      {spinning ? (
        <Loader2 className="size-10 animate-spin text-primary" aria-hidden="true" />
      ) : (
        <Clock className="size-10 text-warning" aria-hidden="true" />
      )}
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}

/** Purchase history (`/orders`). */
export function OrdersPage() {
  const query = useOrders()
  const orders = query.data?.data ?? []
  return (
    <div className="grid gap-4">
      <PageHeader title={t('Orders')} description={t('Your course purchases and receipts.')} />
      {query.isPending ? (
        <div className="grid gap-3" aria-busy="true">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : orders.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState
            title={t('No orders yet')}
            description={t('Courses you buy will appear here.')}
          >
            <Button asChild className="mt-2">
              <Link to="/explore">{t('Explore courses')}</Link>
            </Button>
          </EmptyState>
        </div>
      ) : (
        <ul className="grid gap-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                to={`/orders/${o.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Receipt className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="grid min-w-0 flex-[1_1_14rem] gap-0.5">
                  <span className="font-medium wrap-anywhere">
                    {o.items.map((i) => i.title).join(', ')}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {o.number} ·{' '}
                    <FormattedDate
                      value={o.paidAt ?? o.createdAt}
                      options={{ dateStyle: 'medium' }}
                    />
                  </span>
                </span>
                <OrderStatusBadge status={o.status} />
                <span className="w-24 text-right font-heading font-semibold tabular-nums">
                  {formatMoney(o.totalMinor, o.currency)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Refund status of an order and where to read the refund policy or ask for a refund.
 * @param {{ order: import('@/api/endpoints/store').Order }} props
 */
function RefundInfo({ order }) {
  const money = (minor) => formatMoney(minor, order.currency)
  const ask = new URLSearchParams({
    topic: 'payment',
    subject: t('Refund for order {number}', { number: order.number }),
  })
  return (
    <section aria-labelledby="refunds" className="grid gap-2 rounded-xl border bg-card p-4 text-sm">
      <h2 id="refunds" className="text-base font-semibold">
        {t('Refunds')}
      </h2>
      {order.refundedMinor > 0 && (
        <p role="status">
          {order.status === 'refunded'
            ? t('This order was refunded in full ({amount}).', {
                amount: money(order.refundedMinor),
              })
            : t('{amount} of this order was refunded.', {
                amount: money(order.refundedMinor),
              })}{' '}
          {order.refundedAt && (
            <>
              {t('Last refund:')} <FormattedDate value={order.refundedAt} />.{' '}
            </>
          )}
          {t('Refunds go back to the card you paid with; banks usually take 5–10 business days.')}
        </p>
      )}
      <p className="text-muted-foreground">
        {t('Read our {policy} to see when you can get your money back.', {
          policy: (
            <Link
              to="/legal/refund-policy"
              className="text-primary underline-offset-4 hover:underline"
            >
              {t('refund policy')}
            </Link>
          ),
        })}
      </p>
      {order.status !== 'refunded' && (
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link to={`/help/new?${ask}`}>{t('Ask about a refund')}</Link>
        </Button>
      )}
    </section>
  )
}

/** One order (`/orders/:orderId`). */
export function OrderPage() {
  const { orderId } = useParams()
  const query = useOrder(orderId)
  if (query.isPending) return <Skeleton className="h-64 w-full rounded-xl" aria-busy="true" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  const order = query.data
  return (
    <div className="grid max-w-3xl gap-4">
      <BackLink to="/orders">{t('Orders')}</BackLink>
      <PageHeader
        title={t('Order {number}', { number: order.number })}
        description={
          <>
            {t('Placed')} <FormattedDate value={order.createdAt} />
            {order.paidAt && (
              <>
                {' '}
                {t('· paid')} <FormattedDate value={order.paidAt} />
              </>
            )}
          </>
        }
        actions={<OrderStatusBadge status={order.status} />}
      />
      {order.status === 'pending' && (
        <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
          {t(
            'This order hasn’t been paid. If you left the payment page, add the courses to your cart again to buy them.',
          )}
        </p>
      )}
      <OrderSummary order={order} />
      <div className="flex flex-wrap gap-2">
        <ReceiptButton order={order} variant="default" />
        {order.receiptUrl && (
          <Button asChild variant="outline">
            <a href={order.receiptUrl} target="_blank" rel="noopener noreferrer">
              {t('Card receipt from Stripe')} <ExternalLink aria-hidden="true" />
              <span className="sr-only">{t('(opens in a new tab)')}</span>
            </a>
          </Button>
        )}
      </div>
      {order.status === 'paid' && (
        <ul className="grid gap-2">
          {order.items.map((i) => (
            <li key={i.courseId}>
              <Button asChild variant="link" className="h-auto p-0">
                <Link to={orderItemPath(i)}>{t('Go to {title}', { title: i.title })}</Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {HAS_RECEIPT.has(order.status) && order.totalMinor > 0 && <RefundInfo order={order} />}
    </div>
  )
}
