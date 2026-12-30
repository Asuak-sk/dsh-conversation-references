/** Owner-only HTTP routes used by the in-conversation reference tray. */

import { MAX_JSON_BYTES, MAX_UPLOAD_BYTES, ROUTE_PREFIX } from './constants.js'
import { MaterialsError } from './materials.js'

function sendJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.setHeader('content-length', String(body.byteLength))
  res.end(body)
}

function sendError(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code, message } })
}

function sendMethodNotAllowed(res, allowed) {
  res.setHeader('allow', allowed)
  sendError(res, 405, 'method-not-allowed', '不支持的请求方法')
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    let tooLarge = false
    let settled = false
    const settle = (error, value) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(value)
    }
    req.on('data', (chunk) => {
      total += chunk.byteLength
      if (total > limit) {
        tooLarge = true
        chunks.length = 0
        return
      }
      if (!tooLarge) chunks.push(chunk)
    })
    req.on('end', () => {
      if (tooLarge) {
        settle(new MaterialsError('too-large', '请求内容超过大小上限', 413))
      } else {
        settle(null, Buffer.concat(chunks))
      }
    })
    req.on('error', (error) => settle(new MaterialsError('bad-request', `请求读取失败：${error.message}`, 400)))
    req.on('aborted', () => settle(new MaterialsError('bad-request', '请求已中断', 400)))
  })
}

function requireJson(req, res) {
  const essence = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (essence !== 'application/json') {
    sendError(res, 415, 'unsupported-media-type', '请求必须使用 application/json')
    return false
  }
  return true
}

function queryOf(req) {
  try { return new URL(String(req.url), 'http://localhost').searchParams } catch { return new URLSearchParams() }
}

/** Build the exact Host routes for listing, reading, adding, retrying, and removing materials. */
export function createReferenceRoutes(service, logger) {
  const routes = []

  const wrap = (name, handler) => {
    routes.push({
      path: `${ROUTE_PREFIX}/${name}`,
      route: {
        kind: 'exact',
        auth: 'required',
        path: `${ROUTE_PREFIX}/${name}`,
        handler: async (req, res, peer) => {
          try {
            if (peer?.principal?.kind !== 'owner') {
              sendError(res, 403, 'forbidden', '只有桌面所有者可以管理对话参考资料')
              return
            }
            await handler(req, res)
          } catch (error) {
            if (res.headersSent || res.writableEnded) {
              if (!res.writableEnded) res.destroy()
              return
            }
            if (error instanceof MaterialsError) {
              sendError(res, error.status, error.code, error.message)
              return
            }
            logger?.warn?.(`reference-materials route "${name}" failed: ${error instanceof Error ? error.message : String(error)}`)
            sendError(res, 500, 'internal-error', '参考资料操作失败，请稍后重试')
          }
        },
      },
    })
  }

  wrap('list', async (req, res) => {
    if (req.method !== 'GET') return sendMethodNotAllowed(res, 'GET')
    const sessionId = queryOf(req).get('sessionId') ?? ''
    sendJson(res, 200, { ok: true, documents: service.list(sessionId) })
  })

  wrap('get', async (req, res) => {
    if (req.method !== 'GET') return sendMethodNotAllowed(res, 'GET')
    const query = queryOf(req)
    sendJson(res, 200, { ok: true, document: service.get(query.get('sessionId') ?? '', query.get('id') ?? '') })
  })

  wrap('add-url', async (req, res) => {
    if (req.method !== 'POST') return sendMethodNotAllowed(res, 'POST')
    if (!requireJson(req, res)) return
    const buffer = await readBody(req, MAX_JSON_BYTES)
    let payload
    try { payload = JSON.parse(buffer.toString('utf8')) } catch {
      sendError(res, 400, 'invalid-json', '请求 JSON 无效')
      return
    }
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      sendError(res, 400, 'invalid-json', '请求 JSON 无效')
      return
    }
    const document = await service.addUrl(payload.sessionId, payload.url)
    sendJson(res, 200, { ok: true, document })
  })

  wrap('upload', async (req, res) => {
    if (req.method !== 'POST') return sendMethodNotAllowed(res, 'POST')
    const query = queryOf(req)
    let raw
    try {
      raw = await readBody(req, MAX_UPLOAD_BYTES)
    } catch (error) {
      if (error instanceof MaterialsError && error.code === 'too-large') {
        throw new MaterialsError('too-large', `文件超过 ${MAX_UPLOAD_BYTES / 1024 / 1024} MB 的大小上限`, 413)
      }
      throw error
    }
    const bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
    const mime = String(req.headers['content-type'] ?? 'application/octet-stream')
    const document = await service.addFile(query.get('sessionId') ?? '', query.get('name') ?? '', bytes, mime)
    sendJson(res, 200, { ok: true, document })
  })

  wrap('remove', async (req, res) => {
    if (req.method !== 'POST') return sendMethodNotAllowed(res, 'POST')
    if (!requireJson(req, res)) return
    let payload
    try { payload = JSON.parse((await readBody(req, MAX_JSON_BYTES)).toString('utf8')) } catch {
      sendError(res, 400, 'invalid-json', '请求 JSON 无效')
      return
    }
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      sendError(res, 400, 'invalid-json', '请求 JSON 无效')
      return
    }
    const removed = await service.remove(payload.sessionId, payload.id)
    sendJson(res, 200, { ok: true, removed })
  })

  wrap('retry', async (req, res) => {
    if (req.method !== 'POST') return sendMethodNotAllowed(res, 'POST')
    if (!requireJson(req, res)) return
    let payload
    try { payload = JSON.parse((await readBody(req, MAX_JSON_BYTES)).toString('utf8')) } catch {
      sendError(res, 400, 'invalid-json', '请求 JSON 无效')
      return
    }
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      sendError(res, 400, 'invalid-json', '请求 JSON 无效')
      return
    }
    const document = await service.retry(payload.sessionId, payload.id)
    sendJson(res, 200, { ok: true, document })
  })

  return routes
}
