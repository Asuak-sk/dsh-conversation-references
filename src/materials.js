/** Durable, Session-scoped reference material operations over a storage domain. */

import { randomUUID } from 'node:crypto'
import {
  DOMAIN_NAME, DOMAIN_VERSION, MAX_FILE_NAME_LENGTH, MAX_UPLOAD_BYTES,
  MAX_URL_BYTES, MAX_URL_LENGTH, URL_TIMEOUT_MS,
} from './constants.js'
import {
  capText, charsetOf, decodeText, detectFormatFromFile, excerptOf, extractHtmlTitle,
  filenameFromDisposition, htmlToText, looksBinary, looksLikeHtml, looksLikePdf,
  titleFromUrl,
} from './extract.js'
import { extractPdfText } from './pdf.js'

const KINDS = new Set(['link', 'html', 'pdf', 'md', 'txt'])
const ORIGINS = new Set(['url', 'file'])
const FORMATS = new Set(['html', 'pdf', 'markdown', 'text'])
const STATUSES = new Set(['ready', 'error'])

/** Error with a stable code and HTTP status for the Host route. */
export class MaterialsError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'MaterialsError'
    this.code = code
    this.status = status
  }
}

/** Validate and return one stored document record; throws so the domain rejects corrupt state. */
export function validateDocument(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('document record must be an object')
  const strings = ['id', 'sessionId', 'kind', 'origin', 'format', 'title', 'source', 'status', 'excerpt', 'text']
  for (const key of strings) {
    if (typeof raw[key] !== 'string') throw new TypeError(`document.${key} must be a string`)
  }
  if (!KINDS.has(raw.kind)) throw new TypeError('document.kind is invalid')
  if (!ORIGINS.has(raw.origin)) throw new TypeError('document.origin is invalid')
  if (!FORMATS.has(raw.format)) throw new TypeError('document.format is invalid')
  if (!STATUSES.has(raw.status)) throw new TypeError('document.status is invalid')
  if (raw.id.length === 0 || raw.sessionId.length === 0) throw new TypeError('document identity is empty')
  for (const key of ['chars', 'originalBytes', 'createdAt', 'updatedAt']) {
    if (!Number.isFinite(raw[key]) || raw[key] < 0) throw new TypeError(`document.${key} must be a non-negative number`)
  }
  if (typeof raw.truncated !== 'boolean') throw new TypeError('document.truncated must be a boolean')
  if (raw.url !== undefined && typeof raw.url !== 'string') throw new TypeError('document.url must be a string')
  if (raw.error !== undefined && typeof raw.error !== 'string') throw new TypeError('document.error must be a string')
  if (raw.mime !== undefined && typeof raw.mime !== 'string') throw new TypeError('document.mime must be a string')
  if (raw.pages !== undefined && (!Number.isInteger(raw.pages) || raw.pages < 0)) throw new TypeError('document.pages must be an integer')
  return raw
}

/** Declarative KV domain spec consumed by ctx.storageDomain.open(). */
export const referenceDomain = {
  name: DOMAIN_NAME,
  version: DOMAIN_VERSION,
  layout: 'per-record',
  tables: {
    documents: {
      valueSchema: {
        parse: validateDocument,
      },
    },
  },
}

/** Build a per-record table-like adapter for tests and direct use. */
function kindFor(origin, format) {
  if (format === 'html') return origin === 'url' ? 'link' : 'html'
  if (format === 'pdf') return 'pdf'
  if (format === 'markdown') return 'md'
  return 'txt'
}

/** Summarize a record for lists and HTTP responses. */
export function summaryOf(record) {
  return {
    id: record.id,
    title: record.title,
    kind: record.kind,
    origin: record.origin,
    format: record.format,
    source: record.source,
    ...(record.url === undefined ? {} : { url: record.url }),
    status: record.status,
    ...(record.error === undefined ? {} : { error: record.error }),
    ...(record.mime === undefined ? {} : { mime: record.mime }),
    ...(record.pages === undefined ? {} : { pages: record.pages }),
    chars: record.chars,
    truncated: record.truncated,
    originalBytes: record.originalBytes,
    excerpt: record.excerpt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

function assertSessionId(sessionId) {
  if (typeof sessionId !== 'string' || sessionId.trim().length === 0 || sessionId.length > 200) {
    throw new MaterialsError('invalid-session', '对话标识无效', 400)
  }
}

function cleanFileName(name) {
  if (typeof name !== 'string') return '未命名文件'
  const base = name.split(/[\\/]/).pop() ?? ''
  // Control characters are never meaningful in a display file name.
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, MAX_FILE_NAME_LENGTH)
  return cleaned.length > 0 ? cleaned : '未命名文件'
}

/** Normalize an owner-entered web address; only HTTP(S) is accepted. */
export function normalizeUrl(raw) {
  if (typeof raw !== 'string') throw new MaterialsError('invalid-url', '请输入有效的链接', 400)
  let value = raw.trim()
  if (value.length === 0) throw new MaterialsError('invalid-url', '请输入链接', 400)
  if (value.length > MAX_URL_LENGTH) throw new MaterialsError('invalid-url', `链接过长（最多 ${MAX_URL_LENGTH} 个字符）`, 400)
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = `https://${value}`
  let parsed
  try { parsed = new URL(value) } catch { throw new MaterialsError('invalid-url', '链接格式无效', 400) }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new MaterialsError('invalid-url', '仅支持 http:// 或 https:// 链接', 400)
  }
  if (parsed.href.length > MAX_URL_LENGTH) throw new MaterialsError('invalid-url', '链接过长', 400)
  return parsed.href
}

/** Read a fetch body with a hard byte cap. */
async function readLimited(response, maxBytes) {
  if (response.body === null) {
    const bytes = new Uint8Array(await response.arrayBuffer())
    return { bytes: bytes.subarray(0, maxBytes), truncated: bytes.byteLength > maxBytes }
  }
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  let truncated = false
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (total + value.byteLength > maxBytes) {
        chunks.push(value.subarray(0, maxBytes - total))
        total = maxBytes
        truncated = true
        await reader.cancel()
        break
      }
      chunks.push(value)
      total += value.byteLength
    }
  } finally {
    try { reader.releaseLock() } catch { /* already released */ }
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return { bytes, truncated }
}

/** Character-limit a decoded text and package the common content fields. */
function finishContent(text, truncated = false) {
  const capped = capText(text)
  return {
    text: capped.text,
    truncated: truncated || capped.truncated,
    chars: capped.text.length,
    excerpt: excerptOf(capped.text),
  }
}

/** Extract text from any supported decoded document. */
async function extractByFormat(format, bytes, name, mime, alreadyTruncated = false) {
  if (format === 'pdf') {
    if (!looksLikePdf(bytes)) {
      throw new MaterialsError('invalid-pdf', '文件内容不是有效的 PDF', 422)
    }
    if (alreadyTruncated) {
      throw new MaterialsError('too-large', `PDF 超过 ${MAX_UPLOAD_BYTES / 1024 / 1024} MB 的大小上限，未保存`, 413)
    }
    const result = await extractPdfText(bytes)
    const content = finishContent(result.text)
    if (content.text.length === 0) {
      throw new MaterialsError('empty-pdf', '未提取到可读文本：该 PDF 可能是扫描版或只包含图片', 422)
    }
    return { ...content, pages: result.pages }
  }
  const decoded = decodeText(bytes, undefined)
  if (format === 'html') {
    const content = finishContent(htmlToText(decoded), alreadyTruncated)
    if (content.text.length === 0) throw new MaterialsError('empty-document', '文件中没有可读文本', 422)
    return content
  }
  if (format === 'markdown') {
    const content = finishContent(decoded, alreadyTruncated)
    if (content.text.length === 0) throw new MaterialsError('empty-document', 'Markdown 文件为空', 422)
    return content
  }
  const content = finishContent(decoded, alreadyTruncated)
  if (content.text.length === 0) throw new MaterialsError('empty-document', '文件中没有可读文本', 422)
  return content
}

/**
 * Fetch and analyze one HTTP(S) resource.
 * @returns {Promise<object>} content fields plus format/title/source, or an error description.
 */
async function fetchUrlContent(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), URL_TIMEOUT_MS)
  try {
    let response
    try {
      response = await fetch(url, {
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          accept: 'text/html,application/xhtml+xml,application/pdf,text/markdown,text/plain;q=0.9,*/*;q=0.5',
          'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36 DSH-ReferenceMaterials',
        },
      })
    } catch (error) {
      if (error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
        throw new MaterialsError('fetch-timeout', `获取链接超时（${URL_TIMEOUT_MS / 1000} 秒）`, 504)
      }
      const message = error instanceof Error ? error.message : String(error)
      throw new MaterialsError('fetch-failed', `无法获取链接：${message.slice(0, 180)}`, 502)
    }
    if (!response.ok) {
      try { await response.body?.cancel() } catch { /* ignore */ }
      throw new MaterialsError('fetch-status', `无法获取链接（HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}）`, 502)
    }
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase()
    const dispositionName = filenameFromDisposition(response.headers.get('content-disposition') ?? '')
    const { bytes, truncated} = await readLimited(response, MAX_URL_BYTES)
    if (bytes.byteLength === 0) throw new MaterialsError('empty-document', '链接返回了空内容', 422)
    const extName = dispositionName ?? titleFromUrl(response.url || url)
    const pathExt = (() => {
      try { return new URL(response.url || url).pathname.split('/').pop() ?? '' } catch { return '' }
    })()
    const ext = (fileName) => {
      const dot = fileName.lastIndexOf('.')
      return dot > 0 ? fileName.slice(dot).toLowerCase() : ''
    }
    const mime = contentType.split(';', 1)[0]?.trim() ?? ''
    const extension = ext(extName) || ext(pathExt)
    const isPdf = mime === 'application/pdf' || mime === 'application/x-pdf' || looksLikePdf(bytes)
    let format
    if (isPdf) format = 'pdf'
    else if (mime === 'text/html' || mime === 'application/xhtml+xml' || extension === '.html' || extension === '.htm' || extension === '.xhtml') format = 'html'
    else if (mime === 'text/markdown' || mime === 'text/x-markdown' || extension === '.md' || extension === '.markdown') format = 'markdown'
    else if (mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml' || mime === 'application/rss+xml' || mime === 'application/atom+xml') format = 'text'
    else if (mime === '' || mime === 'application/octet-stream') {
      const sample = decodeText(bytes.subarray(0, 8192), charsetOf(contentType))
      if (looksLikeHtml(sample)) format = 'html'
      else if (!looksBinary(bytes.subarray(0, 8192))) format = 'text'
      else throw new MaterialsError('unsupported-type', `不支持的内容类型：${mime || '未知二进制文件'}`, 415)
    } else {
      throw new MaterialsError('unsupported-type', `不支持的内容类型：${mime}`, 415)
    }
    if (format === 'pdf' && truncated) {
      throw new MaterialsError('too-large', `PDF 超过 ${MAX_URL_BYTES / 1024 / 1024} MB 的大小上限，未保存`, 413)
    }
    let bytesForDecode = bytes
    if (format !== 'pdf' && mime !== '' && charsetOf(contentType) !== undefined) {
      // Decode explicitly with the declared charset for HTML/text responses.
      let decoded
      try { decoded = new TextDecoder(charsetOf(contentType) ?? 'utf-8', { fatal: false }).decode(bytes) } catch { decoded = decodeText(bytes) }
      bytesForDecode = new Uint8Array(Buffer.from(decoded.replace(/^\ufeff/, ''), 'utf8'))
    }
    let content
    if (format === 'html') {
      const raw = new TextDecoder('utf-8').decode(bytesForDecode)
      const title = extractHtmlTitle(raw)
      const htmlText = htmlToText(raw)
      content = finishContent(htmlText, truncated)
      if (content.text.length === 0) throw new MaterialsError('empty-document', '网页中没有可读文本（可能由脚本动态渲染）', 422)
      return {
        origin: 'url', format: 'html', kind: 'link', title: title.length > 0 ? title : displayTitleFromUrl(response.url || url, dispositionName),
        source: response.url || url, url: response.url || url, mime, ...content,
      }
    }
    content = await extractByFormat(format, bytesForDecode, extName, mime, truncated)
    const title = displayTitleFromUrl(response.url || url, dispositionName)
    return {
      origin: 'url', format, kind: kindFor('url', format), title, source: response.url || url,
      url: response.url || url, mime, ...content,
    }
  } finally {
    clearTimeout(timer)
  }
}

function displayTitleFromUrl(url, dispositionName) {
  if (dispositionName !== undefined && dispositionName.trim().length > 0) return dispositionName.trim().slice(0, 240)
  return titleFromUrl(url)
}

function makeErrorRecord(base, error) {
  const message = error instanceof Error ? error.message : String(error)
  return {
    ...base,
    status: 'error',
    error: message.slice(0, 500),
    text: '',
    chars: 0,
    excerpt: '',
    truncated: false,
  }
}

/**
 * Create the reference-material operations used by the tool, routes, and tests.
 * @param {object} ctx - Host plugin context.
 * @param {{get:Function, entries:Function, put:Function, delete:Function}} table - Documents KV table.
 */
export function createReferenceService(ctx, table) {
  const logger = ctx?.logger

  function recordFor(sessionId, id) {
    assertSessionId(sessionId)
    if (typeof id !== 'string' || id.length === 0) throw new MaterialsError('invalid-id', '资料标识无效', 400)
    const record = table.get(id)
    if (record === undefined || record.sessionId !== sessionId) {
      throw new MaterialsError('not-found', '找不到这条参考资料', 404)
    }
    return record
  }

  function listRecords(sessionId) {
    assertSessionId(sessionId)
    const rows = []
    for (const [, record] of table.entries()) {
      if (record.sessionId === sessionId) rows.push(record)
    }
    rows.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
    return rows
  }

  async function putRecord(record) {
    validateDocument(record)
    await table.put(record.id, record)
    return record
  }

  async function addUrl(sessionId, rawUrl) {
    assertSessionId(sessionId)
    const inputUrl = normalizeUrl(rawUrl)
    const now = Date.now()
    const baseRecord = {
      version: 1,
      id: `ref-${randomUUID()}`,
      sessionId,
      origin: 'url',
      format: 'html',
      kind: 'link',
      title: titleFromUrl(inputUrl),
      source: inputUrl,
      url: inputUrl,
      status: 'error',
      text: '',
      chars: 0,
      truncated: false,
      excerpt: '',
      originalBytes: 0,
      createdAt: now,
      updatedAt: now,
    }
    let record
    try {
      const content = await fetchUrlContent(inputUrl)
      record = { ...baseRecord, ...content, status: 'ready', updatedAt: Date.now() }
    } catch (error) {
      record = { ...makeErrorRecord(baseRecord, error), updatedAt: Date.now() }
    }
    await putRecord(record)
    return summaryOf(record)
  }

  async function addFile(sessionId, rawName, bytes, mimeHint) {
    assertSessionId(sessionId)
    if (!(bytes instanceof Uint8Array)) throw new MaterialsError('invalid-file', '文件内容无效', 400)
    if (bytes.byteLength === 0) throw new MaterialsError('empty-file', '文件为空', 400)
    if (bytes.byteLength > MAX_UPLOAD_BYTES) {
      throw new MaterialsError('too-large', `文件超过 ${MAX_UPLOAD_BYTES / 1024 / 1024} MB 的大小上限`, 413)
    }
    const name = cleanFileName(rawName)
    const format = detectFormatFromFile(name, mimeHint)
    if (format === undefined) {
      throw new MaterialsError('unsupported-type', '不支持的文件类型，仅支持 .html/.htm、.pdf、.md/.markdown、.txt 等文本文件', 415)
    }
    const now = Date.now()
    const mime = typeof mimeHint === 'string' && mimeHint.length <= 200 ? mimeHint.split(';',1)[0].trim() : undefined
    const baseRecord = {
      version: 1,
      id: `ref-${randomUUID()}`,
      sessionId,
      origin: 'file',
      format,
      kind: kindFor('file', format),
      title: name,
      source: name,
      status: 'error',
      text: '',
      chars: 0,
      truncated: false,
      excerpt: '',
      originalBytes: bytes.byteLength,
      ...(mime === undefined || mime === '' ? {} : { mime }),
      createdAt: now,
      updatedAt: now,
    }
    let record
    try {
      const content = await extractByFormat(format, bytes, name, mime ?? '')
      record = { ...baseRecord, ...content, status: 'ready', updatedAt: Date.now() }
    } catch (error) {
      record = { ...makeErrorRecord(baseRecord, error), updatedAt: Date.now() }
    }
    await putRecord(record)
    return summaryOf(record)
  }

  async function retry(sessionId, id) {
    const existing = recordFor(sessionId, id)
    if (existing.origin !== 'url' || existing.url === undefined) {
      throw new MaterialsError('not-retryable', '只有链接资料可以重试获取', 400)
    }
    let next
    try {
      const content = await fetchUrlContent(existing.url)
      next = {
        ...existing,
        ...content,
        status: 'ready',
        error: undefined,
        text: content.text,
        chars: content.chars,
        truncated: content.truncated,
        excerpt: content.excerpt,
        pages: content.pages,
        updatedAt: Date.now(),
      }
    } catch (error) {
      next = {
        ...existing,
        ...makeErrorRecord({}, error),
        createdAt: existing.createdAt,
        updatedAt: Date.now(),
      }
      // A failed refresh of an already good document keeps the readable snapshot.
      if (existing.status === 'ready') {
        if (logger?.warn) logger.warn(`reference-materials: retry failed for ${id}, keeping previous snapshot: ${next.error}`)
        return summaryOf(existing)
      }
    }
    // Remove optional fields represented by undefined so stored JSON stays clean.
    if (next.error === undefined) delete next.error
    if (next.pages === undefined) delete next.pages
    await putRecord(next)
    return summaryOf(next)
  }

  async function remove(sessionId, id) {
    assertSessionId(sessionId)
    if (typeof id !== 'string' || id.length === 0) throw new MaterialsError('invalid-id', '资料标识无效', 400)
    const existing = table.get(id)
    if (existing === undefined || existing.sessionId !== sessionId) return false
    return table.delete(id)
  }

  function list(sessionId) {
    return listRecords(sessionId).map(summaryOf)
  }

  function get(sessionId, id) {
    const record = recordFor(sessionId, id)
    return { ...summaryOf(record), text: record.text }
  }

  return { addUrl, addFile, retry, remove, list, get, recordFor }
}
