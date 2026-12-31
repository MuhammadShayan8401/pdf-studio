import { limited } from './_lib/limit.js'
import { createHandler } from '../mcp/http.js'
import * as store from '../mcp/store.js'

console.log = console.error
const handle = createHandler(store)
export const POST = request => limited(request, 'mcp', 60) ?? handle(request)
const notAllowed = () => new Response(null, { status: 405, headers: { Allow: 'POST' } })
export const GET = notAllowed
export const DELETE = notAllowed
