const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError('O valor monetário precisa ser um número finito.')
  }

  return brlFormatter.format(value)
}
