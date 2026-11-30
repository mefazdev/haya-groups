import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import EstimatePwaInstall from "@/components/estimate/EstimatePwaInstall";
import { SESSION_COOKIE, isValidSession } from "@/lib/estimate/auth";
import { ESTIMATE_PWA_METADATA, ESTIMATE_PWA_VIEWPORT } from "@/lib/estimate/pwa";
import { getMenuCatalog, listEstimates } from "@/lib/estimate/repo";
import {
  getPurchaseCatalog,
  listPurchaseOrders,
  listPurchaseShops,
} from "@/lib/purchase/repo";

export const dynamic = "force-dynamic";

export const viewport = ESTIMATE_PWA_VIEWPORT;

export const metadata: Metadata = {
  title: "Adco Caterers",
  robots: { index: false, follow: false },
  ...ESTIMATE_PWA_METADATA,
};

export default async function AdcoHubPage() {
  const sessionCookies = (await cookies()).getAll(SESSION_COOKIE);
  if (!sessionCookies.some((c) => isValidSession(c.value))) redirect("/adco/login");

  const [estimates, menuCatalog, orders, shops, purchaseCatalog] = await Promise.all([
    listEstimates(),
    getMenuCatalog(),
    listPurchaseOrders(),
    listPurchaseShops(),
    getPurchaseCatalog(),
  ]);

  const dishCount = menuCatalog.reduce((sum, cat) => sum + cat.items.length, 0);
  const purchaseItemCount = purchaseCatalog.reduce((sum, cat) => sum + cat.items.length, 0);

  const options = [
    {
      href: "/adco/estimates",
      title: "Catering Estimates",
      description: "Create, edit, duplicate, and share event catering estimates and menus as PDF.",
      stat: `${estimates.length} estimate${estimates.length === 1 ? "" : "s"}`,
      cta: "Open Estimates →",
      featured: true,
    }, {
      href: "/adco/purchase",
      title: "Kitchen Purchase Orders",
      description: "Select products & quantities, generate PDF, and send orders to shops via WhatsApp.",
      stat: `${orders.length} order${orders.length === 1 ? "" : "s"}`,
      cta: "Open Orders →",
      featured: true,
    },

    {
      href: "/adco/purchase/manage",
      title: "Purchase Items & Shops",
      description: "Manage your kitchen product list and saved shopkeeper WhatsApp contacts.",
      stat: `${purchaseItemCount} products · ${shops.length} shop${shops.length === 1 ? "" : "s"}`,
      cta: "Manage Items & Shops →",
      featured: false,
    },
    {
      href: "/adco/menu",
      title: "Dishes & Categories",
      description: "Manage catering menu categories, dishes, and service items used in estimates.",
      stat: `${dishCount} dishes · ${menuCatalog.length} categories`,
      cta: "Manage Menu →",
      featured: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8f3ea] text-[#26221c] font-inter">
      <header className="bg-[#14120f] py-3">
        <div className="max-w-275 mx-auto px-4 md:px-8 flex items-center justify-between gap-3">
          <div className="relative h-12 w-16 shrink-0">
            <Image src="/images/adco-logo.png" alt="Adco Caterers" className="object-contain" fill />
          </div>
          <div className="flex items-center gap-3">
            <form action="/adco/api/logout" method="POST">
              <button type="submit" className="min-h-11 px-2 text-base text-[#f8f3ea] underline underline-offset-4">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-275 mx-auto px-4 md:px-8 py-7 md:py-12 space-y-6">
        <div>
          <h1 className="text-3xl font-playfair text-[#5c4726]">Adco Caterers</h1>

        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {options.map((opt) => (
            <Link
              key={opt.href}
              href={opt.href}
              className={`group rounded-xl border p-5 flex flex-col justify-between gap-4 transition-all ${opt.featured
                ? "border-[#a88a55] bg-white hover:bg-[#fcf9f3] shadow-xs"
                : "border-[#e4d9c3] bg-[#fcf9f3] hover:bg-white"
                }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-playfair text-2xl text-[#5c4726] group-hover:text-[#3f2f16]">
                    {opt.title}
                  </h2>
                </div>

              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e4d9c3]">
                <span className="text-xs font-medium text-[#7a7163]">{opt.stat}</span>
                <span className="text-sm font-semibold text-[#6f5629] group-hover:translate-x-0.5 transition-transform">
                  {opt.cta}
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="pt-4 flex justify-center">
          <EstimatePwaInstall variant="page" />
        </div>
      </main>
    </div>
  );
}
