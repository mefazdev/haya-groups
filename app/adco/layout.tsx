import type { Metadata, Viewport } from "next";
import { ESTIMATE_PWA_METADATA, ESTIMATE_PWA_VIEWPORT } from "@/lib/estimate/pwa";

export const viewport: Viewport = ESTIMATE_PWA_VIEWPORT;

export const metadata: Metadata = {
  title: "Adco Caterers",
  robots: { index: false, follow: false },
  ...ESTIMATE_PWA_METADATA,
};

export default function AdcoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
