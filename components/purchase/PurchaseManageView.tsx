"use client";

import Image from "next/image";
import { useState } from "react";
import type { PurchaseCategoryRecord, PurchaseShopRecord } from "@/lib/purchase/types";

interface Props {
  catalog: PurchaseCategoryRecord[];
  shops: PurchaseShopRecord[];
  onCatalogChange: (next: PurchaseCategoryRecord[]) => void;
  onShopsChange: (next: PurchaseShopRecord[]) => void;
  onBack: () => void;
  backLabel?: string;
}

const inputCls =
  "w-full min-h-11 rounded-lg bg-white border border-[#a08f70] px-3 py-2 text-base text-[#26221c] placeholder:text-[#7a7163] focus:outline-none focus:border-[#6f5629] focus:ring-2 focus:ring-[#a88a55]/40";
const btnCls =
  "inline-flex items-center justify-center min-h-11 rounded-lg border border-[#6f5629] bg-white px-4 py-2 text-sm font-medium text-[#5c4726] hover:bg-[#f3e6c9] transition-colors disabled:opacity-50";

export default function PurchaseManageView({
  catalog,
  shops,
  onCatalogChange,
  onShopsChange,
  onBack,
  backLabel = "← Back to Purchase",
}: Props) {
  const [tab, setTab] = useState<"shops" | "items">("shops");
  const [shopName, setShopName] = useState("");
  const [shopPhone, setShopPhone] = useState("");
  const [editingShopId, setEditingShopId] = useState<string | null>(null);
  const [editShopName, setEditShopName] = useState("");
  const [editShopPhone, setEditShopPhone] = useState("");

  const [selectedCatId, setSelectedCatId] = useState(catalog[0]?.id ?? "");
  const [newItemName, setNewItemName] = useState("");
  const [itemSearch, setItemSearch] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const addShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/adco/api/purchase/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: shopName.trim(), phone: shopPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add shop");
      onShopsChange([...shops, data.shop].sort((a, b) => a.name.localeCompare(b.name)));
      setShopName("");
      setShopPhone("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add shop");
    } finally {
      setBusy(false);
    }
  };

  const saveShopEdit = async (id: string) => {
    if (!editShopName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/adco/api/purchase/shops/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editShopName.trim(), phone: editShopPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update shop");
      onShopsChange(
        shops.map((s) => (s.id === id ? { ...s, name: editShopName.trim(), phone: editShopPhone.trim() } : s)),
      );
      setEditingShopId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update shop");
    } finally {
      setBusy(false);
    }
  };

  const removeShop = async (shop: PurchaseShopRecord) => {
    if (!confirm(`Delete shop "${shop.name}"?`)) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/adco/api/purchase/shops/${encodeURIComponent(shop.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not delete shop");
      onShopsChange(shops.filter((s) => s.id !== shop.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete shop");
    } finally {
      setBusy(false);
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !selectedCatId) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/adco/api/purchase/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: selectedCatId, name: newItemName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add item");
      const added = data.item;
      onCatalogChange(
        catalog.map((cat) => {
          if (cat.id !== added.categoryId) return cat;
          if (cat.items.some((i) => i.id === added.id)) return cat;
          return { ...cat, items: [...cat.items, added] };
        }),
      );
      setNewItemName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add item");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (catId: string, itemId: string, name: string) => {
    if (!confirm(`Remove "${name}" from master list?`)) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/adco/api/purchase/catalog/${encodeURIComponent(itemId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Could not delete item");
      onCatalogChange(
        catalog.map((cat) =>
          cat.id === catId ? { ...cat, items: cat.items.filter((i) => i.id !== itemId) } : cat,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete item");
    } finally {
      setBusy(false);
    }
  };

  const activeCategory = catalog.find((c) => c.id === selectedCatId) ?? catalog[0];
  const term = itemSearch.trim().toLowerCase();
  const visibleItems = (activeCategory?.items ?? []).filter(
    (it) => !term || it.name.toLowerCase().includes(term),
  );

  return (
    <div className="min-h-screen bg-[#f8f3ea] text-[#26221c] font-inter">
      <header className="bg-[#14120f] py-3">
        <div className="max-w-275 mx-auto px-4 md:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="relative h-10 w-12 sm:h-12 sm:w-16 shrink-0">
              <Image src="/images/adco-logo.png" alt="Adco Caterers" className="object-contain" fill />
            </div>
            <button
              type="button"
              onClick={onBack}
              className="min-h-10 sm:min-h-11 px-2.5 sm:px-3 rounded-lg border border-[#a88a55]/60 text-xs sm:text-base text-[#e0c48a] hover:bg-[#26221c] whitespace-nowrap"
            >
              {backLabel}
            </button>
          </div>
          <span className="font-playfair text-base sm:text-lg text-[#e0c48a] truncate">Items &amp; Shops</span>
        </div>
      </header>

      <main className="max-w-275 mx-auto px-4 md:px-8 py-6 space-y-5">
        {error && (
          <div role="alert" className="rounded-lg border border-[#a32a1c] bg-[#fbeae7] px-4 py-3 text-sm text-[#a32a1c]">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("shops")}
            className={`min-h-11 px-5 rounded-lg text-base font-medium transition-colors ${
              tab === "shops"
                ? "bg-[#6f5629] text-white"
                : "bg-white border border-[#e4d9c3] text-[#5c4726]"
            }`}
          >
            Shops ({shops.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("items")}
            className={`min-h-11 px-5 rounded-lg text-base font-medium transition-colors ${
              tab === "items"
                ? "bg-[#6f5629] text-white"
                : "bg-white border border-[#e4d9c3] text-[#5c4726]"
            }`}
          >
            Master Items ({catalog.reduce((sum, c) => sum + c.items.length, 0)})
          </button>
        </div>

        {tab === "shops" ? (
          <div className="space-y-4">
            <form onSubmit={addShop} className="rounded-lg border border-[#e4d9c3] bg-white p-4 space-y-3">
              <h2 className="font-playfair text-xl text-[#5c4726]">Add Shopkeeper</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  className={inputCls}
                  placeholder="Shop name (e.g. Bismi Vegetables)"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />
                <input
                  className={inputCls}
                  placeholder="WhatsApp number (e.g. 9847012345)"
                  inputMode="tel"
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="min-h-11 rounded-lg bg-[#6f5629] px-5 text-base font-medium text-white hover:bg-[#5c4726] disabled:opacity-50"
              >
                + Add Shop
              </button>
            </form>

            {shops.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#a08f70] p-8 text-center text-[#5f574b]">
                No shops saved yet. Add your regular suppliers above.
              </div>
            ) : (
              <ul className="space-y-2">
                {shops.map((shop) => (
                  <li key={shop.id} className="rounded-lg border border-[#e4d9c3] bg-white p-4">
                    {editingShopId === shop.id ? (
                      <div className="space-y-2">
                        <div className="grid sm:grid-cols-2 gap-2">
                          <input
                            className={inputCls}
                            value={editShopName}
                            onChange={(e) => setEditShopName(e.target.value)}
                          />
                          <input
                            className={inputCls}
                            value={editShopPhone}
                            onChange={(e) => setEditShopPhone(e.target.value)}
                            placeholder="WhatsApp number"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => saveShopEdit(shop.id)}
                            className="min-h-10 rounded-lg bg-[#6f5629] px-4 text-sm font-medium text-white"
                          >
                            Save
                          </button>
                          <button type="button" onClick={() => setEditingShopId(null)} className={btnCls}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-medium text-lg">{shop.name}</div>
                          <div className="text-sm text-[#5f574b]">
                            {shop.phone ? `WhatsApp: ${shop.phone}` : "No WhatsApp number"}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className={btnCls}
                            onClick={() => {
                              setEditingShopId(shop.id);
                              setEditShopName(shop.name);
                              setEditShopPhone(shop.phone);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className={`${btnCls} border-[#a32a1c]! text-[#a32a1c]! hover:bg-[#fbeae7]!`}
                            onClick={() => removeShop(shop)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {catalog.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`min-h-10 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    activeCategory?.id === cat.id
                      ? "bg-[#6f5629] text-white"
                      : "bg-white border border-[#e4d9c3] text-[#5c4726]"
                  }`}
                >
                  {cat.title} ({cat.items.length})
                </button>
              ))}
            </div>

            <form onSubmit={addItem} className="flex gap-2">
              <input
                className={inputCls}
                placeholder={`Add new item to ${activeCategory?.title.split("(")[0].trim() ?? "list"}`}
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
              />
              <button
                type="submit"
                disabled={busy || !newItemName.trim()}
                className="min-h-11 shrink-0 rounded-lg bg-[#6f5629] px-5 text-base font-medium text-white hover:bg-[#5c4726] disabled:opacity-50"
              >
                + Add
              </button>
            </form>

            <input
              type="search"
              className={inputCls}
              placeholder="Search items in this category..."
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
            />

            <ul className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
              {visibleItems.map((it) => (
                <li
                  key={it.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#e4d9c3] bg-white px-3 py-2"
                >
                  <span className="text-base truncate">{it.name}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removeItem(activeCategory.id, it.id, it.name)}
                    aria-label={`Remove ${it.name}`}
                    className="shrink-0 text-sm text-[#a32a1c] px-2 py-1 rounded hover:bg-[#fbeae7]"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
