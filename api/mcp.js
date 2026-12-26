import { createHandler } from '../mcp/http.js'
import * as store from '../mcp/store.js'

console.log = console.error
export const POST = createHandler(store)
const notAllowed = () => new Response(null, { status: 405, headers: { Allow: 'POST' } })
export const GET = notAllowed
export const DELETE = notAllowed
