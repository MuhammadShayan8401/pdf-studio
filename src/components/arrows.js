// Up and Down move focus between the links and buttons inside a menu
export function onArrows(e) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  const items = [...e.currentTarget.querySelectorAll('input, a, button:not(:disabled)')]
  const at = items.indexOf(document.activeElement)
  items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
  e.preventDefault()
}
