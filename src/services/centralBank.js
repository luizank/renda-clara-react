import { requestJson } from './http.js'

const rateSources = {
  selic: { label: 'Selic efetiva', series: '1178' },
  cdi: { label: 'CDI', series: '4389' },
}

export async function fetchReferenceRate(sourceKey, signal) {
  const source = rateSources[sourceKey]
  if (!source) throw new Error('A taxa selecionada não é válida.')

  const url = new URL(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${source.series}/dados/ultimos/10`)
  url.searchParams.set('formato', 'json')
  const observations = await requestJson(url, signal)
  if (!Array.isArray(observations)) {
    throw new Error('A resposta do Banco Central não contém uma série válida.')
  }

  const latest = observations
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const [day, month, year] = String(item.data).split('/').map(Number)
      const date = new Date(year, month - 1, day)
      const validDate = date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
      return { date, value: Number(item.valor), validDate }
    })
    .filter((item) => item.validDate && Number.isFinite(item.value) && item.value > 0)
    .sort((a, b) => b.date - a.date)[0]

  if (!latest) throw new Error('Não foi encontrada uma observação válida para essa taxa.')
  return { ...latest, label: source.label }
}
