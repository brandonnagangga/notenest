import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'p',
  'br',
  'b',
  'strong',
  'i',
  'em',
  'u',
  's',
  'h1',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'a',
  'code',
  'pre',
  'blockquote',
  'div',
  'span',
];

const ALLOWED_ATTR = ['href', 'target', 'rel'];

export function sanitizeHtml(dirty: string): string {
  if (!dirty) return '';
  if (typeof window === 'undefined') {
    return dirty.replace(/<[^>]*>/g, '');
  }

  const clean = DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style'],
  });

  // Ensure all anchor links use safe protocols and rel="noopener noreferrer"
  const template = document.createElement('template');
  template.innerHTML = clean;
  const links = template.content.querySelectorAll('a');
  links.forEach((a) => {
    const href = a.getAttribute('href') ?? '';
    if (!isSafeUrl(href)) {
      a.removeAttribute('href');
    } else {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return template.innerHTML;
}

export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed, 'https://example.com');
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return isSafeUrl(trimmed) ? trimmed : '';
  }
  const withProto = `https://${trimmed}`;
  return isSafeUrl(withProto) ? withProto : '';
}

export function htmlToPlainText(html: string): string {
  if (!html) return '';
  const withSpacing = html.replace(/<\/(p|div|h[1-6]|li|blockquote|pre)>|<br\s*\/?>/gi, ' ');
  if (typeof window === 'undefined') {
    return withSpacing.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const div = document.createElement('div');
  div.innerHTML = sanitizeHtml(withSpacing);
  return (div.textContent || div.innerText || '').replace(/\s+/g, ' ').trim();
}
