import React from "react"

const RatesContext = React.createContext({ rates: {}, error: null })

export const RatesProvider = RatesContext.Provider

export function useRate(from, to) {
  const { rates, error } = React.useContext(RatesContext)
  const raw = rates && rates[from] && rates[from][to]
  if (!raw) return { error }
  return {
    rate: raw.PRICE,
    chgPct: raw.CHANGEPCT24HOUR,
    chgAbs: raw.CHANGE24HOUR,
    high: raw.HIGH24HOUR,
    low: raw.LOW24HOUR,
    volume: raw.VOLUME24HOUR,
    mktCap: raw.MKTCAP,
    lastUpdate: raw.LASTUPDATE,
    error: null,
  }
}
