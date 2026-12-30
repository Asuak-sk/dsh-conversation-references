/** Shared limits and constants for conversation reference materials. */

export const DOMAIN_NAME = 'conversation_references'
export const DOMAIN_VERSION = 1

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024
export const MAX_URL_BYTES = 20 * 1024 * 1024
export const MAX_JSON_BYTES = 64 * 1024
export const MAX_TEXT_CHARS = 1_200_000
export const MAX_URL_LENGTH = 8192
export const URL_TIMEOUT_MS = 30_000
export const MAX_FILE_NAME_LENGTH = 240

export const READ_DEFAULT_CHARS = 8_000
export const READ_MAX_CHARS = 20_000
export const SEARCH_MAX_RESULTS = 20

export const TEXT_EXTENSIONS = ['.md', '.markdown', '.txt', '.text', '.log', '.json', '.csv', '.tsv', '.xml', '.yaml', '.yml']
export const HTML_EXTENSIONS = ['.html', '.htm', '.xhtml']
export const PDF_EXTENSIONS = ['.pdf']

/** Route prefix registered on the Host web server. Relative paths are used by the Client. */
export const ROUTE_PREFIX = '/reference-materials'
