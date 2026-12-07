const moneyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatMoney(value) {
  return moneyFormatter.format(value)
}

export function parseNumber(value) {
  if (value === '' || value === null || value === undefined) return 0
  const number = Number(String(value).trim().replace(',', '.'))
  return Number.isFinite(number) ? number : Number.NaN
}

export function monthlyRate(annualPercent) {
  return Math.pow(1 + annualPercent / 100, 1 / 12) - 1
}

export function simulateCompound({ initialAmount, monthlyContribution, interestRate, ratePeriod, months }) {
  const rate = ratePeriod === 'year'
    ? Math.pow(1 + interestRate / 100, 1 / 12) - 1
    : interestRate / 100
  let balance = initialAmount
  const points = [{ month: 0, balance, invested: initialAmount }]

  for (let month = 1; month <= months; month += 1) {
    balance = balance * (1 + rate) + monthlyContribution
    points.push({
      month,
      balance,
      invested: initialAmount + monthlyContribution * month,
    })
  }

  const totalInvested = initialAmount + monthlyContribution * months
  const years = Math.floor(months / 12)
  const remainingMonths = months % 12
  const periodLabel = remainingMonths === 0
    ? `${years} ${years === 1 ? 'ano' : 'anos'}`
    : years === 0
      ? `${months} ${months === 1 ? 'mês' : 'meses'}`
      : `${years} ${years === 1 ? 'ano' : 'anos'} e ${remainingMonths} ${remainingMonths === 1 ? 'mês' : 'meses'}`

  return {
    balance,
    totalInvested,
    interestEarned: balance - totalInvested,
    points,
    periodLabel,
  }
}

export function formatHistoryDate(timestamp, range) {
  const date = new Date(timestamp * 1000)
  const options = range === '1d'
    ? { hour: '2-digit', minute: '2-digit' }
    : range === '5d'
      ? { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
      : { day: '2-digit', month: '2-digit', year: 'numeric' }
  return date.toLocaleString('pt-BR', options)
}
