import { requestJson } from './http.js'

const quoteUrl = 'https://brapi.dev/api/v2/stocks/quote'

export async function fetchQuotes(symbols, signal) {
  const url = new URL(quoteUrl)
  url.searchParams.set('symbols', symbols.join(','))
  const payload = await requestJson(url, signal)
  if (!Array.isArray(payload.results)) {
    throw new Error('A resposta da API não contém cotações válidas.')
  }
  return payload.results.filter((item) =>
    item && typeof item.symbol === 'string' && item.data
  )
}

export async function searchStocks(query, page, signal) {
  const url = new URL('https://brapi.dev/api/quote/list')
  url.searchParams.set('search', query)
  url.searchParams.set('type', 'stock')
  url.searchParams.set('page', String(page))
  url.searchParams.set('limit', '10')
  const payload = await requestJson(url, signal)
  if (!Array.isArray(payload.stocks)) {
    throw new Error('A resposta da API não contém uma lista de ações válida.')
  }
  return {
    ...payload,
    stocks: payload.stocks.filter((stock) => stock && typeof stock === 'object'),
  }
}

export async function fetchStockHistory(symbol, range, interval, signal) {
  const url = new URL(`https://brapi.dev/api/quote/${encodeURIComponent(symbol)}`)
  url.searchParams.set('range', range)
  url.searchParams.set('interval', interval)
  const payload = await requestJson(url, signal)
  const rawHistory = payload.results?.[0]?.historicalDataPrice
  const points = Array.isArray(rawHistory)
    ? rawHistory
      .filter((point) => point && typeof point === 'object')
      .map((point) => ({
        date: Number(point.date),
        price: Number(point.adjustedClose ?? point.close),
      }))
      .filter((point) => Number.isFinite(point.date) && Number.isFinite(point.price) && point.price > 0)
      .sort((a, b) => a.date - b.date)
    : []
  if (points.length < 2) throw new Error('Não há pontos históricos suficientes para esse período.')
  return points
}
