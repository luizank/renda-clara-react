import { useState } from 'react'
import NumberField from './NumberField.jsx'
import { formatMoney, monthlyRate, parseNumber } from '../lib/finance.js'

const calculatorInfo = {
  retirement: { title: 'Aposentadoria', kicker: 'PLANEJE O FUTURO' },
  cash: { title: 'À vista ou a prazo', kicker: 'COMPARE AS FORMAS DE PAGAMENTO' },
  housing: { title: 'Financiamento ou aluguel', kicker: 'COMPARE OS CENÁRIOS' },
  milestone: { title: 'Metas de patrimônio', kicker: 'ACOMPANHE SUA META' },
}

const calculatorFields = {
  retirement: [
    { name: 'current', label: 'Quanto já tem investido?', prefix: 'R$', min: 0, step: 100 },
    { name: 'monthly', label: 'Quanto vai investir por mês?', prefix: 'R$', min: 0, step: 50 },
    { name: 'years', label: 'Por quantos anos vai investir?', min: 1, max: 100, step: 1, required: true, placeholder: 'Ex.: 30' },
    { name: 'rate', label: 'Rentabilidade estimada ao ano', suffix: '%', min: 0, max: 1000, required: true, placeholder: 'Ex.: 8' },
  ],
  cash: [
    { name: 'cashPrice', label: 'Preço à vista', prefix: 'R$', min: 0.01, required: true, placeholder: 'Ex.: 5.000' },
    { name: 'installment', label: 'Valor de cada parcela', prefix: 'R$', min: 0.01, required: true, placeholder: 'Ex.: 450' },
    { name: 'count', label: 'Número de parcelas', min: 1, max: 1200, step: 1, required: true, placeholder: 'Ex.: 12' },
    { name: 'rate', label: 'Rendimento que teria ao ano', suffix: '%', min: 0, max: 1000, required: true, placeholder: 'Ex.: 10' },
  ],
  housing: [
    { name: 'price', label: 'Valor do imóvel', prefix: 'R$', min: 0.01, required: true, placeholder: 'Ex.: 350.000' },
    { name: 'downpayment', label: 'Entrada disponível', prefix: 'R$', min: 0, required: true, placeholder: 'Ex.: 70.000' },
    { name: 'rent', label: 'Aluguel mensal comparável', prefix: 'R$', min: 0.01, required: true, placeholder: 'Ex.: 2.000' },
    { name: 'years', label: 'Prazo do financiamento (anos)', min: 1, max: 100, step: 1, required: true, placeholder: 'Ex.: 30' },
    { name: 'rate', label: 'Juros do financiamento ao ano', suffix: '%', min: 0, max: 1000, required: true, placeholder: 'Ex.: 10' },
  ],
  milestone: [
    { name: 'current', label: 'Quanto já tem investido?', prefix: 'R$', min: 0, step: 100 },
    { name: 'monthly', label: 'Quanto vai investir por mês?', prefix: 'R$', min: 0.01, required: true, placeholder: 'Ex.: 1.000' },
    { name: 'rate', label: 'Rentabilidade estimada ao ano', suffix: '%', min: 0, max: 1000, required: true, placeholder: 'Ex.: 10' },
  ],
}

function durationLabel(months) {
  const years = Math.floor(months / 12)
  const remaining = months % 12
  if (!years) return `${remaining} ${remaining === 1 ? 'mês' : 'meses'}`
  if (!remaining) return `${years} ${years === 1 ? 'ano' : 'anos'}`
  return `${years} ${years === 1 ? 'ano' : 'anos'} e ${remaining} ${remaining === 1 ? 'mês' : 'meses'}`
}

function calculate(key, values, target) {
  const rate = monthlyRate(values.rate)
  if (key === 'retirement') {
    const months = values.years * 12
    let balance = values.current
    for (let month = 0; month < months; month += 1) balance = balance * (1 + rate) + values.monthly
    const contributed = values.current + values.monthly * months
    return {
      title: 'Estimativa ao se aposentar',
      metrics: [['Patrimônio estimado', formatMoney(balance)], ['Total que saiu do seu bolso', formatMoney(contributed)], ['Renda mensal estimada*', formatMoney(balance * rate)]],
      note: '*Renda aproximada pelo rendimento mensal do saldo, sem resgatar o principal. Simulação nominal, com taxa constante e sem impostos ou inflação.',
    }
  }
  if (key === 'cash') {
    const total = values.installment * values.count
    const presentValue = rate === 0 ? total : values.installment * (1 - Math.pow(1 + rate, -values.count)) / rate
    const difference = Math.abs(values.cashPrice - presentValue)
    return {
      title: difference < 0.01 ? 'As opções têm custo presente semelhante.' : presentValue < values.cashPrice ? 'Parcelar pode ser mais vantajoso considerando o rendimento informado.' : 'Pagar à vista pode ser mais vantajoso considerando o rendimento informado.',
      metrics: [['Preço à vista', formatMoney(values.cashPrice)], ['Total nominal parcelado', formatMoney(total)], ['Valor presente das parcelas*', formatMoney(presentValue)], ['Diferença estimada', formatMoney(difference)]],
      note: '*O valor presente desconta as parcelas pelo rendimento mensal equivalente à taxa anual informada. Considere também tarifas, reajustes e condições reais de pagamento.',
    }
  }
  if (key === 'housing') {
    const principal = values.price - values.downpayment
    const months = values.years * 12
    const payment = rate === 0 ? principal / months : principal * rate / (1 - Math.pow(1 + rate, -months))
    return {
      title: payment <= values.rent ? 'A parcela estimada cabe abaixo do aluguel informado.' : 'A parcela estimada fica acima do aluguel informado.',
      metrics: [['Valor financiado', formatMoney(principal)], ['Parcela mensal estimada', formatMoney(payment)], ['Aluguel acumulado no período', formatMoney(values.rent * months)], ['Entrada + parcelas estimadas', formatMoney(values.downpayment + payment * months)]],
      note: 'Estimativa simplificada: não inclui seguros, taxas, condomínio, manutenção, reajuste do aluguel nem o valor do imóvel ao fim do financiamento. Compare as condições reais antes de decidir.',
    }
  }
  let balance = values.current
  let months = 0
  while (balance < target && months < 1200) {
    balance = balance * (1 + rate) + values.monthly
    months += 1
  }
  if (balance < target) {
    return {
      title: 'Meta não alcançada no período simulado',
      metrics: [['Meta escolhida', formatMoney(target)], ['Saldo após 100 anos', formatMoney(balance)]],
      note: 'Com os valores informados, a meta não foi alcançada em até 100 anos. Aumentar os aportes ou rever as premissas pode alterar a estimativa.',
    }
  }
  return {
    title: values.current >= target ? 'Você já alcançou essa meta!' : `Estimativa para chegar a ${formatMoney(target)}`,
    metrics: [['Tempo estimado', durationLabel(months)], ['Saldo estimado ao alcançar a meta', formatMoney(balance)], ['Total aportado', formatMoney(values.current + values.monthly * months)]],
    note: 'Simulação nominal com rendimento constante, aportes no fim de cada mês e sem considerar impostos ou inflação. Rentabilidade futura pode variar.',
  }
}

export default function CalculatorsPage() {
  const [active, setActive] = useState('retirement')
  const [valuesByCalculator, setValuesByCalculator] = useState({})
  const [target, setTarget] = useState(1000000)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const values = valuesByCalculator[active] || {}

  function selectCalculator(key) {
    setActive(key)
    setError('')
    setResult(null)
  }

  function submit(event) {
    event.preventDefault()
    const parsed = Object.fromEntries(
      calculatorFields[active].map((field) => [field.name, parseNumber(values[field.name] ?? '')]),
    )
    const invalid = calculatorFields[active].some((field) => {
      const raw = values[field.name] ?? ''
      const value = parsed[field.name]
      return (field.required && raw === '') ||
        (raw !== '' && (!Number.isFinite(value) || value < Number(field.min ?? 0) || value > Number(field.max ?? Infinity))) ||
        (field.step === 1 && raw !== '' && !Number.isInteger(value))
    })
    if (invalid) {
      setError('Confira os campos destacados e corrija os valores para continuar.')
      setResult(null)
      return
    }
    if (active === 'retirement' && parsed.current === 0 && parsed.monthly === 0) {
      setError('Informe um saldo atual ou um aporte mensal para simular a aposentadoria.')
      setResult(null)
      return
    }
    if (active === 'housing' && parsed.downpayment > parsed.price) {
      setError('A entrada não pode ser maior que o valor do imóvel.')
      setResult(null)
      return
    }
    setError('')
    setResult(calculate(active, parsed, target))
  }

  const info = calculatorInfo[active]

  return (
    <div className="page-shell page-screen calculators-screen">
      <section className="intro" aria-labelledby="calculators-page-title">
        <p className="eyebrow"><span className="eyebrow-line" /> FERRAMENTAS FINANCEIRAS</p>
        <h1 id="calculators-page-title">Escolha uma <span>calculadora.</span></h1>
        <p className="intro-copy">Simule decisões financeiras do dia a dia e compare cenários antes de escolher.</p>
      </section>
      <section className="calculator-card calculator-library" aria-labelledby="calculator-library-title">
        <div className="card-heading"><div><p className="section-kicker">QUAL É O SEU OBJETIVO?</p><h2 id="calculator-library-title">Outras calculadoras</h2></div></div>
        <div className="calculator-options" role="group" aria-label="Escolha uma calculadora">
          {Object.entries(calculatorInfo).map(([key, item]) => (
            <button key={key} className="calculator-option" type="button" aria-pressed={active === key} onClick={() => selectCalculator(key)}>
              <span className="calculator-option-icon" aria-hidden="true">{key === 'retirement' ? '⌁' : key === 'cash' ? '↔' : key === 'housing' ? '⌂' : '↗'}</span>
              <strong>{item.title}</strong>
              <span>{key === 'retirement' ? 'Estime quanto seu patrimônio pode crescer até a aposentadoria.' : key === 'cash' ? 'Compare o desconto à vista com o custo de parcelar.' : key === 'housing' ? 'Compare a parcela estimada do imóvel com o aluguel.' : 'Descubra quando pode alcançar suas metas de patrimônio.'}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="calculator-card additional-calculator" aria-live="polite">
        <div className="additional-calculator-heading"><div><p className="section-kicker">{info.kicker}</p><h2>{info.title}</h2></div></div>
        <form className="additional-calculator-form" noValidate onSubmit={submit}>
          {active === 'milestone' && (
            <div className="milestone-targets" role="group" aria-label="Escolha uma meta">
              {[10000, 100000, 500000, 1000000].map((amount) => (
                <button key={amount} type="button" aria-pressed={target === amount} onClick={() => { setTarget(amount); setResult(null) }}>
                  {amount === 1000000 ? 'R$ 1 milhão' : `R$ ${amount.toLocaleString('pt-BR')}`}
                </button>
              ))}
            </div>
          )}
          <div className="fields-grid">
            {calculatorFields[active].map((field) => (
              <NumberField
                key={field.name}
                label={field.label}
                name={`additional-${field.name}`}
                value={values[field.name] ?? ''}
                onChange={(event) => setValuesByCalculator((current) => ({
                  ...current,
                  [active]: { ...current[active], [field.name]: event.target.value },
                }))}
                min={field.min}
                max={field.max}
                step={field.step ?? 'any'}
                placeholder={field.placeholder}
                prefix={field.prefix}
                suffix={field.suffix}
                required={field.required}
              />
            ))}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="calculate-button" type="submit">
            {active === 'retirement' ? 'Calcular estimativa' : active === 'cash' ? 'Comparar opções' : active === 'housing' ? 'Comparar cenários' : 'Descobrir quanto tempo leva'}
            <span aria-hidden="true">→</span>
          </button>
        </form>
        {result && (
          <section className="additional-results" aria-live="polite">
            <p className="section-kicker">ESTIMATIVA</p>
            <h3>{result.title}</h3>
            <div className="additional-result-values">
              {result.metrics.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
            </div>
            <p className="additional-result-note">{result.note}</p>
          </section>
        )}
      </section>
    </div>
  )
}
