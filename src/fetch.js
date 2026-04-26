// Retries 429 / 5xx responses with exponential backoff so transient rate
// limits and server hiccups don't surface as a stale watchlist or empty chart.
// From upstream's "Add retry logic with exponential backoff" commit, adapted
// to the batched / on-demand fetches in this app.
const RETRY_MAX = 5
const RETRY_BASE_MS = 1000

export async function fetchJsonWithRetry(url, attempt = 1) {
  const r = await fetch(url)
  if (r.status === 429 || r.status >= 500) {
    if (attempt < RETRY_MAX) {
      await new Promise(res =>
        setTimeout(res, RETRY_BASE_MS * 2 ** (attempt - 1))
      )
      return fetchJsonWithRetry(url, attempt + 1)
    }
    throw new Error(`HTTP ${r.status}`)
  }
  return r.json()
}
