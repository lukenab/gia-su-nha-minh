import localFont from "next/font/local";

/*
 * Be Vietnam Pro (SIL Open Font License) for the brand name, the sign-in pages
 * and the learner and tutor pages, from the same files as the public site.
 */
export const brandFont = localFont({
  src: [
    {
      path: "../../features/landing/fonts/BeVietnamPro-Regular.woff2",
      weight: "400",
    },
    {
      path: "../../features/landing/fonts/BeVietnamPro-Medium.woff2",
      weight: "500",
    },
    {
      path: "../../features/landing/fonts/BeVietnamPro-SemiBold.woff2",
      weight: "600",
    },
    {
      path: "../../features/landing/fonts/BeVietnamPro-Bold.woff2",
      weight: "700",
    },
  ],
  variable: "--brand-font",
  display: "swap",
});
