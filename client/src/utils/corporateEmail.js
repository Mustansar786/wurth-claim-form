/** Must match server ALLOWED_EMAIL_DOMAINS (also enforced by the API). */
export const ALLOWED_EMAIL_DOMAINS = ['wps-gulf.com', 'wurth.com'];

const BLOCKED_PUBLIC_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'protonmail.com',
  'proton.me',
  'mail.com',
  'yandex.com',
  'gmx.com',
  'zoho.com',
]);

export function extractEmailDomain(email) {
  const normalized = String(email || '')
    .toLowerCase()
    .trim();
  const at = normalized.lastIndexOf('@');
  if (at < 1 || at === normalized.length - 1) return null;
  if (normalized.indexOf('@') !== at || /\s/.test(normalized)) return null;
  return normalized.slice(at + 1);
}

/**
 * @returns {{ ok: true } | { ok: false, message: string }}
 */
export function validateCorporateEmail(email) {
  const domain = extractEmailDomain(email);
  if (!domain) {
    return { ok: false, message: 'Enter a valid corporate email address' };
  }
  if (BLOCKED_PUBLIC_DOMAINS.has(domain)) {
    return {
      ok: false,
      message: `Personal email (@${domain}) is not allowed. Use your WPS corporate email (e.g. name@wps-gulf.com).`,
    };
  }
  if (!ALLOWED_EMAIL_DOMAINS.includes(domain)) {
    return {
      ok: false,
      message: `Only corporate domains are allowed: ${ALLOWED_EMAIL_DOMAINS.map((d) => `@${d}`).join(', ')}. Gmail and other personal emails cannot sign in.`,
    };
  }
  return { ok: true };
}
