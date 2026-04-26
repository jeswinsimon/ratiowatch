import React from "react"

const COMMON_FROM = ["BTC", "ETH", "SOL", "FTM", "DOGE", "XRP", "LINK"]
const COMMON_TO = ["USD", "EUR", "GBP", "JPY", "BTC", "ETH"]

export default function AddForm({ open, onClose, handleSubmit }) {
  const [amount, setAmount] = React.useState("1")
  const [from, setFrom] = React.useState("BTC")
  const [to, setTo] = React.useState("USD")

  React.useEffect(() => {
    if (open) {
      setAmount("1")
      setFrom("BTC")
      setTo("USD")
    }
  }, [open])

  const submit = () => {
    if (!from || !to) return
    const a = parseFloat(amount) || 1
    handleSubmit(from, to, a)
  }

  return (
    <div className={`sheet-bg ${open ? "on" : ""}`} onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>Add Pair</h2>
          <button className="close" onClick={onClose}>CANCEL ✕</button>
        </div>
        <div className="sheet-body">
          <div className="field">
            <label>Amount</label>
            <input
              value={amount}
              onChange={e => setAmount(e.target.value)}
              inputMode="decimal"
              placeholder="1.00"
            />
          </div>
          <div className="field">
            <label>From</label>
            <input
              value={from}
              onChange={e => setFrom(e.target.value.toUpperCase().slice(0, 5))}
              placeholder="BTC"
            />
          </div>
          <div className="chips">
            <span className="chip-label">Common base</span>
            {COMMON_FROM.map(c => (
              <button
                key={c}
                className={`chip ${from === c ? "on" : ""}`}
                onClick={() => setFrom(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label>To</label>
            <input
              value={to}
              onChange={e => setTo(e.target.value.toUpperCase().slice(0, 5))}
              placeholder="USD"
            />
          </div>
          <div className="chips">
            <span className="chip-label">Common quote</span>
            {COMMON_TO.map(c => (
              <button
                key={c}
                className={`chip ${to === c ? "on" : ""}`}
                onClick={() => setTo(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="preview">
          <span>{amount || "1"} {from} → ? {to}</span>
          <span className="lbl">PREVIEW</span>
        </div>
        <div className="sheet-foot">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={submit}>Add Pair →</button>
        </div>
      </div>
    </div>
  )
}
