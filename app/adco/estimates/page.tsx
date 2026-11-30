import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import EstimatesClient from "@/components/estimate/EstimatesClient";
import { SESSION_COOKIE, isValidSession } from "@/lib/estimate/auth";
import { ESTIMATE_PWA_METADATA, ESTIMATE_PWA_VIEWPORT } from "@/lib/estimate/pwa";
import { getMenuCatalog, listEstimates } from "@/lib/estimate/repo";

export const dynamic = "force-dynamic";

export const viewport = ESTIMATE_PWA_VIEWPORT;

export const metadata: Metadata = {
  title: "Catering Estimates | Adco Caterers",
  robots: { index: false, follow: false },
  ...ESTIMATE_PWA_METADATA,
};

export default async function CateringEstimatesPage() {
  const sessionCookies = (await cookies()).getAll(SESSION_COOKIE);
  if (!sessionCookies.some((c) => isValidSession(c.value))) redirect("/adco/login");

  const [initialEstimates, initialMenuCatalog] = await Promise.all([
    listEstimates(),
    getMenuCatalog(),
  ]);

  return (
    <EstimatesClient
      initialEstimates={initialEstimates}
      initialMenuCatalog={initialMenuCatalog}
    />
  );
}
