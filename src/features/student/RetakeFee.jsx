import { t } from '@/i18n'
import { useMutation } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CreditCard, Loader2 } from 'lucide-react'
import { startRetakeFeeCheckout } from '@/api/endpoints/store'
import { ErrorCodes, toApiError } from '@/api/errors'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/content'

/**
 * Retake fee due: pay it online (Stripe Checkout, which comes back to /checkout/success)
 * to unlock one retake. If online payment isn't set up, explains how to pay the team.
 * @param {object} props
 * @param {string} props.courseId
 * @param {string} props.assessmentId
 * @param {{ amountMinor: number, currency: string }} props.fee
 */
export function RetakeFeePayment({ courseId, assessmentId, fee }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const cancelled = params.get('payment') === 'cancelled'
  const money = formatMoney(fee.amountMinor, fee.currency)
  const pay = useMutation({
    mutationFn: () => startRetakeFeeCheckout({ courseId, assessmentId }),
    onSuccess: (result) => {
      if (result.checkoutUrl) {
        // Stripe's payment page; it returns to /checkout/success or back here.
        window.location.assign(result.checkoutUrl)
      } else {
        navigate(`/checkout/success?order=${result.orderId}`)
      }
    },
  })
  const error = pay.isError ? toApiError(pay.error) : null
  const offline = error?.code === ErrorCodes.PAYMENTS_NOT_CONFIGURED
  // Keep the button disabled while the browser leaves for Stripe.
  const busy = pay.isPending || (pay.isSuccess && Boolean(pay.data?.checkoutUrl))

  return (
    <Alert>
      <CreditCard aria-hidden="true" />
      <AlertDescription className="grid gap-3">
        <p>
          {t('A retake costs {money}. Pay online to unlock one retake straight away.', { money })}
        </p>
        {cancelled && !pay.isPending && (
          <p className="text-muted-foreground">{t('Payment cancelled. Nothing was charged.')}</p>
        )}
        {offline ? (
          <p>
            {t(
              'Online payment isn’t available right now. Pay the 3D Golf team directly (for example by bank transfer); once they record your payment, you can start one retake.',
            )}
          </p>
        ) : (
          <div className="grid gap-2">
            <Button className="w-full sm:w-fit" disabled={busy} onClick={() => pay.mutate()}>
              {busy ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <CreditCard aria-hidden="true" />
              )}
              {busy ? t('Opening payment…') : t('Pay {money}', { money })}
            </Button>
            {error && error.status !== 401 && (
              <p className="text-sm text-destructive" role="alert">
                {t(error.message)}
              </p>
            )}
          </div>
        )}
      </AlertDescription>
    </Alert>
  )
}
