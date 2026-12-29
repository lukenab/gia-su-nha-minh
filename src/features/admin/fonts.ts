import localFont from "next/font/local";

/*
 * Be Vietnam Pro (SIL Open Font License) for the admin area. Uses the same
 * self-hosted files as the public site (see features/landing/fonts.ts), so
 * no extra font files are stored and builds do not depend on network access.
 */
export const adminFont = localFont({
  src: [
    { path: "../landing/fonts/BeVietnamPro-Regular.woff2", weight: "400" },
    { path: "../landing/fonts/BeVietnamPro-Medium.woff2", weight: "500" },
    { path: "../landing/fonts/BeVietnamPro-SemiBold.woff2", weight: "600" },
    { path: "../landing/fonts/BeVietnamPro-Bold.woff2", weight: "700" },
  ],
  variable: "--admin-font",
  display: "swap",
});

/** Class name that defines the font variable; put it on the admin root. */
export const adminFontVariables = adminFont.variable;
