// Relays one range of the free Pwned Passwords list, so the visitor's browser never contacts another
// company. Only the first 5 characters of the hash arrive here; the password cannot be derived from them.
export async function GET(_request: Request, { params }: { params: Promise<{ prefix: string }> }) {
  const { prefix } = await params;
  if (!/^[0-9A-F]{5}$/.test(prefix)) return new Response(null, { status: 400 });
  try {
    const range = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true", "User-Agent": "password-range-check" },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!range.ok) return new Response(null, { status: 502 });
    return new Response(await range.text(), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
