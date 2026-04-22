import { Component } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend, Filler)

class ChartErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false } }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) {
      return <p style={{ fontSize: '13px', color: '#9ca3af', padding: '12px 0' }}>Chart could not be rendered — the data spec may be malformed.</p>
    }
    return this.props.children
  }
}

function hexAlpha(color, suffix) {
  if (typeof color === 'string' && /^#[0-9a-f]{3,8}$/i.test(color)) return color + suffix
  return color
}

function ChartContent({ spec }) {
  if (!spec) return null

  if (spec.type === 'table') {
    return (
      <div className="chart-preview">
        <div className="chart-title">{spec.title}</div>
        {spec.subtitle && <div className="chart-subtitle">{spec.subtitle}</div>}
        <table className="chart-table">
          <thead>
            <tr>{(spec.columns || []).map((c, i) => <th key={i}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {(spec.rows || []).map((row, i) => (
              <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <div className="chart-footer">dreamwell.ai</div>
      </div>
    )
  }

  const isLine = spec.type === 'line'

  const data = {
    labels: spec.labels || [],
    datasets: (spec.datasets || []).map(ds => ({
      label: ds.label,
      data: ds.data,
      backgroundColor: hexAlpha(ds.color, isLine ? '22' : 'cc'),
      borderColor: ds.color,
      borderWidth: 2,
      borderRadius: isLine ? 0 : 4,
      fill: isLine,
      tension: 0.35,
      pointRadius: isLine ? 4 : 0,
      pointBackgroundColor: ds.color
    }))
  }

  const options = {
    responsive: true,
    plugins: {
      legend: { display: (spec.datasets || []).length > 1, position: 'bottom' },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 12 } } },
      y: { grid: { color: '#f3f4f6' }, ticks: { font: { size: 12 } } }
    }
  }

  const ChartComponent = isLine ? Line : Bar

  return (
    <div className="chart-preview">
      <div className="chart-title">{spec.title}</div>
      {spec.subtitle && <div className="chart-subtitle">{spec.subtitle}</div>}
      <ChartComponent data={data} options={options} />
      <div className="chart-footer">dreamwell.ai</div>
    </div>
  )
}

export default function ChartPreview({ spec }) {
  return (
    <ChartErrorBoundary>
      <ChartContent spec={spec} />
    </ChartErrorBoundary>
  )
}
