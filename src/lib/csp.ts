// Pages that render per request get a nonce. Everything else is prerendered, where a nonce cannot be
// injected, so those public pages allow inline scripts but still restrict every other source.
const perRequest = /^\/(?:he|en)\/(?:dashboard|profile|login|update-password|invite|w)(?:\/|$)/;

export function needsNonce(pathname: string) {
  return perRequest.test(pathname);
}

export function contentSecurityPolicy({ nonce, apiUrl, supabaseUrl, development = false }: {
  nonce?: string; apiUrl: string; supabaseUrl: string; development?: boolean;
}) {
  const api = new URL(apiUrl).origin;
  const supabase = new URL(supabaseUrl).origin;
  return [
    "default-src 'self'",
    `script-src 'self' ${nonce ? `'nonce-${nonce}'` : "'unsafe-inline'"}${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // Supabase Realtime uses the same host over WebSocket.
    `connect-src 'self' ${api} ${supabase} ${supabase.replace(/^http/, "ws")}${development ? " ws:" : ""}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
