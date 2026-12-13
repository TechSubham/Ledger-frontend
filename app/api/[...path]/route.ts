import { NextRequest } from 'next/server'

type RouteContext = {
  params: {
    path: string[]
  }
}

const hopByHopHeaders = new Set([
  'connection',
  'content-length',
  // Undici fetch transparently decompresses upstream response bodies. Do not
  // forward the original encoding header or the browser will decompress twice.
  'content-encoding',
  'host',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
])

function getApiBaseUrl(): string {
  return (process.env.API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')
}

function backendUrl(request: NextRequest, path: string[]): string {
  const url = new URL(request.url)
  const target = new URL(path.join('/'), `${getApiBaseUrl()}/`)
  target.search = url.search
  return target.toString()
}

function forwardedHeaders(request: NextRequest): Headers {
  const headers = new Headers()

  request.headers.forEach((value, key) => {
    if (!hopByHopHeaders.has(key.toLowerCase())) {
      headers.set(key, value)
    }
  })

  return headers
}

async function proxy(request: NextRequest, context: RouteContext): Promise<Response> {
  const method = request.method.toUpperCase()
  const body = method === 'GET' || method === 'HEAD' ? undefined : await request.arrayBuffer()
  const targetUrl = backendUrl(request, context.params.path)

  let upstream: Response
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: forwardedHeaders(request),
      body,
      cache: 'no-store',
      redirect: 'manual',
    })
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'connection failed'
    return Response.json(
      {
        error: `Unable to reach backend API (${getApiBaseUrl()}): ${detail}. Make sure the Go backend is running.`,
      },
      { status: 502 }
    )
  }

  const responseHeaders = new Headers()
  upstream.headers.forEach((value, key) => {
    if (!hopByHopHeaders.has(key.toLowerCase())) {
      responseHeaders.append(key, value)
    }
  })

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  })
}

export const dynamic = 'force-dynamic'

export const GET = proxy
export const POST = proxy
export const PUT = proxy
export const DELETE = proxy
export const OPTIONS = proxy
