import React from "react"
import Graph from "./Graph"
import { useRate } from "./RatesContext"

const fmtAmt = n => {
  if (n == null) return ""
  if (Number(n) === 1) return "1"
  if (Number.isInteger(Number(n))) return Number(n).toLocaleString("en-US")
  const s = String(n)
  if (s.length <= 10) return s
  return Number(n).toFixed(8).replace(/0+$/, "").replace(/\.$/, "")
}

const fmtRate = n => {
  if (n == null) return "—"
  const v = Number(n)
  if (v >= 1000) return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  if (v >= 1) return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })
  return Number(v.toFixed(4)).toString()
}

const fmtSigned = n => {
  if (n == null || !Number.isFinite(Number(n))) return "—"
  const v = Number(n)
  const sign = v >= 0 ? "+" : "−"
  const abs = Math.abs(v)
  let val
  if (abs >= 1000) val = abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  else if (abs >= 1) val = abs.toFixed(2)
  else val = abs.toPrecision(2)
  return sign + val
}

const fmtUpdated = ts => {
  if (!ts) return "—"
  const seconds = Math.max(0, Math.floor(Date.now() / 1000 - ts))
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
  return `${Math.floor(seconds / 3600)}h`
}

function sparkPath(seed, w = 64, h = 28, trend = 0) {
  const N = 28
  let s = 0
  for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0
  const rand = () => {
    s = (1103515245 * s + 12345) >>> 0
    return (s & 0x7fffffff) / 0x7fffffff
  }
  const pts = []
  let v = 0.5
  for (let i = 0; i < N; i++) {
    v += (rand() - 0.5) * 0.18 + trend * 0.012
    v = Math.max(0.05, Math.min(0.95, v))
    pts.push(v)
  }
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  return pts
    .map((p, i) => {
      const x = (i / (N - 1)) * w
      const y = h - ((p - min) / (max - min || 1)) * (h - 2) - 1
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")
}

function Sparkline({ id, up }) {
  const d = React.useMemo(() => sparkPath(id, 64, 28, up ? 0.6 : -0.6), [id, up])
  return (
    <svg className="spark" viewBox="0 0 64 28" preserveAspectRatio="none">
      <path
        d={d}
        fill="none"
        stroke={up ? "var(--up)" : "var(--down)"}
        strokeWidth="1.4"
      />
    </svg>
  )
}

export default function RatePanel({
  from,
  to,
  fromValue = 1,
  editMode,
  open,
  index,
  altRow,
  showSparklines = true,
  showDeltaAmount = true,
  onToggle,
  handleRemove,
}) {
  const id = `${from}-${to}-${fromValue}`
  const {
    rate,
    chgPct,
    chgAbs,
    high,
    low,
    volume,
    mktCap,
    lastUpdate,
    error,
  } = useRate(from, to)

  const isLoading = rate == null && !error
  const scaledRate = rate != null ? Number(rate) * Number(fromValue || 1) : null
  const scaledChgAbs = chgAbs != null ? Number(chgAbs) * Number(fromValue || 1) : null
  const up = (chgPct ?? 0) >= 0

  const onClick = () => {
    if (editMode) {
      handleRemove()
      return
    }
    onToggle()
  }

  return (
    <div
      className={`row ${open ? "open" : ""} ${altRow ? "alt" : ""}`}
      onClick={onClick}
    >
      <button
        className="x"
        onClick={e => {
          e.stopPropagation()
          handleRemove()
        }}
        aria-label="Remove"
      >
        ×
      </button>
      <div className="idx">{String(index + 1).padStart(2, "0")}</div>
      <div className="body">
        <div className="pair-line">
          <span className="from">{fmtAmt(fromValue)}</span>
          <span className="ticker">{from}</span>
          <span className="eq">=</span>
          <span className="to">
            {error ? "ERR" : isLoading ? "…" : fmtRate(scaledRate)}
          </span>
          <span className="ticker">{to}</span>
        </div>
        <div className="meta-line">
          {error ? (
            <span className="delta down" title={error}>
              <span className="arr"></span>
              {String(error).slice(0, 24)}
            </span>
          ) : (
            <>
              <span className={`delta ${up ? "up" : "down"}`}>
                <span className="arr"></span>
                {fmtSigned(chgPct)}%
              </span>
              {showDeltaAmount && scaledChgAbs != null && (
                <span className="delta-amt">
                  {fmtSigned(scaledChgAbs)} {to}
                </span>
              )}
            </>
          )}
          <span className="updated">↻ {fmtUpdated(lastUpdate)}</span>
        </div>

        {open && !error && (
          <Graph
            from={from}
            to={to}
            rate={scaledRate}
            chgPct={chgPct}
            high={high != null ? Number(high) * Number(fromValue || 1) : null}
            low={low != null ? Number(low) * Number(fromValue || 1) : null}
            volume={volume}
            mktCap={mktCap}
          />
        )}
      </div>
      <div className="right-ind">
        {showSparklines && !open && <Sparkline id={id} up={up} />}
        <div className="chev">
          <span>{open ? "CLOSE" : "CHART"}</span>
          <span className="tri"></span>
        </div>
      </div>
    </div>
  )
}
