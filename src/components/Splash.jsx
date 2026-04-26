import React from "react"

// Initial-load splash, mirrors the PWA splash design. Stays mounted until the
// first rates payload lands (or a short minimum so it isn't a flash on a fast
// network), then fades out.
export default function Splash({ ready }) {
  const [hidden, setHidden] = React.useState(false)
  const [fadeOut, setFadeOut] = React.useState(false)

  React.useEffect(() => {
    if (!ready) return
    const t = setTimeout(() => setFadeOut(true), 0)
    const t2 = setTimeout(() => setHidden(true), 350)
    return () => {
      clearTimeout(t)
      clearTimeout(t2)
    }
  }, [ready])

  if (hidden) return null

  return (
    <div className={`splash ${fadeOut ? "splash--out" : ""}`} aria-hidden="true">
      <div className="splash-bar splash-top">
        <span className="splash-tag"><span className="splash-dot" />LIVE</span>
        <span className="splash-tag">LOADING…</span>
      </div>
      <div className="splash-mark">
        <svg viewBox="0 0 512 512" width="160" height="160">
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
        <div className="splash-title">RATIO WATCH</div>
        <div className="splash-sub">FX · CRYPTO · SINCE 2021</div>
      </div>
      <div className="splash-bar splash-bottom" />
    </div>
  )
}
