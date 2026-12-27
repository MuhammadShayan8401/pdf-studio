import { useEffect, useState } from 'react'
import { TOOLS } from '../config/tools.js'

// The address holds the open tool, so Back and bookmarks work
const read = () => {
  const name = location.hash.slice(1)
  return name === 'tools' || name === 'about' || name === 'history' || Object.hasOwn(TOOLS, name) ? name : 'home'
}

export function useRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const follow = () => { setRoute(read()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  return route
}
