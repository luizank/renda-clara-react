import { useEffect, useRef, useState } from 'react'
import Chart from './Chart.jsx'
import NumberField from './NumberField.jsx'
import { formatHistoryDate, formatMoney, parseNumber } from '../lib/finance.js'
import { fetchQuotes, fetchStockHistory, searchStocks as searchStocksApi } from '../services/brapi.js'

const featuredSymbols = ['PETR4', 'VALE3', 'ITUB4', 'MGLU3']
const ranges = {
  '1d': { label: '1D', interval: '5m' },
  '5d': { label: '5D', interval: '30m' },
  '1mo': { label: '1M', interval: '1d' },
  '1y': { label: '1A', interval: '1d' },
  '5y': { label: '5A', interval: '1mo' },
}

function StockCard({ quote, selected, onSelect }) {
  const data = quote.data
  const change = data.regularMarketChangePercent
  return (
    <article className="stock-item">
      <div className="stock-item-top">
        <div className="stock-identity">
          <strong className="stock-symbol">{quote.symbol}</strong>
          <span className="stock-name">{data.longName || data.shortName || quote.symbol}</span>
        </div>
        <span className={`stock-change${change > 0 ? ' is-positive' : ''}`}>
          {Number.isFinite(change)
            ? `${change > 0 ? '+' : ''}${change.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
            : 'Variação indisponível'}
        </span>
      </div>
      <div className="stock-price-line">
        <strong className="stock-price">
          {Number.isFinite(data.regularMarketPrice) ? formatMoney(data.regularMarketPrice) : 'Preço indisponível'}
        </strong>
        <button className="stock-select-button" type="button" onClick={() => onSelect(quote)} aria-pressed={selected}>
          {selected ? 'Ação selecionada' : 'Ver histórico'}
        </button>
      </div>
      <p className="stock-quote-time">
        {data.regularMarketTime
          ? `Cotação em ${new Date(data.regularMarketTime).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
          : 'Cotação resumida da busca'}
      </p>
    </article>
  )
}

export default function StocksPage() {
  const [quotes, setQuotes] = useState([])
  const [quoteStatus, setQuoteStatus] = useState('Carregando cotações...')
  const [quotesLoading, setQuotesLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [searchState, setSearchState] = useState(null)
  const [selectedStock, setSelectedStock] = useState(null)
  const [range, setRange] = useState('1mo')
  const [history, setHistory] = useState([])
  const [historyStatus, setHistoryStatus] = useState('')
  const [investment, setInvestment] = useState('')
  const [simulation, setSimulation] = useState(null)
  const [formError, setFormError] = useState('')
  const searchController = useRef(null)
  const searchRequestId = useRef(0)
  const refreshController = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12000)
    async function loadFeaturedQuotes() {
      try {
        const received = await fetchQuotes(featuredSymbols, controller.signal)
        setQuotes(received)
        setQuoteStatus(received.length
          ? 'Cotações consultadas. O horário de cada cotação aparece no cartão.'
          : 'A API não encontrou cotações para os tickers selecionados.')
      } catch (error) {
        if (error.name !== 'AbortError' || timedOut) {
          const detail = timedOut
            ? 'a consulta excedeu 12 segundos.'
            : error instanceof TypeError
              ? 'não foi possível conectar à API.'
              : error.message
          setQuoteStatus(`Erro ao consultar cotações: ${detail}`)
        }
      } finally {
        window.clearTimeout(timeout)
        if (!controller.signal.aborted) setQuotesLoading(false)
      }
    }
    loadFeaturedQuotes()
    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [])

  useEffect(() => () => {
    searchRequestId.current += 1
    searchController.current?.abort()
    refreshController.current?.abort()
    refreshController.current = null
  }, [])

  useEffect(() => {
    if (!selectedStock) return undefined
    const controller = new AbortController()
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 15000)
    async function loadHistory() {
      setHistory([])
      setSimulation(null)
      setHistoryStatus(`Carregando histórico ${ranges[range].label}...`)
      try {
        const points = await fetchStockHistory(
          selectedStock.symbol,
          range,
          ranges[range].interval,
          controller.signal,
        )
        setHistory(points)
        setHistoryStatus(`${points.length} pontos históricos disponíveis.`)
      } catch (error) {
        if (error.name === 'AbortError') {
          if (timedOut) {
            setHistoryStatus('Não foi possível carregar este período: a consulta excedeu 15 segundos.')
          }
          return
        } else {
          const detail = error instanceof TypeError
            ? 'não foi possível conectar à API de histórico.'
            : error.message
          setHistoryStatus(`Não foi possível carregar este período: ${detail}`)
        }
      } finally {
        window.clearTimeout(timeout)
      }
    }
    loadHistory()
    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [selectedStock, range])

  async function refreshQuotes() {
    refreshController.current?.abort()
    const controller = new AbortController()
    refreshController.current = controller
    let timedOut = false
    setQuotesLoading(true)
    setQuoteStatus('Consultando a brapi.dev...')
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12000)
    try {
      const symbols = searchState?.query && quotes.length
        ? quotes.map((quote) => quote.symbol)
        : featuredSymbols
      const results = await fetchQuotes(symbols, controller.signal)
      if (results.length === 0) {
        throw new Error('A API não encontrou cotações para os tickers solicitados.')
      }
      setQuotes(results)
      setSelectedStock((current) =>
        current ? results.find((quote) => quote.symbol === current.symbol) || current : current
      )
      setQuoteStatus('Cotações atualizadas. O horário de cada cotação aparece no cartão.')
    } catch (error) {
      if (error.name !== 'AbortError' || timedOut) {
        const detail = timedOut
          ? 'a consulta excedeu 12 segundos.'
          : error instanceof TypeError
            ? 'não foi possível conectar à API.'
            : error.message
        setQuoteStatus(`Erro ao atualizar cotações: ${detail}`)
      }
    } finally {
      window.clearTimeout(timeout)
      if (refreshController.current === controller) {
        refreshController.current = null
        setQuotesLoading(false)
      }
    }
  }

  async function searchStocks(event, page = 1, append = false) {
    event?.preventDefault()
    const term = query.trim()
    if (term.length < 2) {
      setQuoteStatus('Digite pelo menos 2 caracteres de um ticker ou nome de empresa.')
      return
    }
    searchController.current?.abort()
    const requestId = ++searchRequestId.current
    const controller = new AbortController()
    searchController.current = controller
    setQuotesLoading(true)
    setQuoteStatus(`Buscando ações para “${term}”...`)
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12000)
    try {
      const payload = await searchStocksApi(term, page, controller.signal)
      if (requestId !== searchRequestId.current) return
      const results = payload.stocks
        .filter((stock) => typeof stock.stock === 'string' && stock.stock)
        .map((stock) => ({
          symbol: stock.stock.toUpperCase(),
          data: {
            shortName: stock.stock.toUpperCase(),
            longName: stock.name || stock.stock.toUpperCase(),
            regularMarketPrice: Number.isFinite(Number(stock.close)) ? Number(stock.close) : null,
            regularMarketChangePercent: Number.isFinite(Number(stock.change)) ? Number(stock.change) : null,
            regularMarketTime: null,
          },
        }))
      setQuotes((current) => append ? [...current, ...results] : results)
      setSearchState({
        query: term,
        page,
        totalPages: Number(payload.totalPages) || 1,
        hasMore: Boolean(payload.hasNextPage),
      })
      setQuoteStatus(results.length
        ? `${Number(payload.totalCount || results.length).toLocaleString('pt-BR')} resultado(s) para “${term}” • página ${page} de ${Number(payload.totalPages) || 1}.`
        : `Nenhuma ação encontrada para “${term}”. Tente um ticker ou nome diferente.`)
    } catch (error) {
      if (requestId === searchRequestId.current) {
        if (error.name !== 'AbortError' || timedOut) {
          const detail = timedOut
            ? 'a busca excedeu 12 segundos.'
            : error instanceof TypeError
              ? 'não foi possível conectar à busca de ações.'
              : error.message
          setQuoteStatus(`Erro ao buscar ações: ${detail}`)
        }
      }
    } finally {
      window.clearTimeout(timeout)
      if (requestId === searchRequestId.current) setQuotesLoading(false)
    }
  }

  function chooseStock(quote) {
    if (!Number.isFinite(quote.data.regularMarketPrice) || quote.data.regularMarketPrice <= 0) {
      setQuoteStatus(`Não há cotação válida disponível para ${quote.symbol}.`)
      return
    }
    setSelectedStock(quote)
    setRange('1mo')
    setInvestment('')
    setSimulation(null)
    setFormError('')
  }

  function calculateSimulation(event) {
    event.preventDefault()
    const amount = parseNumber(investment)
    if (!history.length || !Number.isFinite(amount) || amount <= 0) {
      setFormError('Informe um valor inicial maior que zero e aguarde o histórico da ação.')
      setSimulation(null)
      return
    }
    const first = history[0]
    const last = history[history.length - 1]
    const shares = amount / first.price
    const finalValue = shares * last.price
    if (!Number.isFinite(shares) || !Number.isFinite(finalValue)) {
      setFormError('O valor informado ultrapassa o limite numérico da simulação.')
      setSimulation(null)
      return
    }
    setFormError('')
    setSimulation({
      amount,
      finalValue,
      gain: finalValue - amount,
      shares,
      change: ((last.price / first.price) - 1) * 100,
    })
  }

  const firstPoint = history[0]
  const lastPoint = history[history.length - 1]

  return (
    <div className="page-shell page-screen stocks-screen">
      <section className="intro" aria-labelledby="stocks-page-title">
        <p className="eyebrow"><span className="eyebrow-line" /> COTAÇÕES E SIMULAÇÃO</p>
        <h1 id="stocks-page-title">Acompanhe o mercado.<br /><span>Simule possibilidades.</span></h1>
        <p className="intro-copy">Consulte cotações e veja como um valor investido teria variado conforme o período histórico selecionado.</p>
      </section>

      <div className="content-layout">
        <div className="main-column">
          <section className="calculator-card stocks-card" aria-labelledby="quotes-title">
            <div className="card-heading">
              <div><p className="section-kicker">MERCADO BRASILEIRO</p><h2 id="quotes-title">Cotações de ações</h2></div>
              <button className="refresh-button" type="button" onClick={refreshQuotes} disabled={quotesLoading}>↻ Atualizar</button>
            </div>
            <p className="market-note">Valores fornecidos pela <a href="https://brapi.dev/docs/acoes/cotacao" target="_blank" rel="noopener noreferrer">brapi.dev</a>. Busque por ticker ou nome da empresa. Cotações podem ter atraso.</p>
            <form className="ticker-form" onSubmit={(event) => searchStocks(event)}>
              <label className="sr-only" htmlFor="ticker-symbol">Buscar ação pelo ticker</label>
              <input id="ticker-symbol" name="symbol" type="text" maxLength="40" placeholder="Ticker ou nome da empresa" autoComplete="off" autoCapitalize="characters" value={query} onChange={(event) => setQuery(event.target.value)} />
              <button className="secondary-button" type="submit" disabled={quotesLoading}>Buscar ação</button>
            </form>
            <p className="field-hint ticker-help">Ex.: PETR4, VALE ou Petrobras. Resultados incluem ações disponíveis na API.</p>
            <p className={`api-status${quoteStatus.startsWith('Erro') || quoteStatus.startsWith('Nenhuma') ? ' is-error' : ''}`} role="status" aria-live="polite">{quoteStatus}</p>
            <div className="stock-grid" aria-live="polite">
              {quotes.map((quote) => (
                <StockCard
                  key={quote.symbol}
                  quote={quote}
                  selected={selectedStock?.symbol === quote.symbol}
                  onSelect={chooseStock}
                />
              ))}
            </div>
            {searchState?.hasMore && (
              <button className="load-more-button" type="button" disabled={quotesLoading} onClick={() => searchStocks(null, searchState.page + 1, true)}>
                Carregar mais resultados
              </button>
            )}

            {selectedStock && (
              <section className="stock-history" aria-labelledby="stock-history-title">
                <div className="stock-history-heading">
                  <div><p className="section-kicker">OSCILAÇÃO HISTÓRICA</p><h3 id="stock-history-title">{selectedStock.symbol} — {selectedStock.data.longName || selectedStock.data.shortName || selectedStock.symbol}</h3></div>
                  <strong className="history-current-price">{formatMoney(selectedStock.data.regularMarketPrice)}</strong>
                </div>
                <div className="history-periods" role="group" aria-label="Período do gráfico">
                  {Object.entries(ranges).map(([key, config]) => (
                    <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)}>{config.label}</button>
                  ))}
                </div>
                <p className={`history-status${historyStatus.startsWith('Não foi') ? ' is-error' : ''}`} role="status" aria-live="polite">{historyStatus}</p>
                {history.length > 1 && (
                  <>
                    <div className="history-summary">
                      <strong className={lastPoint.price < firstPoint.price ? 'is-negative' : ''}>
                        {`${((lastPoint.price / firstPoint.price - 1) * 100) >= 0 ? '+' : ''}${((lastPoint.price / firstPoint.price - 1) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}
                      </strong>
                      <span>{formatHistoryDate(firstPoint.date, range)} — {formatHistoryDate(lastPoint.date, range)}</span>
                    </div>
                    <div className="history-chart-wrap"><Chart points={history} label={`Histórico de preços de ${selectedStock.symbol}`} /></div>
                  </>
                )}
                <p className="field-hint history-source">Oscilação calculada entre o primeiro e o último fechamento ajustado disponível no período. No intradiário, usa o último preço negociado retornado pela API.</p>
              </section>
            )}
          </section>

          <section className="calculator-card simulation-card" aria-labelledby="stock-simulation-title">
            <div className="card-heading">
              <div><p className="section-kicker">SIMULAÇÃO EDUCATIVA</p><h2 id="stock-simulation-title">E se você investisse?</h2></div>
              <span className="calculator-icon" aria-hidden="true">↗</span>
            </div>
            <p className="selected-stock-note">
              {selectedStock
                ? `${selectedStock.symbol} — ${selectedStock.data.longName || selectedStock.data.shortName || selectedStock.symbol}. ${history.length > 1 ? 'Informe um valor para simular a variação histórica.' : historyStatus}`
                : 'Escolha uma ação acima para usar a cotação atual na simulação.'}
            </p>
            <form id="stock-simulation-form" noValidate onSubmit={calculateSimulation}>
              <div className="fields-grid">
                <NumberField label="Quanto teria investido?" name="stock-investment" value={investment} onChange={(event) => setInvestment(event.target.value)} min="0.01" step="any" placeholder="Ex.: 1.000" prefix="R$" hint="O valor é aplicado ao início do período selecionado no gráfico." />
                <div className="field">
                  <label htmlFor="stock-return">Variação no período selecionado (%)</label>
                  <div className="input-with-select">
                    <input id="stock-return" type="text" readOnly value={simulation ? `${simulation.change.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%` : history.length > 1 ? `${((lastPoint.price / firstPoint.price - 1) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%` : ''} placeholder="Selecione uma ação" />
                  </div>
                  <span className="field-hint">Preenchido conforme o filtro selecionado no gráfico</span>
                </div>
              </div>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <button className="calculate-button" type="submit" disabled={!selectedStock || history.length < 2}>Calcular valor neste período <span aria-hidden="true">→</span></button>
            </form>
            {simulation && (
              <section className="stock-results" aria-live="polite" aria-labelledby="stock-result-title">
                <div className="results-heading">
                  <div><p className="section-kicker">SIMULAÇÃO COM DADOS HISTÓRICOS</p><h3 id="stock-result-title">Como o valor teria variado</h3></div>
                  <span className="results-period">{ranges[range].label} • {formatHistoryDate(firstPoint.date, range)} — {formatHistoryDate(lastPoint.date, range)}</span>
                </div>
                <div className="result-total"><span>Valor ao fim do período</span><strong>{formatMoney(simulation.finalValue)}</strong></div>
                <div className="result-breakdown">
                  <div><span className="breakdown-label">Valor inicial</span><strong>{formatMoney(simulation.amount)}</strong></div>
                  <div><span className="breakdown-label">Ganho ou perda</span><strong>{formatMoney(simulation.gain)}</strong></div>
                  <div><span className="breakdown-label">Ações compradas no início</span><strong>{simulation.shares.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ações</strong></div>
                </div>
                <p className="disclaimer">Simulação retrospectiva: usa a variação observada no período selecionado para mostrar como o valor teria mudado. O desempenho passado não prevê retornos futuros. Não considera impostos ou taxas e pressupõe compra fracionária.</p>
              </section>
            )}
          </section>
        </div>
        <aside className="ad-slot" aria-label="Espaço publicitário"><div className="ad-label">PUBLICIDADE</div><div className="ad-content"><span className="ad-sparkle" aria-hidden="true">✳</span><strong>Seu anúncio<br />pode estar aqui</strong><span>Um espaço para boas ideias.</span></div><span className="ad-size">300 × 250</span></aside>
      </div>
    </div>
  )
}
