import React, { useState, useEffect, useMemo, useCallback } from "react"
import RatePanel from "./components/RatePanel"
import AddForm from "./components/AddForm"
import { useLocalStorage } from "./components/useLocalStorage"
import { RatesProvider } from "./components/RatesContext"
import { fetchJsonWithRetry } from "./fetch"
import { pairs as sampleData } from "./data"

const REFRESH_SECONDS = 60

const pairKey = p =>
  `${p.from}-${p.to}-${p.fromValue == null ? 1 : p.fromValue}`

// Build one batched CryptoCompare URL from the unique froms/tos in the watchlist
// so an N-pair list costs one request per refresh, not N.
function buildBatchUrl(pairs) {
  const froms = new Set()
  const tos = new Set()
  pairs.forEach(p => {
    if (p.from) froms.add(p.from)
    if (p.to) tos.add(p.to)
  })
  if (!froms.size || !tos.size) return null
  const f = encodeURIComponent([...froms].join(","))
  const t = encodeURIComponent([...tos].join(","))
  return `https://min-api.cryptocompare.com/data/pricemultifull?fsyms=${f}&tsyms=${t}`
}

export function App() {
  const [pairs, setPairs] = useLocalStorage("pairs", sampleData)
  const [editMode, setEditMode] = useState(false)
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState(null)
  const [sortMode, setSortMode] = useState("custom")
  const [tick, setTick] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(REFRESH_SECONDS)
  // Persisted so the watchlist paints instantly with last-known prices on
  // app load instead of showing a splash. Each row's "↻ Xs" timestamp tells
  // the user how stale the cache is until the network refresh lands.
  const [rates, setRates] = useLocalStorage("rates", {})
  const [fetchError, setFetchError] = useState(null)

  // Single batched fetch for all pairs; runs on mount, when pairs change, and
  // on each refresh tick.
  useEffect(() => {
    const url = buildBatchUrl(pairs)
    if (!url) return
    let cancelled = false
    fetchJsonWithRetry(url)
      .then(json => {
        if (cancelled) return
        if (json && json.Response === "Error") {
          setFetchError(json.Message || "Fetch error")
          return
        }
        setFetchError(null)
        // Only overwrite cached rates when we have a real payload — keeps
        // last-known prices visible if a refresh returns an unexpected shape.
        if (json && json.RAW) setRates(json.RAW)
      })
      .catch(err => {
        if (cancelled) return
        setFetchError(err && err.message ? err.message : "Network error")
      })
    return () => {
      cancelled = true
    }
  }, [pairs, tick])

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          setTick(t => t + 1)
          return REFRESH_SECONDS
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const addPair = (from, to, fromValue) => {
    setPairs([...pairs, { from, to, fromValue, api: "cc" }])
    setAdding(false)
  }

  const removePair = useCallback(
    index => {
      setPairs(prev => prev.filter((_, i) => i !== index))
    },
    [setPairs]
  )

  const sorted = useMemo(() => {
    const indexed = pairs.map((p, originalIndex) => ({ p, originalIndex }))
    const chgFor = p => {
      const r = rates[p.from] && rates[p.from][p.to]
      return r ? r.CHANGEPCT24HOUR : 0
    }
    if (sortMode === "gain") indexed.sort((a, b) => chgFor(b.p) - chgFor(a.p))
    else if (sortMode === "loss") indexed.sort((a, b) => chgFor(a.p) - chgFor(b.p))
    return indexed
  }, [pairs, sortMode, rates])

  const counts = useMemo(() => {
    let up = 0
    let down = 0
    pairs.forEach(p => {
      const r = rates[p.from] && rates[p.from][p.to]
      if (!r) return
      if (r.CHANGEPCT24HOUR >= 0) up += 1
      else down += 1
    })
    return { up, down }
  }, [pairs, rates])

  const refreshLabel = `00:${String(secondsLeft).padStart(2, "0")}`

  return (
    <RatesProvider value={{ rates, error: fetchError }}>
      <BodyClass active={editMode} className="removing" />
      <header className="app">
        <div>
          <div className="brand">
            <BrandMark />
            <div className="brand-name">Ratio Watch</div>
          </div>
        </div>
        <div className="meta">
          <div><span className="dot"></span>LIVE</div>
          <div>UPD {refreshLabel}</div>
        </div>
      </header>

      <div className="ribbon">
        <b>WATCHLIST</b>
        <span>{counts.up}↑ &nbsp; {counts.down}↓</span>
        <div className="seg" role="tablist" aria-label="Sort">
          <button
            className={sortMode === "custom" ? "on" : ""}
            onClick={() => setSortMode("custom")}
          >
            ORD
          </button>
          <button
            className={sortMode === "gain" ? "on" : ""}
            onClick={() => setSortMode("gain")}
          >
            GAIN
          </button>
          <button
            className={sortMode === "loss" ? "on" : ""}
            onClick={() => setSortMode("loss")}
          >
            LOSS
          </button>
        </div>
      </div>

      <div className="list">
        {sorted.map(({ p, originalIndex }, i) => {
          const id = pairKey(p)
          return (
            <RatePanel
              key={`${id}-${originalIndex}`}
              {...p}
              index={i}
              altRow={i % 2 === 1}
              editMode={editMode}
              open={openId === id}
              onToggle={() => setOpenId(openId === id ? null : id)}
              handleRemove={() => removePair(originalIndex)}
            />
          )
        })}
        {pairs.length === 0 && (
          <div className="empty">No pairs · tap + to add</div>
        )}
      </div>

      <div className="toolbar">
        <button onClick={() => setEditMode(e => !e)}>
          {editMode ? "Done" : "Remove"}
        </button>
        <button onClick={() => setOpenId(null)}>Collapse</button>
        <button className="primary" onClick={() => setAdding(true)}>
          <span className="plus"></span> Add Pair
        </button>
      </div>

      <AddForm
        open={adding}
        onClose={() => setAdding(false)}
        handleSubmit={addPair}
      />
    </RatesProvider>
  )
}

// Mint square + ratio "line up" trendline with a dot at the peak. Mirrors the
// PWA icon at /icons/icon.svg so the in-app mark, favicon, and home-screen
// icon all read as the same brand.
function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 512 512"
      width="22"
      height="22"
      aria-hidden="true"
    >
      <rect
        x="61.44" y="61.44" width="389.12" height="389.12"
        fill="#BFE7C8" stroke="#111111" strokeWidth="15.36"
      />
      <polyline
        points="122.88,348.16 194.56,286.72 256.00,317.44 327.68,194.56 389.12,163.84"
        fill="none" stroke="#111111" strokeWidth="15.36"
        strokeLinejoin="miter" strokeLinecap="square"
      />
      <circle cx="389.12" cy="163.84" r="17.92" fill="#111111" />
    </svg>
  )
}

// Toggles a class on document.body so the sticky `body.removing .row` rules in
// styles.css can reveal the per-row × button without each row knowing about it.
function BodyClass({ active, className }) {
  useEffect(() => {
    if (!active) return
    document.body.classList.add(className)
    return () => document.body.classList.remove(className)
  }, [active, className])
  return null
}
