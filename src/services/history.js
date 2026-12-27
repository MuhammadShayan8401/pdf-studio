// Saved only in this browser. File contents and passwords are never recorded.
const KEY = 'history', OFF = 'history-off', MAX = 100

export const readHistory = () => { try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] } }
export const historyOn = () => { try { return localStorage.getItem(OFF) !== '1' } catch { return false } }
export const setHistoryOn = on => { try { on ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, '1') } catch {} }

export function writeHistory(list) {
  // drop the oldest entries if the browser runs out of space
  for (let keep = Math.min(list.length, MAX); ; keep = Math.floor(keep / 2)) {
    try { return localStorage.setItem(KEY, JSON.stringify(list.slice(0, keep))) }
    catch { if (!keep) return }
  }
}

export function record(entry) {
  if (!historyOn()) return
  if (entry.a?.length > 20000) entry.a = `${entry.a.slice(0, 20000)}\n[Shortened]`
  writeHistory([{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, time: Date.now(), ...entry }, ...readHistory()])
}
