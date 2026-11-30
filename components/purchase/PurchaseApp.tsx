"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/lib/estimate/utils";
import type {
  PurchaseCategoryRecord,
  PurchaseOrderRecord,
  PurchaseShopRecord,
} from "@/lib/purchase/types";
import PurchaseEditor from "./PurchaseEditor";
import PurchaseManageView from "./PurchaseManageView";

interface Props {
  initialOrders: PurchaseOrderRecord[];
  initialShops: PurchaseShopRecord[];
  initialCatalog: PurchaseCategoryRecord[];
}

type View =
  | { kind: "list" }
  | { kind: "edit"; order: PurchaseOrderRecord }
  | { kind: "manage" };

export default function PurchaseApp({
  initialOrders,
  initialShops,
  initialCatalog,
}: Props) {
  const [view, setView] = useState<View>({ kind: "list" });
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>(initialOrders);
  const [shops, setShops] = useState<PurchaseShopRecord[]>(initialShops);
  const [catalog, setCatalog] = useState<PurchaseCategoryRecord[]>(initialCatalog);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const refreshAll = async () => {
    try {
      const res = await fetch("/adco/api/purchase/orders", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setOrders(data.orders);
      setShops(data.shops);
      setCatalog(data.catalog);
    } catch {
      // Ignore silent refresh error
    }
  };

  if (view.kind === "manage") {
    return (
      <PurchaseManageView
        catalog={catalog}
        shops={shops}
        onCatalogChange={setCatalog}
        onShopsChange={setShops}
        onBack={() => setView({ kind: "list" })}
      />
    );
  }

  if (view.kind === "edit") {
    return (
      <PurchaseEditor
        key={view.order.id}
        initial={view.order}
        catalog={catalog}
        shops={shops}
        onCatalogChange={setCatalog}
        onShopsChange={setShops}
        onUpdated={(next) =>
          setOrders((prev) => prev.map((item) => (item.id === next.id ? next : item)))
        }
        onBack={() => {
          setView({ kind: "list" });
          void refreshAll();
        }}
      />
    );
  }

  const startNew = async () => {
    setBusyId("new");
    setError("");
    try {
      const res = await fetch("/adco/api/purchase/orders", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create order");
      setOrders((prev) => [data.order, ...prev]);
      setView({ kind: "edit", order: data.order });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create order");
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = async (o: PurchaseOrderRecord) => {
    if (!confirm(`Delete ${o.number} (${o.title || "Kitchen Order"})?`)) return;
    setBusyId(o.id);
    setError("");
    try {
      const res = await fetch(`/adco/api/purchase/orders/${encodeURIComponent(o.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not delete order");
      setOrders((prev) => prev.filter((item) => item.id !== o.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete order");
    } finally {
      setBusyId("");
    }
  };

  const handleDownloadPdf = async (o: PurchaseOrderRecord) => {
    if (o.items.length === 0) {
      setError("Add at least 1 product to this order before making a PDF.");
      return;
    }
    setBusyId(`pdf:${o.id}`);
    setError("");
    try {
      const { downloadBlobFile, purchasePdfFilename, renderPurchaseOrderPdf } = await import(
        "./PurchaseOrderPDF"
      );
      const blob = await renderPurchaseOrderPdf({
        orderNumber: o.number,
        title: o.title,
        neededBy: o.neededBy,
        notes: o.notes,
        shopName: o.shopName,
        shopPhone: o.shopPhone,
        items: o.items.map((it) => ({ name: it.name, qty: it.qty })),
      });
      downloadBlobFile(blob, purchasePdfFilename(o.number, o.shopName));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate PDF");
    } finally {
      setBusyId("");
    }
  };

  const term = search.trim().toLowerCase();
  const filtered = orders.filter(
    (o) =>
      !term ||
      [o.number, o.title, o.shopName]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );

  return (
    <div className="min-h-screen bg-[#f8f3ea] text-[#26221c] font-inter">
      <header className="bg-[#14120f] py-3">
        <div className="max-w-275 mx-auto px-4 md:px-8 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link href="/adco" className="relative h-10 w-12 sm:h-12 sm:w-16 shrink-0" aria-label="Adco Home">
              <Image src="/images/adco-logo.png" alt="Adco Caterers" className="object-contain" fill />
            </Link>
            <Link
              href="/adco"
              className="min-h-10 inline-flex items-center px-2.5 sm:px-3 rounded-lg border border-[#a88a55]/60 text-xs sm:text-sm text-[#e0c48a] hover:bg-[#26221c] whitespace-nowrap shrink-0"
            >
              ← Home
            </Link>
          </div>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setView({ kind: "manage" })}
              className="min-h-10 sm:min-h-11 px-2.5 sm:px-3 rounded-lg border border-[#a88a55]/60 text-xs sm:text-sm text-[#e0c48a] hover:bg-[#26221c] whitespace-nowrap"
            >
              Items &amp; Shops
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-275 mx-auto px-4 md:px-8 py-6 md:py-10">
        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-[#a32a1c] bg-[#fbeae7] px-4 py-3 text-sm text-[#a32a1c]">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h1 className="text-3xl font-playfair text-[#5c4726]">Kitchen Purchase</h1>
          <button
            type="button"
            onClick={startNew}
            disabled={busyId === "new"}
            className="inline-flex items-center justify-center min-h-13 md:min-h-11 rounded-lg bg-[#6f5629] px-5 py-2 text-base font-medium text-white hover:bg-[#5c4726] transition-colors disabled:opacity-50"
          >
            {busyId === "new" ? "Creating…" : "+ New Order"}
          </button>
        </div>

        <input
          type="search"
          aria-label="Search orders"
          className="w-full min-h-12 rounded-lg bg-white border border-[#a08f70] px-3 py-2.5 text-base placeholder:text-[#7a7163] focus:outline-none focus:border-[#6f5629] focus:ring-2 focus:ring-[#a88a55]/40 mb-4"
          placeholder="Search by PO number, title, or shop name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#a08f70] px-6 py-12 text-center text-base text-[#5f574b]">
            {orders.length === 0
              ? 'No purchase orders yet. Tap "+ New Order" to start.'
              : "No orders match your search."}
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((o) => (
              <li
                key={o.id}
                className="rounded-lg border border-[#e4d9c3] bg-white p-4 sm:flex sm:items-center sm:justify-between sm:gap-4"
              >
                <button
                  type="button"
                  className="w-full sm:flex-1 text-left min-w-0"
                  onClick={() => setView({ kind: "edit", order: o })}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-playfair text-xl text-[#26221c]">
                      {o.shopName || o.title || "Kitchen Order"}
                    </span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        o.status === "sent"
                          ? "bg-[#e3f3e5] text-[#28532b]"
                          : "bg-[#f3e6c9] text-[#5c4726]"
                      }`}
                    >
                      {o.status === "sent" ? "Sent" : "Draft"}
                    </span>
                  </div>
                  <div className="text-sm text-[#5f574b] mt-1">
                    {[
                      o.number,
                      o.title && o.shopName ? o.title : "",
                      `${o.items.length} items`,
                      o.neededBy ? `Needed: ${formatDate(o.neededBy)}` : "",
                    ]
                      .filter(Boolean)
                      .join("  ·  ")}
                  </div>
                </button>
                <div className="mt-3 sm:mt-0 shrink-0 flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === `pdf:${o.id}` || o.items.length === 0}
                    onClick={() => handleDownloadPdf(o)}
                    className="min-h-10 rounded-lg border border-[#6f5629] px-4 py-1.5 text-sm font-medium text-[#5c4726] hover:bg-[#f3e6c9] disabled:opacity-50"
                  >
                    {busyId === `pdf:${o.id}` ? "Making PDF…" : "PDF"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === o.id}
                    onClick={() => handleDelete(o)}
                    className="min-h-10 rounded-lg border border-[#a32a1c] px-4 py-1.5 text-sm font-medium text-[#a32a1c] hover:bg-[#fbeae7] disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
