function gatewayOrigin(value: string) {
  if (!value || (/^\/(?![\/\\])/.test(value) && !/[\\?#\s]/.test(value))) return '';
  let url: URL;
  try { url = new URL(value); }
  catch { throw new Error('VITE_API_URL must be an HTTPS URL or a same-origin absolute path.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('VITE_API_URL must use HTTPS without credentials, query parameters or fragments.');
  }
  return url.origin;
}

export function productionPolicy(gateway = '', accounts = false) {
  const connections = ["'self'", 'https://api.openalex.org', 'https://api.crossref.org', 'https://www.ebi.ac.uk', 'https://api.ror.org/v2/organizations', 'https://gtr.ukri.org/api/v3/awards'];
  connections.push('https://tnoeriblyzotelwizlgz.supabase.co');
  connections.push('https://raw.githubusercontent.com/rishadamin001/research-tracker-app/main/research-atlas/public/data/conferences-v1.json');
  const origin = gatewayOrigin(gateway);
  if (origin && !connections.includes(origin)) connections.push(origin);
  if (accounts) connections.push('https://accounts.google.com/gsi/');
  const csp = [
    "default-src 'none'",
    accounts ? "script-src 'self' https://accounts.google.com/gsi/client" : "script-src 'self'",
    accounts ? "style-src 'self' https://accounts.google.com/gsi/style" : "style-src 'self'",
    ...(accounts ? ['frame-src https://accounts.google.com/gsi/'] : []),
    "img-src 'self' data: https://lh3.googleusercontent.com https://lh4.googleusercontent.com https://lh5.googleusercontent.com https://lh6.googleusercontent.com",
    "font-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    `connect-src ${connections.join(' ')}`,
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'self'",
  ].join('; ');
  return {
    csp,
    referrerPolicy: 'strict-origin-when-cross-origin',
    headers: {
      'Content-Security-Policy': `${csp}; frame-ancestors 'none'`,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
  };
}
