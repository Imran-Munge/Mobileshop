const ALLOWED_PREFIXES = ['rest/v1/', 'auth/v1/', 'storage/v1/']

const STRIPPED_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'accept-encoding',
  'keep-alive',
  'te',
  'trailer',
  'upgrade',
  'forwarded',
  'via',
])

const STRIPPED_RESPONSE_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'keep-alive',
])

function shouldForwardRequestHeader(name: string): boolean {
  const lower = name.toLowerCase()
  if (STRIPPED_REQUEST_HEADERS.has(lower)) return false
  if (lower.startsWith('x-vercel-') || lower.startsWith('x-forwarded-') || lower.startsWith('cf-')) return false
  return true
}

export default {
  async fetch(request: Request): Promise<Response> {
    const supabaseUrl = (
      process.env.SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      'https://ijlxnklbrksbezphhdsb.supabase.co'
    ).replace(/\/+$/, '')

    const reqUrl = new URL(request.url)
    const queryPath = reqUrl.searchParams.getAll('__sb_path').join('/').replace(/^\/+/, '')
    // Vercel rewrites /api/sb/<path> to /api/sb?__sb_path=<path>.
    // Strip only this routing parameter; preserve the original query bytes
    // so PostgREST filters are not decoded and re-encoded by URLSearchParams.
    const rawQuery = request.url.includes('?')
      ? request.url.slice(request.url.indexOf('?') + 1)
      : ''
    const forwardedQuery = rawQuery
      .split('&')
      .filter(Boolean)
      .filter((part) => {
        const rawName = part.split('=', 1)[0].replace(/\+/g, ' ')
        try {
          return decodeURIComponent(rawName) !== '__sb_path'
        } catch {
          // Keep malformed query keys unchanged; let Supabase return the
          // appropriate validation error rather than silently dropping data.
          return true
        }
      })
      .join('&')

    const rawPath = queryPath || reqUrl.pathname.replace(/^\/api\/sb\/?/, '')
    const normalizedPath = new URL(`https://proxy.local/${rawPath}`).pathname.replace(/^\/+/, '')

    if (!ALLOWED_PREFIXES.some(prefix => normalizedPath.startsWith(prefix))) {
      return Response.json({ error: 'Not found' }, { status: 404 })
    }

    const search = forwardedQuery ? `?${forwardedQuery}` : ''
    const targetUrl = `${supabaseUrl}/${normalizedPath}${search}`

    const outgoingHeaders = new Headers()
    request.headers.forEach((value, key) => {
      if (shouldForwardRequestHeader(key)) outgoingHeaders.set(key, value)
    })

    let body: ArrayBuffer | undefined
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const buf = await request.arrayBuffer()
      if (buf.byteLength > 0) body = buf
    }

    try {
      const upstream = await fetch(targetUrl, {
        method: request.method,
        headers: outgoingHeaders,
        body,
        redirect: 'manual',
      })

      const responseHeaders = new Headers()
      upstream.headers.forEach((value, key) => {
        if (!STRIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) {
          responseHeaders.set(key, value)
        }
      })

      const noBody = upstream.status === 204 || upstream.status === 205 || upstream.status === 304
      return new Response(noBody ? null : upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upstream request failed'
      return Response.json({ error: 'Supabase proxy error', message }, { status: 502 })
    }
  },
}
