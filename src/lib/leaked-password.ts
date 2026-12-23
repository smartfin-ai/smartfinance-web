/**
 * Whether the password appears in the public Pwned Passwords list. Only 5 of the 40 hash characters
 * leave the browser. If the list cannot be reached the answer is false, so an outage never blocks sign-up.
 */
export async function isLeakedPassword(password: string): Promise<boolean> {
  try {
    const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
    const response = await fetch(`/api/password-range/${hash.slice(0, 5)}`, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return false;
    // Lines are SUFFIX:COUNT. Padding lines have a count of 0.
    return (await response.text()).split(/\r?\n/).some((line) => {
      const [suffix, count] = line.split(":");
      return suffix === hash.slice(5) && Number(count) > 0;
    });
  } catch {
    return false;
  }
}
