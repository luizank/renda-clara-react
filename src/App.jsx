import { useEffect, useRef, useState } from 'react'
import CalculatorsPage from './components/CalculatorsPage.jsx'
import Chart from './components/Chart.jsx'
import NumberField from './components/NumberField.jsx'
import StocksPage from './components/StocksPage.jsx'
import { formatMoney, parseNumber, simulateCompound } from './lib/finance.js'
import { fetchReferenceRate as getReferenceRate } from './services/centralBank.js'

const screens = {
  '#acoes': 'stocks',
  '#calculadoras': 'calculators',
}

function Header({ screen }) {
  const links = [
    { href: '#inicio', id: 'home', label: 'Juros compostos' },
    { href: '#calculadoras', id: 'calculators', label: 'Calculadoras' },
    { href: '#acoes', id: 'stocks', label: 'Ações' },
  ]

  return (
    <header className="site-header">
      <a className="brand" href="#inicio" aria-label="Renda Clara — página inicial">
        <span className="brand-mark" aria-hidden="true">r.</span>
        <span>renda<span className="brand-light">clara</span></span>
      </a>
      <nav className="site-nav" aria-label="Navegação principal">
        {links.map((link) => (
          <a
            key={link.id}
            href={link.href}
            aria-current={screen === link.id ? 'page' : undefined}
          >
            {link.label}
          </a>
        ))}
      </nav>
      <span className="header-note">
        <span className="status-dot" /> Planeje hoje. Cresça no seu tempo.
      </span>
    </header>
  )
}

function AdSlot() {
  return (
    <aside className="ad-slot" aria-label="Espaço publicitário">
      <div className="ad-label">PUBLICIDADE</div>
      <div className="ad-content">
        <span className="ad-sparkle" aria-hidden="true">✳</span>
        <strong>Seu anúncio<br />pode estar aqui</strong>
        <span>Um espaço para boas ideias.</span>
      </div>
      <span className="ad-size">300 × 250</span>
    </aside>
  )
}

function HomePage() {
  const [values, setValues] = useState({
    initialAmount: '',
    monthlyContribution: '',
    interestRate: '',
    ratePeriod: 'year',
    investmentPeriod: '',
    timePeriod: 'year',
  })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [rateSource, setRateSource] = useState('selic')
  const [rateStatus, setRateStatus] = useState('Pronto para consultar a última taxa disponível.')
  const [rateLoading, setRateLoading] = useState(false)
  const rateController = useRef(null)
  const valuesRef = useRef(values)

  useEffect(() => () => {
    rateController.current?.abort()
    rateController.current = null
  }, [])

  function updateValue(event) {
    const { name, value } = event.target
    const updatedValues = { ...valuesRef.current, [name]: value }
    valuesRef.current = updatedValues
    setValues(updatedValues)
  }

  function calculateValues(inputValues) {
    const amount = parseNumber(inputValues.initialAmount || '0')
    const contribution = parseNumber(inputValues.monthlyContribution || '0')
    const rate = parseNumber(inputValues.interestRate)
    const duration = parseNumber(inputValues.investmentPeriod)
    const maxDuration = inputValues.timePeriod === 'year' ? 100 : 1200

    if (
      !Number.isFinite(amount) || amount < 0 ||
      !Number.isFinite(contribution) || contribution < 0 ||
      !Number.isFinite(rate) || rate < 0 || rate > 1000 ||
      !Number.isInteger(duration) || duration < 1 || duration > maxDuration
    ) {
      setError('Confira os campos: informe uma taxa válida e um período entre 1 e ' + maxDuration + '.')
      setResult(null)
      return
    }

    setError('')
    const simulation = simulateCompound({
      initialAmount: amount,
      monthlyContribution: contribution,
      interestRate: rate,
      ratePeriod: inputValues.ratePeriod,
      months: inputValues.timePeriod === 'year' ? duration * 12 : duration,
    })
    if (!Number.isFinite(simulation.balance)) {
      setError('A projeção ultrapassa o limite numérico. Reduza a taxa ou o período.')
      setResult(null)
      return
    }
    setResult(simulation)
  }

  function calculate(event) {
    event.preventDefault()
    calculateValues(values)
  }

  async function handleFetchReferenceRate() {
    rateController.current?.abort()
    const controller = new AbortController()
    rateController.current = controller
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12000)
    setRateLoading(true)
    setRateStatus('Consultando a série diária no Banco Central...')

    try {
      const latest = await getReferenceRate(rateSource, controller.signal)
      const rate = latest.value.toString()
      const updatedValues = { ...valuesRef.current, interestRate: rate, ratePeriod: 'year' }
      valuesRef.current = updatedValues
      setValues(updatedValues)
      calculateValues(updatedValues)
      setRateStatus(
        `${latest.label}: ${latest.value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}% ao ano, observada em ${latest.date.toLocaleDateString('pt-BR')}. Fonte: Banco Central do Brasil.`,
      )
    } catch (requestError) {
      if (requestError.name !== 'AbortError' || timedOut) {
        const detail = timedOut
          ? 'A consulta excedeu 12 segundos.'
          : requestError instanceof TypeError
            ? 'Não foi possível acessar a API. Verifique a conexão.'
            : requestError.message
        setRateStatus(`Não foi possível obter a taxa: ${detail}`)
      }
    } finally {
      window.clearTimeout(timeout)
      if (rateController.current === controller) {
        rateController.current = null
        setRateLoading(false)
      }
    }
  }

  return (
    <div className="page-shell page-screen">
      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow"><span className="eyebrow-line" /> SIMULAÇÃO DE JUROS FIXOS</p>
        <h1 id="page-title">Seu futuro começa<br />com <span>um bom plano.</span></h1>
        <p className="intro-copy">
          Descubra como seus investimentos podem crescer com o tempo e com a força dos juros compostos.
        </p>
      </section>

      <div className="content-layout">
        <div className="main-column">
          <section className="calculator-card" aria-labelledby="calculator-title">
            <div className="card-heading">
              <div>
                <p className="section-kicker">SIMULE SEU INVESTIMENTO</p>
                <h2 id="calculator-title">Quanto você quer investir?</h2>
              </div>
              <span className="calculator-icon" aria-hidden="true">↗</span>
            </div>

            <form id="investment-form" noValidate onSubmit={calculate}>
              <div className="fields-grid">
                <NumberField
                  label="Quanto já tem para começar?"
                  name="initialAmount"
                  value={values.initialAmount}
                  onChange={updateValue}
                  prefix="R$"
                  min="0"
                  step="100"
                  placeholder="Ex.: 10.000"
                  hint="Também pode começar do zero"
                />
                <NumberField
                  label="Quanto vai investir por mês?"
                  name="monthlyContribution"
                  value={values.monthlyContribution}
                  onChange={updateValue}
                  prefix="R$"
                  min="0"
                  step="50"
                  placeholder="Ex.: 500"
                  hint="Aportes feitos no fim de cada mês"
                />
                <div className="field">
                  <label htmlFor="interestRate">Qual é a rentabilidade?</label>
                  <div className="input-with-select">
                    <input
                      id="interestRate"
                      name="interestRate"
                      type="number"
                      min="0"
                      max="1000"
                      step="any"
                      placeholder="Ex.: 10"
                      inputMode="decimal"
                      required
                      value={values.interestRate}
                      onChange={updateValue}
                    />
                    <span className="input-suffix">%</span>
                    <select name="ratePeriod" aria-label="Período da rentabilidade" value={values.ratePeriod} onChange={updateValue}>
                      <option value="year">ao ano</option>
                      <option value="month">ao mês</option>
                    </select>
                  </div>
                  <span className="field-hint">Informe uma taxa antes de impostos</span>
                  <div className="rate-source-controls">
                    <label className="sr-only" htmlFor="reference-rate">Taxa do Banco Central</label>
                    <select id="reference-rate" value={rateSource} onChange={(event) => setRateSource(event.target.value)}>
                      <option value="selic">Selic efetiva</option>
                      <option value="cdi">CDI</option>
                    </select>
                    <button className="rate-fetch-button" type="button" onClick={handleFetchReferenceRate} disabled={rateLoading}>
                      {rateLoading ? 'Consultando...' : 'Buscar taxa atual'}
                    </button>
                  </div>
                  <p className={`rate-source-status${rateStatus.startsWith('Não foi') ? ' is-error' : ''}`} role="status" aria-live="polite">{rateStatus}</p>
                  <p className="rate-source-note">Dado publicado, não em tempo real. A simulação mantém a taxa constante.</p>
                </div>
                <div className="field">
                  <label htmlFor="investmentPeriod">Por quanto tempo?</label>
                  <div className="input-with-select">
                    <input
                      id="investmentPeriod"
                      name="investmentPeriod"
                      type="number"
                      min="1"
                      max={values.timePeriod === 'year' ? '100' : '1200'}
                      step="1"
                      placeholder="Ex.: 10"
                      inputMode="numeric"
                      required
                      value={values.investmentPeriod}
                      onChange={updateValue}
                    />
                    <select name="timePeriod" aria-label="Unidade do período" value={values.timePeriod} onChange={updateValue}>
                      <option value="year">anos</option>
                      <option value="month">meses</option>
                    </select>
                  </div>
                  <span className="field-hint">Simulações de até 100 anos</span>
                </div>
              </div>

              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="calculate-button" type="submit">
                Calcular meu investimento <span aria-hidden="true">→</span>
              </button>
              <p className="privacy-note"><span aria-hidden="true" /> Seus dados ficam só neste dispositivo.</p>
            </form>

            {result && (
              <section className="results" aria-labelledby="results-title" aria-live="polite">
                <div className="results-heading">
                  <div>
                    <p className="section-kicker">OLHA SÓ O QUE PODE ACONTECER</p>
                    <h3 id="results-title">Seu investimento no futuro</h3>
                  </div>
                  <span className="results-period">{result.periodLabel}</span>
                </div>
                <div className="result-total">
                  <span>Montante estimado</span>
                  <strong>{formatMoney(result.balance)}</strong>
                </div>
                <div className="chart-wrap">
                  <Chart points={result.points} />
                  <div className="chart-legend">
                    <span><i className="legend-dot legend-invested" /> Total investido</span>
                    <span><i className="legend-dot legend-interest" /> Juros acumulados</span>
                  </div>
                </div>
                <div className="result-breakdown">
                  <div><span className="breakdown-label"><i className="breakdown-dot dot-invested" /> Do seu bolso</span><strong>{formatMoney(result.totalInvested)}</strong></div>
                  <div><span className="breakdown-label"><i className="breakdown-dot dot-interest" /> Juros ganhos</span><strong>{formatMoney(result.interestEarned)}</strong></div>
                </div>
                <p className="disclaimer">
                  Simulação ilustrativa, sem considerar impostos, inflação ou taxas. Rentabilidade passada não garante resultados futuros.
                </p>
              </section>
            )}
          </section>

          <section className="how-it-works" aria-labelledby="how-title">
            <div className="how-icon" aria-hidden="true">✳</div>
            <div>
              <h2 id="how-title">O tempo também investe com você.</h2>
              <p>Nos juros compostos, o rendimento de cada período se soma ao valor investido. Com aportes frequentes, até pequenas quantias podem crescer ao longo do tempo.</p>
              <p className="formula">Montante = investimento × (1 + taxa)<sup>tempo</sup></p>
            </div>
          </section>
        </div>
        <AdSlot />
      </div>
    </div>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <a className="footer-brand" href="#inicio" aria-label="Renda Clara, voltar ao início">
        <span className="brand-mark" aria-hidden="true">r.</span> renda<span className="brand-light">clara</span>
      </a>
      <div className="footer-credit">
        <strong>Desenvolvido por Luiz Fernando Ank</strong>
        <span>Engenharia de Software · UTFPR</span>
      </div>
      <a className="personal-link" href="https://luizank.github.io/site-pessoal/" target="_blank" rel="noopener noreferrer">
        Dê uma olhada no meu site pessoal! <span aria-hidden="true">↗</span>
      </a>
    </footer>
  )
}

export default function App() {
  const [screen, setScreen] = useState(() => screens[window.location.hash] || 'home')

  useEffect(() => {
    function syncScreen() {
      setScreen(screens[window.location.hash] || 'home')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', syncScreen)
    return () => window.removeEventListener('hashchange', syncScreen)
  }, [])

  useEffect(() => {
    document.title = screen === 'stocks'
      ? 'Ações e simulação — Renda Clara'
      : screen === 'calculators'
        ? 'Calculadoras financeiras — Renda Clara'
        : 'Renda Clara — Calculadora de juros compostos'
  }, [screen])

  return (
    <>
      <Header screen={screen} />
      <main>
        {screen === 'stocks' ? <StocksPage /> : null}
        {screen === 'calculators' ? <CalculatorsPage /> : null}
        {screen === 'home' ? <HomePage /> : null}
      </main>
      <Footer />
    </>
  )
}
