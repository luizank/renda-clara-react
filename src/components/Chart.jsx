export default function Chart({ points = [], label = 'Gráfico de evolução do investimento' }) {
  if (points.length < 2) return null

  const width = 640
  const height = 220
  const padding = { top: 12, right: 8, bottom: 24, left: 48 }
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const primary = points.map((point) => point.balance ?? point.price)
  const secondary = points.every((point) => Number.isFinite(point.invested))
    ? points.map((point) => point.invested)
    : []
  const minValue = points[0].price !== undefined
    ? Math.max(0, Math.min(...primary) - Math.max((Math.max(...primary) - Math.min(...primary)) * 0.12, 0.01))
    : 0
  const maxValue = Math.max(...primary, ...secondary, 1)
  const x = (index) => padding.left + (index / (points.length - 1)) * plotWidth
  const y = (value) => padding.top + ((maxValue - value) / (maxValue - minValue || 1)) * plotHeight
  const primaryLine = primary.map((value, index) => `${x(index)},${y(value)}`).join(' ')
  const secondaryLine = secondary.length
    ? secondary.map((value, index) => `${x(index)},${y(value)}`).join(' ')
    : ''
  const area = `${x(0)},${y(primary[0])} ${primaryLine} ${x(points.length - 1)},${padding.top + plotHeight} ${x(0)},${padding.top + plotHeight}`

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} preserveAspectRatio="none">
      {[0, 0.5, 1].map((fraction) => {
        const value = minValue + (maxValue - minValue) * fraction
        const position = y(value)
        return (
          <g key={fraction}>
            <line x1={padding.left} x2={width - padding.right} y1={position} y2={position} className="chart-grid-line" />
            <text x={padding.left - 7} y={position + 4} textAnchor="end" className="chart-axis-label">
              {value >= 1000000
                ? `R$ ${(value / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
                : value >= 1000
                  ? `R$ ${(value / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`
                  : `R$ ${Math.round(value).toLocaleString('pt-BR')}`}
            </text>
          </g>
        )
      })}
      <polygon points={area} className="chart-area" />
      {secondaryLine && <polyline points={secondaryLine} className="chart-invested-line" />}
      <polyline points={primaryLine} className="chart-primary-line" />
      <text x={padding.left} y={height - 5} className="chart-axis-label">Início</text>
      <text x={width - padding.right} y={height - 5} textAnchor="end" className="chart-axis-label">Fim</text>
    </svg>
  )
}
