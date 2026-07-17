import { NextRequest } from 'next/server'

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8080'

type RouteContext = {
  params: {
    path: string[]
  }
}

const hopByHopHeaders = new Set([
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
])

function backendUrl(request: NextRequest, path: string[]): string {
  const url = new URL(request.url)
  const target = new URL(path.join('/'), `${API_BASE_URL.replace(/\/$/, '')}/`)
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

  const upstream = await fetch(backendUrl(request, context.params.path), {
    method,
    headers: forwardedHeaders(request),
    body,
    cache: 'no-store',
    redirect: 'manual',
  })

  const responseHeaders = new Headers()
  upstream.headers.forEach((value, key) => {
    if (!hopByHopHeaders.has(key.toLowerCase())) {
      responseHeaders.set(key, value)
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
