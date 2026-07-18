/**
 * Lightweight debug flag stub.
 * Enabled via `?debug=1` query param or `localStorage.flow_debug`.
 * Does not log keystrokes or sensitive input.
 */
export function initDebug(): boolean {
  const params = new URLSearchParams(window.location.search)
  const fromQuery = params.get('debug') === '1'
  let fromStorage = false
  try {
    fromStorage = window.localStorage.getItem('flow_debug') != null
  } catch {
    // localStorage may be unavailable
  }

  const enabled = fromQuery || fromStorage
  if (enabled) {
    console.info('[flow] debug enabled', { fromQuery, fromStorage })
  }
  return enabled
}
