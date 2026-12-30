/** Pure text-decoding and HTML/PDF text extraction helpers. */

import { MAX_TEXT_CHARS } from './constants.js'

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  ndash: '\u2013', mdash: '\u2014', hellip: '\u2026', middot: '\u00b7',
  bull: '\u2022', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d',
  laquo: '\u00ab', raquo: '\u00bb', copy: '\u00a9', reg: '\u00ae', trade: '\u2122',
  deg: '\u00b0', plusmn: '\u00b1', times: '\u00d7', divide: '\u00f7', euro: '\u20ac',
  yen: '\u00a5', pound: '\u00a3', sect: '\u00a7', para: '\u00b6', micro: '\u00b5',
  frac12: '\u00bd', frac14: '\u00bc', frac34: '\u00be', sup2: '\u00b2', sup3: '\u00b3',
  auml: '\u00e4', ouml: '\u00f6', uuml: '\u00fc', Auml: '\u00c4', Ouml: '\u00d6', Uuml: '\u00dc',
  szlig: '\u00df', eacute: '\u00e9', egrave: '\u00e8', agrave: '\u00e0', ccedil: '\u00e7',
  uacute: '\u00fa', iacute: '\u00ed', oacute: '\u00f3', ntilde: '\u00f1',
}

/** Decode the common named and numeric HTML entities; unknown entities remain literal. */
export function decodeEntities(input) {
  return input.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z][a-z0-9]{1,31});/gi, (match, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X'
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10)
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try { return String.fromCodePoint(code) } catch { return match }
      }
      return match
    }
    return Object.hasOwn(NAMED_ENTITIES, body) ? NAMED_ENTITIES[body] : match
  })
}

/** Collapse source whitespace while preserving meaningful line breaks. */
export function normalizeExtractedText(input) {
  return input
    .replace(/\r\n?/g, '\n')
    .replace(/\u0000/g, '')
    .split('\n')
    .map(line => line.replace(/[ \t\f\v\u00a0]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Limit extracted text to the durable reference budget. */
export function capText(input) {
  const text = normalizeExtractedText(input)
  if (text.length <= MAX_TEXT_CHARS) return { text, truncated: false }
  let end = MAX_TEXT_CHARS
  const last = text.charCodeAt(end - 1)
  if (last >= 0xd800 && last <= 0xdbff) end -= 1
  return { text: text.slice(0, end).trimEnd(), truncated: true }
}

/** Extract the document title from an HTML string. */
export function extractHtmlTitle(html) {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)
  if (match === null) return ''
  return normalizeExtractedText(decodeEntities(match[1].replace(/<[^>]*>/g, ' '))).slice(0, 300)
}

/** Convert an HTML document or fragment into readable plain text without executing it. */
export function htmlToText(html) {
  const title = extractHtmlTitle(html)
  let body = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, ' ')
    .replace(/<!doctype\b[^>]*>/gi, ' ')
    .replace(/<(script|style|noscript|template|svg|canvas|iframe|object)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<head\b[^>]*>[\s\S]*?<\/head\s*>/gi, ' ')
  // Preserve block boundaries as line breaks, and list items as readable bullets.
  body = body
    .replace(/<br\b[^>]*>/gi, '\n')
    .replace(/<\/(p|div|section|article|main|header|aside|h[1-6]|ul|ol|li|table|thead|tbody|tfoot|tr|blockquote|pre|figure|figcaption|dl|dt|dd|details|summary)\s*>/gi, '\n')
    .replace(/<(?:hr)\b[^>]*>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n• ')
    .replace(/<(?:td|th)\b[^>]*>/gi, ' ')
    .replace(/<\/(?:td|th)\s*>/gi, '\t')
    .replace(/<\/?[a-z][^>]*>/gi, '')
  body = decodeEntities(body)
  const text = normalizeExtractedText(body)
  if (text.length > 0) return text
  // A title-only or extremely sparse page still gives the reader something useful.
  const fallback = normalizeExtractedText(title)
  return fallback.length > 0 ? fallback : ''
}

/** Decode bytes using an explicit charset when one is provided and supported. */
export function decodeText(bytes, charsetHint) {
  let charset = typeof charsetHint === 'string' ? charsetHint.trim().toLowerCase() : ''
  if (charset === '' || charset === 'gb2312' || charset === 'gb_2312-80') charset = charset === '' ? 'utf-8' : 'gbk'
  try {
    return new TextDecoder(charset, { fatal: false }).decode(bytes).replace(/^\ufeff/, '')
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes).replace(/^\ufeff/, '')
  }
}

/** Read the charset parameter of a Content-Type value. */
export function charsetOf(contentType) {
  const match = /charset\s*=\s*["']?([^;"'\s]+)/i.exec(contentType ?? '')
  return match === null ? undefined : match[1]
}

/** Strip the query string from a URL path for extension checks. */
export function urlPathname(url) {
  try { return new URL(url).pathname } catch { return '' }
}

/** Return the lower-case extension including its dot, or an empty string. */
export function extensionOf(name) {
  const base = String(name).split(/[\\/]/).pop() ?? ''
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot).toLowerCase() : ''
}

/** Build a short single-line excerpt for cards and prompt metadata. */
export function excerptOf(text, max = 180) {
  const flat = String(text).replace(/\s+/g, ' ').trim()
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`
}

/** Best-effort human title for an address or file name. */
export function titleFromUrl(url) {
  try {
    const parsed = new URL(url)
    const last = parsed.pathname.split('/').filter(Boolean).pop()
    if (last !== undefined) {
      try { return decodeURIComponent(last).slice(0, 200) } catch { return last.slice(0, 200) }
    }
    return parsed.hostname
  } catch {
    return url.slice(0, 200)
  }
}

/** Decode an RFC 6266/5987 filename from Content-Disposition, when present. */
export function filenameFromDisposition(value) {
  if (typeof value !== 'string' || value.length === 0) return undefined
  const star = /filename\*\s*=\s*([^']*)'[^']*'([^;]+)/i.exec(value)
  if (star !== null) {
    try { return decodeURIComponent(star[2].trim().replace(/^"|"$/g, '')) } catch { /* fall through */ }
  }
  const plain = /filename\s*=\s*"([^"]*)"|filename\s*=\s*([^;]+)/i.exec(value)
  if (plain === null) return undefined
  return (plain[1] ?? plain[2]).trim()
}

/** Detect whether bytes look like a PDF regardless of the declared MIME type. */
export function looksLikePdf(bytes) {
  return bytes.length >= 5
    && bytes[0] === 0x25
    && bytes[1] === 0x50
    && bytes[2] === 0x44
    && bytes[3] === 0x46
    && bytes[4] === 0x2d
}

/** Detect an HTML document from a short prefix. */
export function looksLikeHtml(text) {
  return /^\s*(?:<!doctype\s+html|<html\b|<head\b|<body\b)/i.test(text.slice(0, 4096))
}

/** Whether decoded bytes contain binary control characters (excluding ordinary whitespace). */
export function looksBinary(bytes) {
  const length = Math.min(bytes.length, 4096)
  for (let index = 0; index < length; index++) {
    const value = bytes[index]
    if (value === 0) return true
    if (value < 8 || (value > 13 && value < 32)) return true
  }
  return false
}

/** Map a file extension and MIME hint to a supported extraction format. */
export function detectFormatFromFile(name, mimeType) {
  const ext = extensionOf(name)
  const mime = (mimeType ?? '').toLowerCase()
  if (ext === '.pdf' || mime === 'application/pdf' || mime === 'application/x-pdf') return 'pdf'
  if (ext === '.md' || ext === '.markdown' || mime === 'text/markdown' || mime === 'text/x-markdown') return 'markdown'
  if (ext === '.html' || ext === '.htm' || ext === '.xhtml' || mime === 'text/html' || mime === 'application/xhtml+xml') return 'html'
  if (TEXT_LIKE_EXTENSIONS.has(ext) || mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml') return 'text'
  return undefined
}

const TEXT_LIKE_EXTENSIONS = new Set(['.txt', '.text', '.log', '.json', '.csv', '.tsv', '.xml', '.yaml', '.yml'])
