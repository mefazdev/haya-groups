import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MenuManagerPageClient from "@/components/estimate/MenuManagerPageClient";
import { SESSION_COOKIE, isValidSession } from "@/lib/estimate/auth";
import { ESTIMATE_PWA_METADATA, ESTIMATE_PWA_VIEWPORT } from "@/lib/estimate/pwa";
import { getMenuCatalog } from "@/lib/estimate/repo";

export const dynamic = "force-dynamic";

export const viewport = ESTIMATE_PWA_VIEWPORT;

export const metadata: Metadata = {
  title: "Dishes & Categories | Adco Caterers",
  robots: { index: false, follow: false },
  ...ESTIMATE_PWA_METADATA,
};

export default async function EstimatesMenuPage() {
  const sessionCookies = (await cookies()).getAll(SESSION_COOKIE);
  if (!sessionCookies.some((c) => isValidSession(c.value))) redirect("/adco/login");

  const initialCatalog = await getMenuCatalog();
  return <MenuManagerPageClient initialCatalog={initialCatalog} />;
}
