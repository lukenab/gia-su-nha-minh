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
      // Easy-to-guess entry points for the team. They only forward to the
      // admin area, which still requires a signed-in, allow-listed account.
      { source: "/login", destination: "/admin/login", permanent: false },
      { source: "/signin", destination: "/admin/login", permanent: false },
      { source: "/dashboard", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
