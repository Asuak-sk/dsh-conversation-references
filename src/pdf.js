/** Lazy-loaded PDF text extraction backed by Mozilla PDF.js. */

let pdfjsPromise

function loadPdfJs() {
  pdfjsPromise ??= import('pdfjs-dist/legacy/build/pdf.mjs').catch((error) => {
    pdfjsPromise = undefined
    throw error
  })
  return pdfjsPromise
}

/** Human-readable failure for encrypted, malformed, or unsupported PDF files. */
function pdfErrorMessage(error) {
  const name = error && typeof error === 'object' ? error.name : ''
  const message = error instanceof Error ? error.message : String(error ?? '')
  if (name === 'PasswordException') return 'PDF 已加密，需要密码才能提取文本'
  if (name === 'InvalidPDFException') return '无法解析该 PDF：文件结构无效或已损坏'
  if (/Cannot find module|Failed to fetch dynamically imported module|ERR_MODULE_NOT_FOUND/i.test(message)) {
    return 'PDF 解析组件未安装，无法提取文本'
  }
  return `PDF 文本提取失败：${message.slice(0, 240)}`
}

/**
 * Extract readable text from PDF bytes, preserving page order and approximate line breaks.
 * @param {Uint8Array} input - complete PDF file bytes.
 * @returns {Promise<{ text: string, pages: number }>}
 */
export async function extractPdfText(input) {
  let pdfjs
  try {
    pdfjs = await loadPdfJs()
  } catch (error) {
    throw new Error(pdfErrorMessage(error), { cause: error })
  }
  // PDF.js may transfer the buffer to its worker; give it an isolated copy.
  const bytes = new Uint8Array(input.byteLength)
  bytes.set(input)
  let document
  try {
    document = await pdfjs.getDocument({
      data: bytes,
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: false,
      disableFontFace: true,
      verbosity: 0,
    }).promise
    const pages = []
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber)
      try {
        const content = await page.getTextContent()
        let line = ''
        let lastY
        let lastEnd
        for (const item of content.items) {
          if (typeof item.str !== 'string') continue
          const y = Array.isArray(item.transform) ? item.transform[5] : undefined
          const x = Array.isArray(item.transform) ? item.transform[4] : undefined
          const width = typeof item.width === 'number' ? item.width : 0
          if (lastY !== undefined && y !== undefined && Math.abs(y - lastY) > 2.5) {
            line = `${line.trimEnd()}\n`
            lastEnd = undefined
          } else if (line.length > 0 && !/\s$/.test(line) && !/^\s/.test(item.str)) {
            const gap = lastEnd !== undefined && x !== undefined ? x - lastEnd : 0
            const needsSpace = gap > Math.max(0.8, (item.height ?? 10) * 0.15)
              || (/[A-Za-z0-9.,;:!?)]$/.test(line) && /^[A-Za-z0-9([]/.test(item.str))
            if (needsSpace) line += ' '
          }
          line += item.str
          if (item.hasEOL) {
            line += '\n'
            lastEnd = undefined
          } else if (x !== undefined) {
            lastEnd = x + width
          }
          if (y !== undefined) lastY = y
        }
        pages.push(line.trim())
      } finally {
        page.cleanup()
      }
    }
    return { text: pages.filter(text => text.length > 0).join('\n\n'), pages: document.numPages }
  } catch (error) {
    throw new Error(pdfErrorMessage(error), { cause: error })
  } finally {
    try { await document?.destroy() } catch { /* best-effort cleanup */ }
  }
}
