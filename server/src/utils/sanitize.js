import sanitizeHtml from 'sanitize-html'

const DEFAULT_ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'blockquote',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'a',
  'span',
]

const DEFAULT_ALLOWED_ATTR = {
  a: ['href', 'name', 'target', 'rel'],
  span: ['style'],
  p: ['style'],
  h1: ['style'],
  h2: ['style'],
  h3: ['style'],
  h4: ['style'],
  h5: ['style'],
  h6: ['style'],
  blockquote: ['style'],
}

const DEFAULT_ALLOWED_SCHEMES = ['http', 'https', 'mailto']

export function sanitizeRichTextHtml(input) {
  const html = String(input || '')
  return sanitizeHtml(html, {
    allowedTags: DEFAULT_ALLOWED_TAGS,
    allowedAttributes: DEFAULT_ALLOWED_ATTR,
    allowedSchemes: DEFAULT_ALLOWED_SCHEMES,
    allowProtocolRelative: false,
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true),
    },
    disallowedTagsMode: 'discard',
  })
}

