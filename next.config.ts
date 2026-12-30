import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  experimental: {
    cpus: 1,
    // Seconds the browser may reuse a page it has already loaded, so going
    // back and forth in the admin area is instant. Saving a change calls
    // router.refresh(), which drops these copies at once.
    staleTimes: { dynamic: 30, static: 60 },
  },
  // Keep links from earlier versions of the site working.
  async redirects() {
    return [
      {
        source: "/yeu-cau-tim-gia-su",
        destination: "/get-started",
        permanent: true,
      },
      {
        source: "/chinh-sach-bao-mat",
        destination: "/privacy",
        permanent: true,
      },
      { source: "/dieu-khoan", destination: "/terms", permanent: true },
      // The sign-in pages used to be inside the admin area. The query is kept,
      // so password links that were already sent still work.
      { source: "/admin/login", destination: "/login", permanent: false },
      {
        source: "/admin/forgot-password",
        destination: "/forgot-password",
        permanent: false,
      },
      {
        source: "/admin/reset-password",
        destination: "/reset-password",
        permanent: false,
      },
      // Easy-to-guess entry points. The admin area still requires a
      // signed-in, allow-listed account.
      { source: "/signin", destination: "/login", permanent: false },
      { source: "/dashboard", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
