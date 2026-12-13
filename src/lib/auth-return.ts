export function validInviteToken(token: string) {
  return /^[A-Za-z0-9_-]{20,120}$/.test(token);
}

export function authReturn(locale: string, next: string | null | undefined, allowRecovery = false) {
  const match = /^\/(he|en)\/(dashboard|update-password|invite\/([A-Za-z0-9_-]+))$/.exec(next ?? "");
  if (match && (match[2] === "dashboard" || (allowRecovery && match[2] === "update-password")
    || (match[3] && validInviteToken(match[3])))) return match[0];
  return `/${locale === "en" ? "en" : "he"}/dashboard`;
}
