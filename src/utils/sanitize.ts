/**
 * Sanitizes HTML content to prevent XSS attacks.
 * Strips script tags, event handlers, and other dangerous content.
 * Allows safe HTML tags like headings, paragraphs, links, lists, and text formatting.
 */
export function sanitizeHtml(html: string): string {
  // Strip script tags and their content
  let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Strip on* event handlers
  sanitized = sanitized.replace(/\s+on\w+="[^"]*"/gi, '');
  sanitized = sanitized.replace(/\s+on\w+='[^']*'/gi, '');
  sanitized = sanitized.replace(/\s+on\w+=\S+/gi, '');
  
  // Strip javascript: URLs
  sanitized = sanitized.replace(/href=["']javascript:[^"']*["']/gi, '');
  sanitized = sanitized.replace(/src=["']javascript:[^"']*["']/gi, '');
  
  // Strip <iframe>, <embed>, <object>, <style> tags
  sanitized = sanitized.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');
  sanitized = sanitized.replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '');
  sanitized = sanitized.replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '');
  sanitized = sanitized.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  
  // Strip <link> tags
  sanitized = sanitized.replace(/<link\b[^>]*>/gi, '');
  
  // Strip <meta> tags
  sanitized = sanitized.replace(/<meta\b[^>]*>/gi, '');
  
  // Strip dangerously generic attributes
  sanitized = sanitized.replace(/\s+data-[^=]+="[^"]*"/gi, '');
  
  return sanitized;
}
