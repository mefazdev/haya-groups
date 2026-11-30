import type { Metadata, Viewport } from "next";

export const ESTIMATE_PWA_METADATA: Pick<Metadata, "manifest" | "icons" | "appleWebApp"> = {
  manifest: "/adco/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/adco/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/adco/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/adco/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/adco/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Adco Caterers",
    statusBarStyle: "black-translucent",
  },
};

export const ESTIMATE_PWA_VIEWPORT: Viewport = {
  themeColor: "#14120f",
};
