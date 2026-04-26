import React from "react"
import { fetchJsonWithRetry } from "../fetch"

// Each range maps to a CryptoCompare histo endpoint + how many points to ask for.
// Charts are fetched on-demand (only when the user expands a row) so they don't
// add to the per-tick price refresh cost.
const RANGES = {
  "1D": { kind: "histohour", limit: 24, aggregate: 1 },
  "1W": { kind: "histohour", limit: 168, aggregate: 1 },
  "1M": { kind: "histoday", limit: 30, aggregate: 1 },
  "3M": { kind: "histoday", limit: 90, aggregate: 1 },
  "1Y": { kind: "histoday", limit: 365, aggregate: 1 },
  ALL: { kind: "histoday", limit: 2000, aggregate: 1 },
}

const W = 460
const H = 170

function chartPaths(values) {
  if (!values.length) return { stroke: "", fill: "" }
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const N = values.length
  const stroke = values
    .map((v, i) => {
      const x = (i / (N - 1)) * W
      const y = H - ((v - min) / span) * (H - 20) - 10
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")
  const fill = `${stroke} L${W},${H} L0,${H} Z`
  return { stroke, fill }
}

export default function Graph({
  from,
  to,
  rate,
  chgPct,
  high,
  low,
  volume,
  mktCap,
}) {
  const [range, setRange] = React.useState("1M")
  const [series, setSeries] = React.useState([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    const cfg = RANGES[range]
    if (!cfg) return
    let cancelled = false
    setLoading(true)
    const url = `https://min-api.cryptocompare.com/data/v2/${cfg.kind}?fsym=${encodeURIComponent(
      from
    )}&tsym=${encodeURIComponent(to)}&limit=${cfg.limit}&aggregate=${cfg.aggregate}`
    fetchJsonWithRetry(url)
      .then(json => {
        if (cancelled) return
        const data = json && json.Data && json.Data.Data
        if (Array.isArray(data)) {
          setSeries(data.map(d => Number(d.close)).filter(Number.isFinite))
        } else {
          setSeries([])
        }
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setSeries([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [from, to, range])

  const up = (chgPct ?? 0) >= 0
  const { stroke, fill } = chartPaths(series)

  const fmtRate = n => {
    if (n == null) return "—"
    if (n >= 1000) return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    if (n >= 1) return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })
    return Number(n.toFixed(4)).toString()
  }
  // Magnitude-aware formatter for the cramped 4-cell stats grid:
  // big numbers shed decimals, small numbers gain them, so visible width stays
  // bounded across BTC-scale values down to sub-cent fractions.
  const fmtRateShort = n => {
    if (n == null || !Number.isFinite(Number(n))) return "—"
    const v = Number(n)
    const abs = Math.abs(v)
    if (abs >= 1_000_000)
      return v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 })
    let max
    if (abs >= 10_000) max = 0
    else if (abs >= 100) max = 2
    else if (abs >= 1) max = 4
    else if (abs >= 0.01) max = 5
    else if (abs >= 0.0001) max = 6
    else max = 8
    return v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: max })
  }
  const fmtCompact = n =>
    n == null ? "—" : Number(n).toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 })

  return (
    <div className="expand" onClick={e => e.stopPropagation()}>
      <div className="chart-head">
        <span>{from}/{to} · {range}</span>
        <span className="price">{fmtRate(rate)} {to}</span>
      </div>
      <div className="chart-wrap">
        {loading || !series.length ? (
          <div className="chart-loading">
            {loading ? "Loading chart…" : "No data"}
          </div>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
            <g stroke="rgba(0,0,0,.18)" strokeDasharray="2 3">
              <line x1="0" y1="20" x2={W} y2="20" />
              <line x1="0" y1="60" x2={W} y2="60" />
              <line x1="0" y1="100" x2={W} y2="100" />
              <line x1="0" y1="140" x2={W} y2="140" />
            </g>
            <path
              d={fill}
              fill={up ? "rgba(31,122,58,.12)" : "rgba(200,52,30,.10)"}
              stroke="none"
            />
            <path
              d={stroke}
              fill="none"
              stroke={up ? "var(--up)" : "var(--down)"}
              strokeWidth="1.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <g fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#3A3A36">
              <text x="2" y="14">HIGH</text>
              <text x="2" y={H - 4}>LOW</text>
              <text x={W - 30} y="14">{up ? "▲" : "▼"}</text>
            </g>
          </svg>
        )}
        <div className="range">
          {Object.keys(RANGES).map(r => (
            <button
              key={r}
              className={r === range ? "on" : ""}
              onClick={() => setRange(r)}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="stats">
          <div>
            24H HIGH<b>{fmtRateShort(high)}</b>
          </div>
          <div>
            24H LOW<b>{fmtRateShort(low)}</b>
          </div>
          <div>
            VOL<b>{fmtCompact(volume)}</b>
          </div>
          <div>
            MKT<b>{fmtCompact(mktCap)}</b>
          </div>
        </div>
      </div>
    </div>
  )
}
