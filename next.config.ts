import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Each deployment also gets its own address, which Supabase Auth does not accept as a return address:
  // it would send people to the default site of the shared project after sign-in. Always use the main address.
  redirects: async () => [{
    source: "/:path*",
    has: [{ type: "host", value: "smartfinance-.+-nisan-sinai-projects\\.vercel\\.app" }],
    destination: "https://smartfinance-web.vercel.app/:path*",
    permanent: false,
  }],
  // The Content-Security-Policy is set per request in src/proxy.ts.
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    ],
  }],
};

export default withNextIntl(nextConfig);
