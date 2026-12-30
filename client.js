window.__ModuleLoader__.load({
  id: '@local/conversation-references',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const NS = 'conversationReferences'
    const API_PREFIX = 'reference-materials'
    const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
    const ACCEPT = '.html,.htm,.xhtml,.pdf,.md,.markdown,.txt,.text,.log,.json,.csv,.tsv,.xml,.yaml,.yml,text/html,text/markdown,text/plain,application/pdf,application/json,application/xml'

    const zh = {
      title: '参考资料',
      add: '添加',
      emptyHint: '链接、HTML、PDF、Markdown 随本对话保存',
      manageTitle: '管理参考资料',
      scopeHint: '仅当前对话可见，模型可按需读取',
      close: '收起参考资料',
      refresh: '刷新参考资料列表',
      urlLabel: '参考资料链接',
      urlPlaceholder: '粘贴网页、PDF 或 Markdown 链接',
      addLink: '添加链接',
      addLinkBusy: '正在获取链接并提取文本…',
      chooseFiles: '选择文件',
      dropHint: '可多选，或把文件拖到这里。支持 HTML、PDF、Markdown、TXT 等，单个不超过 20 MB。',
      readingFile: '正在读取 {index}/{total}：{name}',
      uploadingFile: '正在处理：{name}',
      attachedCount: '已添加（{count}）',
      loading: '正在加载参考资料…',
      loadingText: '正在读取已提取的文本…',
      emptyTitle: '还没有参考资料',
      emptyBody: '在上方粘贴链接或选择文件，它们会绑定到当前对话。',
      previewTitle: '文本预览',
      back: '返回列表',
      openOriginal: '打开原链接',
      openPreview: '预览 {title}',
      openPreviewStatus: '预览 {title}，{status}',
      statusReady: '可用',
      statusError: '获取失败',
      removeLabel: '移除 {title}',
      retryLabel: '重试获取 {title}',
      remove: '移除',
      retry: '重试',
      confirmRemove: '确认移除',
      cancel: '取消',
      removeBusy: '正在移除…',
      retryBusy: '正在重新获取「{title}」…',
      kindLink: '链接',
      kindHtml: 'HTML',
      kindPdf: 'PDF',
      kindMd: 'MD',
      kindTxt: 'TXT',
      chars: '{count} 字符',
      pdfMeta: '{pages} 页 · {count} 字符',
      truncated: '已截断',
      unavailable: '内容不可用',
      noText: '没有可提取的文本',
      removed: '已移除「{title}」。',
      added: '已添加「{title}」。',
      linkSavedError: '链接已保存，但未获取到内容，可在下方查看原因并重试。',
      retrySuccess: '已重新获取「{title}」。',
      retryStillFailed: '重新获取失败：{message}',
      loadFailed: '加载参考资料失败：{message}',
      operationFailed: '操作失败：{message}',
      previewLoadFailed: '读取文本失败：{message}',
      networkError: '无法连接到 DSH 本地服务，请稍后重试。',
      fileTooLarge: '文件超过 20 MB 的大小上限',
      fileEmpty: '文件为空',
      filesAdded: '已添加 {count} 个文件。',
      filesAddedWithErrors: '已添加 {count} 个文件，其中 {errors} 个未能提取文本，可在列表中查看原因。',
      filesAddedWithFailures: '已添加 {added} 个文件，另有 {failed} 个未能添加：{details}',
      filesFailed: '未能添加选中的文件：{details}',
    }

    const en = {
      title: 'References',
      add: 'Add',
      emptyHint: 'Links, HTML, PDF and Markdown saved with this chat',
      manageTitle: 'Manage references',
      scopeHint: 'Visible only in this chat; the model reads them on demand',
      close: 'Collapse references',
      refresh: 'Refresh reference list',
      urlLabel: 'Reference link',
      urlPlaceholder: 'Paste a web page, PDF or Markdown link',
      addLink: 'Add link',
      addLinkBusy: 'Fetching the link and extracting its text…',
      chooseFiles: 'Choose files',
      dropHint: 'Select several files or drop them here. Supports HTML, PDF, Markdown, TXT and similar text files, up to 20 MB each.',
      readingFile: 'Reading {index}/{total}: {name}',
      uploadingFile: 'Processing: {name}',
      attachedCount: 'Attached ({count})',
      loading: 'Loading references…',
      loadingText: 'Loading extracted text…',
      emptyTitle: 'No references yet',
      emptyBody: 'Paste a link or choose files above. They stay attached to this conversation.',
      previewTitle: 'Text preview',
      back: 'Back to list',
      openOriginal: 'Open original link',
      openPreview: 'Preview {title}',
      openPreviewStatus: 'Preview {title}, {status}',
      statusReady: 'ready',
      statusError: 'fetch failed',
      removeLabel: 'Remove {title}',
      retryLabel: 'Retry fetching {title}',
      remove: 'Remove',
      retry: 'Retry',
      confirmRemove: 'Remove',
      cancel: 'Cancel',
      removeBusy: 'Removing…',
      retryBusy: 'Fetching “{title}” again…',
      kindLink: 'LINK',
      kindHtml: 'HTML',
      kindPdf: 'PDF',
      kindMd: 'MD',
      kindTxt: 'TXT',
      chars: '{count} chars',
      pdfMeta: '{pages} pages · {count} chars',
      truncated: 'truncated',
      unavailable: 'Content unavailable',
      noText: 'No extractable text',
      removed: 'Removed “{title}”.',
      added: 'Added “{title}”.',
      linkSavedError: 'Link saved, but its content could not be fetched. See the item below for details and retry.',
      retrySuccess: 'Fetched “{title}” again.',
      retryStillFailed: 'Retry failed: {message}',
      loadFailed: 'Could not load references: {message}',
      operationFailed: 'Operation failed: {message}',
      previewLoadFailed: 'Could not load the text: {message}',
      networkError: 'Could not reach the DSH host service. Try again shortly.',
      fileTooLarge: 'file exceeds the 20 MB limit',
      fileEmpty: 'file is empty',
      filesAdded: 'Added {count} files.',
      filesAddedWithErrors: 'Added {count} files; {errors} could not be extracted. See the list for details.',
      filesAddedWithFailures: 'Added {added} files; {failed} could not be added: {details}',
      filesFailed: 'Could not add the selected files: {details}',
    }

    const CSS = `
      .rm-dock {
        box-sizing: border-box;
        width: calc(100% - 2 * var(--dsh-composer-side-clearance, 0px) - 4 * var(--dsh-composer-dock-inset, 0px));
        margin: 0 auto;
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 1.45;
      }
      .rm-surface {
        box-sizing: border-box;
        width: 100%;
        max-width: calc(var(--dsh-composer-card-max-width, 880px) - 4 * var(--dsh-composer-dock-inset, 0px));
        margin: 0 auto;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
        overflow: hidden;
      }
      .rm-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 38px;
        padding: 4px 6px 4px 8px;
      }
      .rm-head {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex: none;
        min-height: 28px;
        padding: 3px 6px;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-weight: 500;
        cursor: pointer;
      }
      .rm-icon { display: inline-flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary); flex: none; }
      .rm-head:hover .rm-icon { color: var(--dsw-alias-label-primary); }
      .rm-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 500;
        line-height: 1;
      }
      .rm-chips { display: flex; align-items: center; gap: 4px; flex: 1; min-width: 0; overflow: hidden; }
      .rm-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        flex: 0 1 auto;
        min-width: 0;
        max-width: 210px;
        padding: 3px 8px;
        border: 1px solid transparent;
        border-radius: 999px;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .rm-chip-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
      .rm-state-glyph {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 12px;
        flex: none;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
      }
      .rm-state-ready { color: var(--dsw-alias-state-success-primary); }
      .rm-state-error { color: var(--dsw-alias-state-error-primary); }
      .rm-hint {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .rm-add {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        flex: none;
        min-height: 28px;
        padding: 3px 9px;
        border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1));
        border-radius: 8px;
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1));
        color: var(--dsw-alias-brand-primary);
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
      }
      .rm-panel {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border-top: 1px solid var(--dsw-alias-border-l1);
        background: var(--dsw-alias-bg-layer-1);
      }
      .rm-panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
      .rm-panel-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }
      .rm-panel-sub { margin-top: 1px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .rm-head-actions { display: flex; align-items: center; gap: 2px; flex: none; }
      .rm-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        padding: 0;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        cursor: pointer;
      }
      .rm-url-form { display: flex; gap: 6px; align-items: stretch; }
      .rm-input {
        flex: 1;
        min-width: 0;
        height: 34px;
        padding: 0 10px;
        box-sizing: border-box;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 13px;
        outline: none;
      }
      .rm-input::placeholder { color: var(--dsw-alias-label-secondary); }
      .rm-primary {
        flex: none;
        min-height: 34px;
        padding: 0 12px;
        border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1));
        border-radius: 8px;
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1));
        color: var(--dsw-alias-brand-primary);
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .rm-upload-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .rm-drop {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        min-width: 0;
        padding: 6px;
        border: 1px dashed var(--dsw-alias-border-l2);
        border-radius: 9px;
        background: transparent;
      }
      .rm-drop-hint { flex: 1; min-width: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .rm-secondary {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        flex: none;
        min-height: 28px;
        padding: 3px 9px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .rm-alert {
        padding: 7px 9px;
        border: 1px solid transparent;
        border-radius: 8px;
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }
      .rm-alert-error {
        border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1));
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
      }
      .rm-alert-success {
        border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1));
        background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, transparent);
      }
      .rm-alert-warn {
        border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l1));
        background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent);
      }
      .rm-busy-row { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .rm-spinner {
        width: 12px;
        height: 12px;
        flex: none;
        border: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent);
        border-top-color: var(--dsw-alias-brand-primary);
        border-radius: 50%;
        animation: rm-spin 0.75s linear infinite;
      }
      @keyframes rm-spin { to { transform: rotate(360deg); } }
      .rm-progress { height: 3px; overflow: hidden; background: transparent; }
      .rm-progress-bar {
        width: 34%;
        height: 100%;
        border-radius: 999px;
        background: var(--dsw-alias-brand-primary);
        animation: rm-slide 1.15s ease-in-out infinite;
      }
      @keyframes rm-slide { from { transform: translateX(-110%); } to { transform: translateX(320%); } }
      .rm-list-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
      .rm-list { list-style: none; margin: 0; padding: 0; max-height: min(38vh, 360px); overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
      .rm-row { display: flex; align-items: flex-start; gap: 4px; padding: 2px 0; }
      .rm-row-main {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        flex: 1;
        min-width: 0;
        padding: 7px 8px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .rm-kind {
        flex: none;
        margin-top: 1px;
        padding: 2px 6px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 5px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-secondary);
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.02em;
        line-height: 16px;
      }
      .rm-row-body { display: flex; flex-direction: column; min-width: 0; flex: 1; }
      .rm-row-title { font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .rm-row-meta { margin-top: 1px; font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .rm-row-excerpt { margin-top: 2px; font-size: 12px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .rm-row-error { margin-top: 2px; font-size: 12px; color: var(--dsw-alias-state-error-primary); overflow-wrap: anywhere; }
      .rm-row-actions { display: flex; align-items: center; gap: 4px; flex: none; padding-top: 5px; }
      .rm-mini-btn {
        min-height: 26px;
        padding: 2px 7px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 7px;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
        white-space: nowrap;
      }
      .rm-mini-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1)); }
      .rm-danger-icon { color: var(--dsw-alias-label-secondary); }
      .rm-empty { display: flex; flex-direction: column; gap: 2px; padding: 6px 4px 4px; }
      .rm-empty-title { font-size: 13px; color: var(--dsw-alias-label-primary); }
      .rm-empty-body { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .rm-loading { display: flex; align-items: center; gap: 7px; padding: 8px 4px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .rm-preview-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .rm-back, .rm-external {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 6px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: var(--dsw-alias-brand-primary);
        font: inherit;
        font-size: 12px;
        text-decoration: none;
        cursor: pointer;
      }
      .rm-preview-title { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); line-height: 1.4; overflow-wrap: anywhere; }
      .rm-preview-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .rm-preview-meta .rm-kind { margin-top: 0; }
      .rm-preview-source { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .rm-preview-text {
        box-sizing: border-box;
        margin: 0;
        padding: 10px 12px;
        max-height: min(42vh, 380px);
        overflow: auto;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 9px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.65;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .rm-preview-error { padding: 9px 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); color: var(--dsw-alias-state-error-primary); font-size: 12px; overflow-wrap: anywhere; }
      .rm-root button:disabled { opacity: 0.45; cursor: default; }
      .rm-root button:focus-visible, .rm-input:focus-visible, .rm-external:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      @media (hover: hover) {
        .rm-head:hover, .rm-chip:hover, .rm-icon-btn:hover, .rm-mini-btn:hover, .rm-back:hover, .rm-external:hover, .rm-row-main:hover, .rm-secondary:hover {
          background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
        }
        .rm-add:hover, .rm-primary:hover {
          background: color-mix(in srgb, var(--dsw-alias-brand-primary) 17%, var(--dsw-alias-bg-layer-1));
        }
        .rm-row-main:hover .rm-row-title { color: var(--dsw-alias-label-primary); }
      }
      .rm-input:focus-visible { border-color: var(--dsw-alias-brand-primary); outline: none; }
      .rm-drop.is-over { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }
      @media (max-width: 620px) {
        .rm-chips { display: none; }
        .rm-url-form { flex-wrap: wrap; }
        .rm-primary { min-height: 32px; }
        .rm-row-actions { flex-wrap: wrap; justify-content: flex-end; max-width: 120px; }
        .rm-preview-text { max-height: 36vh; }
      }
      @media (prefers-reduced-motion: reduce) {
        .rm-spinner, .rm-progress-bar { animation: none; }
        .rm-progress-bar { width: 100%; opacity: 0.6; }
      }
    `

    function endpoint(action, query) {
      const suffix = query ? `?${new URLSearchParams(query).toString()}` : ''
      return `${API_PREFIX}/${action}${suffix}`
    }

    async function readJson(response) {
      let payload = null
      try { payload = await response.json() } catch { payload = null }
      if (!response.ok || payload === null || payload.ok !== true) {
        const message = payload && payload.error && payload.error.message
          ? payload.error.message
          : `HTTP ${response.status}`
        const error = new Error(message)
        if (payload && payload.error) error.code = payload.error.code
        throw error
      }
      return payload
    }

    async function apiGet(action, query, signal) {
      const response = await fetch(endpoint(action, query), {
        method: 'GET',
        headers: { accept: 'application/json' },
        credentials: 'same-origin',
        signal,
      })
      return readJson(response)
    }

    async function apiPost(action, payload, signal) {
      const response = await fetch(endpoint(action), {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
        signal,
      })
      return readJson(response)
    }

    async function apiUpload(sessionId, file, signal) {
      const response = await fetch(endpoint('upload', { sessionId, name: file.name }), {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': file.type || 'application/octet-stream',
        },
        credentials: 'same-origin',
        body: file,
        signal,
      })
      return readJson(response)
    }

    function formatNumber(value) {
      return String(Math.max(0, Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }

    function hostOf(url) {
      try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' }
    }

    const KIND_LABEL_KEYS = {
      link: 'kindLink',
      html: 'kindHtml',
      pdf: 'kindPdf',
      md: 'kindMd',
      txt: 'kindTxt',
    }

    function svg(size, children) {
      return h('svg', {
        viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': true,
        focusable: 'false', style: { display: 'block' },
      }, ...children)
    }

    function IconPaperclip({ size = 14 }) {
      return svg(size, [
        h('path', {
          key: 'p',
          d: 'M10.8 4.1 5.5 9.4a2.2 2.2 0 0 0 3.1 3.1l5.3-5.3a3.7 3.7 0 0 0-5.2-5.2L3.4 7.3a5.2 5.2 0 0 0 7.4 7.4l4.1-4.1',
          stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        }),
      ])
    }

    function IconPlus({ size = 14 }) {
      return svg(size, [
        h('path', { key: 'v', d: 'M8 3.2v9.6M3.2 8h9.6', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
      ])
    }

    function IconClose({ size = 14 }) {
      return svg(size, [
        h('path', { key: 'x', d: 'm4 4 8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
      ])
    }

    function IconRefresh({ size = 14 }) {
      return svg(size, [
        h('path', { key: 'r', d: 'M13 8a5 5 0 1 1-1.5-3.6M13 2.7v3.1h-3.1', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      ])
    }

    function IconTrash({ size = 14 }) {
      return svg(size, [
        h('path', { key: 't', d: 'M2.8 4.3h10.4M6.2 4.3V2.9h3.6v1.4M4.3 4.3l.6 8.1c.05.6.55 1.1 1.15 1.1h4c.6 0 1.1-.5 1.15-1.1l.6-8.1M6.5 6.7v4M9.5 6.7v4', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      ])
    }

    function IconRetry({ size = 14 }) {
      return svg(size, [
        h('path', { key: 'r', d: 'M3.2 6.2A5 5 0 1 1 3 10M3 2.8v3.5h3.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      ])
    }

    function IconBack({ size = 14 }) {
      return svg(size, [
        h('path', { key: 'b', d: 'M9.8 3.3 5.1 8l4.7 4.7', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      ])
    }

    function IconExternal({ size = 13 }) {
      return svg(size, [
        h('path', { key: 'e', d: 'M9.2 2.8h4v4M13.2 2.8 7.7 8.3M6.5 3.8H4.2A1.4 1.4 0 0 0 2.8 5.2v6.6a1.4 1.4 0 0 0 1.4 1.4h6.6a1.4 1.4 0 0 0 1.4-1.4V9.5', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      ])
    }

    function IconUpload({ size = 14 }) {
      return svg(size, [
        h('path', { key: 'u', d: 'M8 10.6V2.7M5 5.6l3-3 3 3M2.8 11.1v1.4c0 .4.3.7.7.7h9c.4 0 .7-.3.7-.7v-1.4', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      ])
    }

    function ReferenceDock({ sessionId, t }) {
      const [docs, setDocs] = useState([])
      const [loading, setLoading] = useState(true)
      const [open, setOpen] = useState(false)
      const [url, setUrl] = useState('')
      const [busy, setBusy] = useState(null)
      const [error, setError] = useState(null)
      const [notice, setNotice] = useState(null)
      const [preview, setPreview] = useState(null)
      const [confirmingId, setConfirmingId] = useState(null)
      const [dragOver, setDragOver] = useState(false)

      const activeRef = useRef(sessionId)
      const controllerRef = useRef(null)
      const busyRef = useRef(false)
      const previewTokenRef = useRef(0)
      const listTokenRef = useRef(0)
      const urlInputRef = useRef(null)
      const fileInputRef = useRef(null)
      const headButtonRef = useRef(null)
      const backButtonRef = useRef(null)
      const confirmButtonRef = useRef(null)
      const rowPreviewRefs = useRef(new Map())
      const rowRemoveRefs = useRef(new Map())
      const previewReturnRef = useRef(null)
      const focusPreviewOnOpenRef = useRef(false)
      const focusAfterPreviewRef = useRef(false)
      const focusAfterRemoveRef = useRef(false)
      const focusHeadAfterCloseRef = useRef(false)
      const restoreRemoveFocusRef = useRef(null)
      const previewOpen = preview !== null

      function describeError(err) {
        const message = err && err.message ? String(err.message) : ''
        if (!message || /Failed to fetch|NetworkError|Load failed|fetch failed|ECONNREFUSED/i.test(message)) {
          return t('networkError')
        }
        return message
      }

      async function loadDocs(sid, signal) {
        const token = ++listTokenRef.current
        const payload = await apiGet('list', { sessionId: sid }, signal)
        if (!signal.aborted && activeRef.current === sid && token === listTokenRef.current) {
          setDocs(payload.documents)
        }
        return payload.documents
      }

      async function refreshSilently() {
        const controller = controllerRef.current
        const sid = activeRef.current
        if (!controller || !sid || controller.signal.aborted) return
        try {
          await loadDocs(sid, controller.signal)
        } catch (err) {
          if (err && err.name === 'AbortError') return
          if (activeRef.current === sid) setError(t('loadFailed', { message: describeError(err) }))
        }
      }

      useEffect(() => {
        activeRef.current = sessionId
        const controller = new AbortController()
        controllerRef.current = controller
        busyRef.current = false
        previewTokenRef.current += 1
        focusPreviewOnOpenRef.current = false
        focusAfterPreviewRef.current = false
        focusAfterRemoveRef.current = false
        focusHeadAfterCloseRef.current = false
        restoreRemoveFocusRef.current = null
        rowPreviewRefs.current.clear()
        rowRemoveRefs.current.clear()
        setDocs([])
        setLoading(true)
        setOpen(false)
        setUrl('')
        setBusy(null)
        setError(null)
        setNotice(null)
        setPreview(null)
        setConfirmingId(null)
        setDragOver(false)
        let cancelled = false
        ;(async () => {
          try {
            await loadDocs(sessionId, controller.signal)
          } catch (err) {
            if (!cancelled && err && err.name !== 'AbortError' && activeRef.current === sessionId) {
              setError(t('loadFailed', { message: describeError(err) }))
            }
          } finally {
            if (!cancelled && activeRef.current === sessionId) setLoading(false)
          }
        })()
        return () => {
          cancelled = true
          controller.abort()
          if (controllerRef.current === controller) controllerRef.current = null
          if (activeRef.current === sessionId) activeRef.current = null
        }
      }, [sessionId])

      useEffect(() => {
        if (open) {
          focusHeadAfterCloseRef.current = false
          return
        }
        if (focusHeadAfterCloseRef.current) {
          focusHeadAfterCloseRef.current = false
          headButtonRef.current?.focus()
        }
      }, [open])

      useEffect(() => {
        if (!open) return
        if (previewOpen && focusPreviewOnOpenRef.current) {
          focusPreviewOnOpenRef.current = false
          backButtonRef.current?.focus()
        } else if (!previewOpen && focusAfterPreviewRef.current) {
          focusAfterPreviewRef.current = false
          rowPreviewRefs.current.get(previewReturnRef.current)?.focus()
        }
      }, [open, previewOpen])

      useEffect(() => {
        if (confirmingId !== null) {
          confirmButtonRef.current?.focus()
          return
        }
        if (restoreRemoveFocusRef.current !== null) {
          const id = restoreRemoveFocusRef.current
          restoreRemoveFocusRef.current = null
          rowRemoveRefs.current.get(id)?.focus()
        }
      }, [confirmingId])

      useEffect(() => {
        if (!open || preview !== null || busy !== null || !focusAfterRemoveRef.current) return
        focusAfterRemoveRef.current = false
        const firstRow = rowPreviewRefs.current.values().next().value
        if (firstRow) firstRow.focus()
        else urlInputRef.current?.focus()
      }, [open, preview, docs, busy])

      async function runBusy(label, work) {
        if (busyRef.current) return
        const sid = activeRef.current
        const controller = controllerRef.current
        if (!sid || !controller || controller.signal.aborted) return
        busyRef.current = true
        setBusy({ label })
        setError(null)
        setNotice(null)
        try {
          await work(sid, controller.signal)
        } catch (err) {
          if (err && err.name === 'AbortError') return
          if (activeRef.current === sid) setError(t('operationFailed', { message: describeError(err) }))
        } finally {
          if (activeRef.current === sid) {
            busyRef.current = false
            setBusy(null)
          }
        }
      }

      function closePreview({ restoreFocus = true } = {}) {
        previewTokenRef.current += 1
        focusPreviewOnOpenRef.current = false
        focusAfterPreviewRef.current = restoreFocus && preview !== null
        setPreview(null)
        setConfirmingId(null)
      }

      function handleOpenManager() {
        setOpen(true)
        previewTokenRef.current += 1
        setPreview(null)
        focusPreviewOnOpenRef.current = false
        focusAfterPreviewRef.current = false
        restoreRemoveFocusRef.current = null
        setError(null)
        setNotice(null)
        setConfirmingId(null)
        if (!loading) void refreshSilently()
      }

      function closePanel() {
        closePreview({ restoreFocus: false })
        focusAfterRemoveRef.current = false
        focusHeadAfterCloseRef.current = true
        setOpen(false)
      }

      function handleToggleOpen() {
        if (open) {
          closePanel()
          return
        }
        handleOpenManager()
      }

      function handleOpenForAdd() {
        setOpen(true)
        previewTokenRef.current += 1
        setPreview(null)
        focusPreviewOnOpenRef.current = false
        focusAfterPreviewRef.current = false
        focusHeadAfterCloseRef.current = false
        restoreRemoveFocusRef.current = null
        setError(null)
        setNotice(null)
        setConfirmingId(null)
        if (!loading) void refreshSilently()
        setTimeout(() => {
          const input = urlInputRef.current
          if (input && !input.disabled) input.focus()
        }, 0)
      }

      async function openPreview(doc) {
        const sid = activeRef.current
        const controller = controllerRef.current
        if (!sid || !controller) return
        const token = ++previewTokenRef.current
        previewReturnRef.current = doc.id
        focusPreviewOnOpenRef.current = true
        focusAfterPreviewRef.current = false
        restoreRemoveFocusRef.current = null
        setOpen(true)
        setError(null)
        setNotice(null)
        setConfirmingId(null)
        setPreview({ ...doc, loading: true, text: '', loadError: null })
        try {
          const payload = await apiGet('get', { sessionId: sid, id: doc.id }, controller.signal)
          if (token !== previewTokenRef.current || activeRef.current !== sid) return
          setPreview({ ...payload.document, loading: false, loadError: null })
        } catch (err) {
          if (err && err.name === 'AbortError') return
          if (token !== previewTokenRef.current || activeRef.current !== sid) return
          setPreview(prev => prev && prev.id === doc.id
            ? { ...prev, loading: false, loadError: t('previewLoadFailed', { message: describeError(err) }) }
            : prev)
        }
      }

      async function handleAddUrl(event) {
        event.preventDefault()
        const value = url.trim()
        if (value.length === 0 || busyRef.current) return
        await runBusy(t('addLinkBusy'), async (sid, signal) => {
          const payload = await apiPost('add-url', { sessionId: sid, url: value }, signal)
          if (signal.aborted || activeRef.current !== sid) return
          setUrl('')
          await loadDocs(sid, signal)
          if (payload.document.status === 'error') {
            setError(t('linkSavedError'))
          } else {
            setNotice({ text: t('added', { title: payload.document.title }), tone: 'success' })
          }
        })
      }

      async function addFiles(fileList) {
        const files = Array.from(fileList || [])
        if (files.length === 0 || busyRef.current) return
        await runBusy(t('uploadingFile', { name: files[0].name }), async (sid, signal) => {
          let added = 0
          let extractionErrors = 0
          const failures = []
          for (let index = 0; index < files.length; index++) {
            if (signal.aborted || activeRef.current !== sid) return
            const file = files[index]
            setBusy({ label: t('readingFile', { index: index + 1, total: files.length, name: file.name }) })
            try {
              if (file.size === 0) throw new Error(t('fileEmpty'))
              if (file.size > MAX_UPLOAD_BYTES) throw new Error(t('fileTooLarge'))
              const payload = await apiUpload(sid, file, signal)
              if (signal.aborted || activeRef.current !== sid) return
              added += 1
              if (payload.document.status === 'error') extractionErrors += 1
              await loadDocs(sid, signal)
            } catch (err) {
              if (err && err.name === 'AbortError') throw err
              failures.push(`${file.name}: ${describeError(err)}`)
            }
          }
          if (activeRef.current !== sid) return
          const details = failures.join('；')
          if (added === 0 && failures.length > 0) {
            setError(t('filesFailed', { details }))
          } else if (failures.length > 0) {
            setNotice({
              text: t('filesAddedWithFailures', { added, failed: failures.length, details }),
              tone: 'warn',
            })
          } else if (extractionErrors > 0) {
            setNotice({
              text: t('filesAddedWithErrors', { count: added, errors: extractionErrors }),
              tone: 'warn',
            })
          } else {
            setNotice({ text: t('filesAdded', { count: added }), tone: 'success' })
          }
        })
      }

      function handleFileInput(event) {
        const files = Array.from(event.target.files || [])
        event.target.value = ''
        void addFiles(files)
      }

      function handleDragOver(event) {
        if (!event.dataTransfer || !Array.from(event.dataTransfer.types || []).includes('Files')) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
        if (!dragOver) setDragOver(true)
      }

      function handleDragLeave(event) {
        if (event.currentTarget.contains(event.relatedTarget)) return
        setDragOver(false)
      }

      function handleDrop(event) {
        if (!event.dataTransfer || !event.dataTransfer.files || event.dataTransfer.files.length === 0) return
        event.preventDefault()
        event.stopPropagation()
        setDragOver(false)
        void addFiles(event.dataTransfer.files)
      }

      async function handleRemove(doc) {
        if (busyRef.current) return
        restoreRemoveFocusRef.current = null
        setConfirmingId(null)
        if (preview && preview.id === doc.id) closePreview({ restoreFocus: false })
        await runBusy(t('removeBusy'), async (sid, signal) => {
          await apiPost('remove', { sessionId: sid, id: doc.id }, signal)
          if (signal.aborted || activeRef.current !== sid) return
          await loadDocs(sid, signal)
          if (activeRef.current !== sid) return
          focusAfterRemoveRef.current = true
          setNotice({ text: t('removed', { title: doc.title }), tone: 'success' })
        })
      }

      async function handleRetry(doc) {
        await runBusy(t('retryBusy', { title: doc.title }), async (sid, signal) => {
          const payload = await apiPost('retry', { sessionId: sid, id: doc.id }, signal)
          if (signal.aborted || activeRef.current !== sid) return
          await loadDocs(sid, signal)
          if (payload.document.status === 'ready') {
            setNotice({ text: t('retrySuccess', { title: payload.document.title }), tone: 'success' })
          }
          else setError(t('retryStillFailed', { message: payload.document.error || t('noText') }))
        })
      }

      function handlePanelKeyDown(event) {
        if (event.key !== 'Escape') return
        event.stopPropagation()
        if (confirmingId !== null) {
          restoreRemoveFocusRef.current = confirmingId
          setConfirmingId(null)
          return
        }
        if (preview) {
          closePreview()
          return
        }
        closePanel()
      }

      function kindLabel(doc) {
        return t(KIND_LABEL_KEYS[doc.kind] || 'kindTxt')
      }

      function metaLabel(doc) {
        if (doc.status !== 'ready') return t('unavailable')
        const count = formatNumber(doc.chars)
        let meta = doc.kind === 'pdf' && Number.isInteger(doc.pages)
          ? t('pdfMeta', { pages: String(doc.pages), count })
          : t('chars', { count })
        if (doc.truncated) meta += ` · ${t('truncated')}`
        if (doc.origin === 'url' && doc.url) {
          const host = hostOf(doc.url)
          if (host) meta += ` · ${host}`
        }
        return meta
      }

      function renderChips() {
        if (docs.length === 0) {
          return h('span', { className: 'rm-hint' }, t('emptyHint'))
        }
        return h('div', { className: 'rm-chips' },
          ...docs.slice(0, 3).map((doc) => {
            const ready = doc.status === 'ready'
            return h('button', {
              key: doc.id,
              type: 'button',
              className: 'rm-chip',
              title: doc.title,
              'aria-label': t('openPreviewStatus', { title: doc.title, status: t(ready ? 'statusReady' : 'statusError') }),
              onClick: () => { void openPreview(doc) },
            },
            h('span', { className: `rm-state-glyph ${ready ? 'rm-state-ready' : 'rm-state-error'}`, 'aria-hidden': true }, ready ? '✓' : '!'),
            h('span', { className: 'rm-chip-title' }, doc.title))
          }),
          docs.length > 3
            ? h('button', {
                type: 'button', className: 'rm-chip', 'aria-label': t('manageTitle'),
                onClick: handleOpenManager,
              }, `+${docs.length - 3}`)
            : null)
      }

      function renderRow(doc) {
        const confirming = confirmingId === doc.id
        const ready = doc.status === 'ready'
        return h('li', { key: doc.id, className: 'rm-row' },
          h('button', {
            type: 'button', className: 'rm-row-main', onClick: () => { void openPreview(doc) },
            'aria-label': t('openPreviewStatus', { title: doc.title, status: t(ready ? 'statusReady' : 'statusError') }),
            ref: (node) => {
              if (node) rowPreviewRefs.current.set(doc.id, node)
              else rowPreviewRefs.current.delete(doc.id)
            },
          },
          h('span', { className: 'rm-kind' }, kindLabel(doc)),
          h('span', { className: 'rm-row-body' },
            h('span', { className: 'rm-row-title' }, doc.title),
            h('span', { className: 'rm-row-meta' }, metaLabel(doc)),
            doc.status === 'error'
              ? h('span', { className: 'rm-row-error' }, doc.error || t('noText'))
              : (doc.excerpt ? h('span', { className: 'rm-row-excerpt' }, doc.excerpt) : null))),
          h('div', { className: 'rm-row-actions' },
            doc.status === 'error' && doc.origin === 'url'
              ? h('button', {
                  type: 'button', className: 'rm-icon-btn', disabled: busy !== null,
                  title: t('retry'), 'aria-label': t('retryLabel', { title: doc.title }),
                  onClick: () => { void handleRetry(doc) },
                }, h(IconRetry, { size: 14 }))
              : null,
            confirming
              ? [
                  h('button', {
                    key: 'confirm', type: 'button', className: 'rm-mini-btn rm-mini-danger', disabled: busy !== null,
                    ref: confirmButtonRef,
                    onClick: () => { void handleRemove(doc) },
                  }, t('confirmRemove')),
                  h('button', {
                    key: 'cancel', type: 'button', className: 'rm-mini-btn', disabled: busy !== null,
                    onClick: () => { restoreRemoveFocusRef.current = doc.id; setConfirmingId(null) },
                  }, t('cancel')),
                ]
              : h('button', {
                  type: 'button', className: 'rm-icon-btn rm-danger-icon', disabled: busy !== null,
                  title: t('remove'), 'aria-label': t('removeLabel', { title: doc.title }),
                  onClick: () => { setConfirmingId(doc.id) },
                  ref: (node) => {
                    if (node) rowRemoveRefs.current.set(doc.id, node)
                    else rowRemoveRefs.current.delete(doc.id)
                  },
                }, h(IconTrash, { size: 14 }))))
      }

      function renderList() {
        if (loading) {
          return h('div', { className: 'rm-loading' },
            h('span', { className: 'rm-spinner', 'aria-hidden': true }),
            h('span', null, t('loading')))
        }
        if (docs.length === 0) {
          return h('div', { className: 'rm-empty' },
            h('div', { className: 'rm-empty-title' }, t('emptyTitle')),
            h('div', { className: 'rm-empty-body' }, t('emptyBody')))
        }
        return h('div', { className: 'rm-list-wrap' },
          h('div', { className: 'rm-list-head' },
            h('span', null, t('attachedCount', { count: docs.length }))),
          h('ul', { className: 'rm-list' }, ...docs.map(renderRow)))
      }

      function renderPreview() {
        const item = preview
        let body
        if (item.loading) {
          body = h('div', { className: 'rm-loading' },
            h('span', { className: 'rm-spinner', 'aria-hidden': true }),
            h('span', null, t('loadingText')))
        } else if (item.loadError) {
          body = h('div', { className: 'rm-preview-error', role: 'alert' }, item.loadError)
        } else if (item.status !== 'ready') {
          body = h('div', { className: 'rm-preview-error' }, item.error || t('noText'))
        } else {
          body = h('pre', { className: 'rm-preview-text', tabIndex: 0 }, item.text || t('noText'))
        }
        return h(React.Fragment, null,
          h('div', { className: 'rm-preview-head' },
            h('button', { type: 'button', className: 'rm-back', ref: backButtonRef, onClick: () => closePreview() },
              h(IconBack, { size: 14 }), h('span', null, t('back'))),
            item.url
              ? h('a', {
                  className: 'rm-external', href: item.url, target: '_blank', rel: 'noopener noreferrer',
                }, h(IconExternal, { size: 13 }), h('span', null, t('openOriginal')))
              : null),
          h('div', { className: 'rm-preview-title' }, item.title),
          h('div', { className: 'rm-preview-meta' },
            h('span', { className: 'rm-kind' }, kindLabel(item)),
            h('span', null, metaLabel(item))),
          item.source ? h('div', { className: 'rm-preview-source', title: item.source }, item.source) : null,
          body)
      }

      function renderManager() {
        return h(React.Fragment, null,
          h('div', { className: 'rm-panel-head' },
            h('div', null,
              h('div', { className: 'rm-panel-title' }, t('manageTitle')),
              h('div', { className: 'rm-panel-sub' }, t('scopeHint'))),
            h('div', { className: 'rm-head-actions' },
              h('button', {
                type: 'button', className: 'rm-icon-btn', title: t('refresh'), 'aria-label': t('refresh'),
                disabled: busy !== null, onClick: () => { void refreshSilently() },
              }, h(IconRefresh, { size: 14 })),
              h('button', {
                type: 'button', className: 'rm-icon-btn', title: t('close'), 'aria-label': t('close'),
                onClick: closePanel,
              }, h(IconClose, { size: 15 })))),
          busy !== null
            ? h('div', { className: 'rm-busy-row', role: 'status' },
                h('span', { className: 'rm-spinner', 'aria-hidden': true }),
                h('span', null, busy.label))
            : null,
          error !== null ? h('div', { className: 'rm-alert rm-alert-error', role: 'alert' }, error) : null,
          notice !== null
            ? h('div', {
                className: `rm-alert ${notice.tone === 'warn' ? 'rm-alert-warn' : 'rm-alert-success'}`,
                role: 'status',
              }, notice.text)
            : null,
          h('form', { className: 'rm-url-form', onSubmit: handleAddUrl },
            h('input', {
              ref: urlInputRef, className: 'rm-input', type: 'text', inputMode: 'url',
              value: url, onChange: event => { setUrl(event.target.value) },
              placeholder: t('urlPlaceholder'), 'aria-label': t('urlLabel'),
              spellCheck: false, autoComplete: 'off', autoCapitalize: 'off',
              disabled: busy !== null,
            }),
            h('button', { type: 'submit', className: 'rm-primary', disabled: busy !== null || url.trim().length === 0 },
              t('addLink'))),
          h('div', {
            className: `rm-drop${dragOver ? ' is-over' : ''}`,
            onDragOver: handleDragOver, onDragLeave: handleDragLeave, onDrop: handleDrop,
          },
          h('input', {
            ref: fileInputRef, type: 'file', multiple: true, accept: ACCEPT,
            style: { display: 'none' }, onChange: handleFileInput, tabIndex: -1, 'aria-hidden': true,
          }),
          h('button', {
            type: 'button', className: 'rm-secondary', disabled: busy !== null,
            onClick: () => { if (fileInputRef.current) fileInputRef.current.click() },
          }, h(IconUpload, { size: 14 }), h('span', null, t('chooseFiles'))),
          h('span', { className: 'rm-drop-hint' }, t('dropHint'))),
          renderList())
      }

      const panelId = `rm-panel-${String(sessionId).replace(/[^a-zA-Z0-9_-]/g, '-')}`
      return h('div', { className: 'rm-root', 'data-reference-materials': '' },
        h('style', null, CSS),
        h('div', { className: 'rm-dock' },
          h('div', { className: 'rm-surface' },
            h('div', { className: 'rm-bar', role: 'region', 'aria-label': t('title') },
              h('button', {
                type: 'button', className: 'rm-head', 'aria-expanded': open, 'aria-controls': panelId,
                ref: headButtonRef,
                onClick: handleToggleOpen,
              },
              h('span', { className: 'rm-icon' }, h(IconPaperclip, { size: 14 })),
              h('span', null, t('title')),
              docs.length > 0 ? h('span', { className: 'rm-count' }, String(docs.length)) : null),
              renderChips(),
              h('button', {
                type: 'button', className: 'rm-add', 'aria-expanded': open, 'aria-controls': panelId,
                onClick: handleOpenForAdd,
              }, h(IconPlus, { size: 14 }), h('span', null, t('add')))),
            busy !== null
              ? h('div', { className: 'rm-progress', role: 'progressbar', 'aria-label': busy.label, 'aria-valuetext': busy.label },
                  h('div', { className: 'rm-progress-bar' }))
              : null,
            open
              ? h('div', {
                  id: panelId, className: 'rm-panel', role: 'region', 'aria-label': t('title'),
                  'aria-busy': busy !== null, onKeyDown: handlePanelKeyDown,
                }, preview ? renderPreview() : renderManager())
              : null)))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'conversation-references: locale')
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'conversation-references',
          order: 20,
          locale: NS,
        }, ReferenceDock))
      },
    }
  },
})
