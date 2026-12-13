import en from "../../../../../messages/en.json";
import he from "../../../../../messages/he.json";

export function generateStaticParams() {
  return [{ language: "he" }, { language: "en" }];
}

export const dynamicParams = false;

export async function GET(_request: Request, { params }: { params: Promise<{ language: string }> }) {
  const { language } = await params;
  const messages = language === "en" ? en : he;
  const direction = language === "en" ? "ltr" : "rtl";
  const html = `<!doctype html><html lang="${language}" dir="${direction}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${messages.app.name}</title>
<style>
body{margin:0;min-height:100svh;display:grid;place-items:center;background:#f4f6fa;color:#141a36;font-family:Arial,sans-serif}
main{margin:1rem;padding:2rem;max-width:32rem;border:1px solid #dfe4ed;border-radius:1.25rem;background:white}
h1{margin-block:.45rem .75rem} p{line-height:1.55} a{color:#3532a1;font-weight:bold}
</style></head>
<body><main><strong>${messages.app.name}</strong><h1>${messages.install.offlineTitle}</h1>
<p>${messages.install.offlineCopy}</p><a href="/${language}">${messages.install.tryAgain}</a></main></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
