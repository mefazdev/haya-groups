import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PurchaseManageClient from "@/components/purchase/PurchaseManageClient";
import { SESSION_COOKIE, isValidSession } from "@/lib/estimate/auth";
import { ESTIMATE_PWA_METADATA, ESTIMATE_PWA_VIEWPORT } from "@/lib/estimate/pwa";
import { getPurchaseCatalog, listPurchaseShops } from "@/lib/purchase/repo";

export const dynamic = "force-dynamic";

export const viewport = ESTIMATE_PWA_VIEWPORT;

export const metadata: Metadata = {
  title: "Purchase Items & Shops | Adco Caterers",
  robots: { index: false, follow: false },
  ...ESTIMATE_PWA_METADATA,
};

export default async function PurchaseManagePage() {
  const sessionCookies = (await cookies()).getAll(SESSION_COOKIE);
  if (!sessionCookies.some((c) => isValidSession(c.value))) redirect("/adco/login");

  const [initialCatalog, initialShops] = await Promise.all([
    getPurchaseCatalog(),
    listPurchaseShops(),
  ]);

  return (
    <PurchaseManageClient
      initialCatalog={initialCatalog}
      initialShops={initialShops}
    />
  );
}
