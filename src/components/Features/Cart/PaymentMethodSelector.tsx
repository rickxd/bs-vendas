import type { PaymentMethod } from './cartTypes'

interface PaymentMethodSelectorProps {
  value: PaymentMethod
  onChange: (paymentMethod: PaymentMethod) => void
}

export function PaymentMethodSelector({
  value,
  onChange,
}: PaymentMethodSelectorProps) {
  return (
    <fieldset className="payment-method-selector">
      <legend>FORMA DE PAGAMENTO</legend>
      <label>
        <input
          type="radio"
          name="payment-method"
          value="pix"
          checked={value === 'pix'}
          onChange={() => onChange('pix')}
        />
        <span>Pix</span>
      </label>
      <label>
        <input
          type="radio"
          name="payment-method"
          value="creditCard"
          checked={value === 'creditCard'}
          onChange={() => onChange('creditCard')}
        />
        <span>Cartão de crédito</span>
      </label>
    </fieldset>
  )
}
