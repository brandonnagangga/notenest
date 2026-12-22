import { describe, expect, it } from 'vitest';
import { htmlToPlainText, isSafeUrl, normalizeUrl, sanitizeHtml } from '@/lib/sanitize';

describe('Sanitization & URL Safety', () => {
  it('strips dangerous script tags and inline event handlers', () => {
    const dirty = '<p>Hello</p><script>alert("xss")</script><img src=x onerror="alert(1)" /><a href="javascript:alert(1)">bad</a>';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('<p>Hello</p>');
  });

  it('preserves safe formatting and adds rel/target to external links', () => {
    const clean = sanitizeHtml('<p><b>Bold</b> and <a href="https://example.com">link</a></p>');
    expect(clean).toContain('<b>Bold</b>');
    expect(clean).toContain('href="https://example.com"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });

  it('validates and normalizes URLs safely', () => {
    expect(isSafeUrl('https://notenest.app')).toBe(true);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(normalizeUrl('example.com')).toBe('https://example.com');
    expect(normalizeUrl('javascript:void(0)')).toBe('');
  });

  it('extracts plain text cleanly from HTML', () => {
    expect(htmlToPlainText('<h2>Title</h2><p>Body text</p>')).toBe('Title Body text');
  });
});
