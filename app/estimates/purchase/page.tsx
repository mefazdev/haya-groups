import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PurchaseApp from "@/components/purchase/PurchaseApp";
import { SESSION_COOKIE, isValidSession } from "@/lib/estimate/auth";
import { ESTIMATE_PWA_METADATA, ESTIMATE_PWA_VIEWPORT } from "@/lib/estimate/pwa";
import {
  getPurchaseCatalog,
  listPurchaseOrders,
  listPurchaseShops,
} from "@/lib/purchase/repo";

export const dynamic = "force-dynamic";

export const viewport = ESTIMATE_PWA_VIEWPORT;

export const metadata: Metadata = {
  title: "Kitchen Purchase | Adco Caterers",
  robots: { index: false, follow: false },
  ...ESTIMATE_PWA_METADATA,
};

export default async function PurchasePage() {
  const sessionCookies = (await cookies()).getAll(SESSION_COOKIE);
  if (!sessionCookies.some((c) => isValidSession(c.value))) redirect("/estimates/login");

  const [initialOrders, initialShops, initialCatalog] = await Promise.all([
    listPurchaseOrders(),
    listPurchaseShops(),
    getPurchaseCatalog(),
  ]);

  return (
    <PurchaseApp
      initialOrders={initialOrders}
      initialShops={initialShops}
      initialCatalog={initialCatalog}
    />
  );
}
