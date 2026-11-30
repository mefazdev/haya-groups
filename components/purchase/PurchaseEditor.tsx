"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { formatDate, uid } from "@/lib/estimate/utils";
import type {
  PurchaseCategoryRecord,
  PurchaseOrderRecord,
  PurchaseOrderStatus,
  PurchaseShopRecord,
} from "@/lib/purchase/types";

interface Props {
  initial: PurchaseOrderRecord;
  catalog: PurchaseCategoryRecord[];
  shops: PurchaseShopRecord[];
  onCatalogChange: (next: PurchaseCategoryRecord[]) => void;
  onShopsChange: (next: PurchaseShopRecord[]) => void;
  onUpdated: (next: PurchaseOrderRecord) => void;
  onBack: () => void;
}

const inputCls =
  "w-full min-h-11 rounded-lg bg-white border border-[#a08f70] px-3 py-2 text-base text-[#26221c] placeholder:text-[#7a7163] focus:outline-none focus:border-[#6f5629] focus:ring-2 focus:ring-[#a88a55]/40";
const btnCls =
  "inline-flex items-center justify-center min-h-11 rounded-lg border border-[#6f5629] bg-white px-4 py-2 text-sm font-medium text-[#5c4726] hover:bg-[#f3e6c9] transition-colors disabled:opacity-50";

function normalizeWaDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export default function PurchaseEditor({
  initial,
  catalog,
  shops,
  onCatalogChange,
  onShopsChange,
  onUpdated,
  onBack,
}: Props) {
  const [order, setOrder] = useState<PurchaseOrderRecord>(initial);
  const [title, setTitle] = useState(initial.title);
  const [neededBy, setNeededBy] = useState(initial.neededBy);
  const [notes, setNotes] = useState(initial.notes);
  const [shopId, setShopId] = useState<string>(initial.shopId ?? "");
  const [items, setItems] = useState<{ id: string; name: string; qty: string }[]>(
    initial.items.map((it) => ({ id: it.id, name: it.name, qty: it.qty })),
  );

  const [search, setSearch] = useState("");
  const [activeCatId, setActiveCatId] = useState<string>("all");
  const [productView, setProductView] = useState<"all" | "selected">("all");
  const [showDetails, setShowDetails] = useState(Boolean(initial.notes));
  const [customItem, setCustomItem] = useState("");
  const [saveCustomToMaster, setSaveCustomToMaster] = useState(true);

  const [showAddShop, setShowAddShop] = useState(shops.length === 0);
  const [newShopName, setNewShopName] = useState("");
  const [newShopPhone, setNewShopPhone] = useState("");

  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [preparedPdf, setPreparedPdf] = useState<{ key: string; blob: Blob } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    const touch = window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    const fileShare = !!navigator.canShare?.({
      files: [new File(["x"], "order.pdf", { type: "application/pdf" })],
    });
    setCanShareFiles(touch && fileShare);
  }, []);

  const selectedByName = useMemo(() => {
    const map = new Map<string, { id: string; name: string; qty: string }>();
    for (const it of items) map.set(it.name.trim().toLowerCase(), it);
    return map;
  }, [items]);

  const selectedNames = useMemo(() => new Set(selectedByName.keys()), [selectedByName]);

  const setCatalogItemQty = (name: string, qty: string) => {
    const key = name.trim().toLowerCase();
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.name.trim().toLowerCase() === key);
      if (idx >= 0) {
        return prev.map((it, i) => (i === idx ? { ...it, qty } : it));
      }
      return [...prev, { id: `poi_${uid()}`, name: name.trim(), qty }];
    });
  };

  const selectedShop = useMemo(
    () => shops.find((s) => s.id === shopId) ?? null,
    [shops, shopId],
  );

  const pdfPayload = useMemo(
    () => ({
      orderNumber: order.number,
      title: title.trim() || "Kitchen Order",
      neededBy,
      notes,
      shopName: selectedShop?.name ?? order.shopName,
      shopPhone: selectedShop?.phone ?? order.shopPhone,
      items: items
        .map((it) => ({ name: it.name.trim(), qty: it.qty.trim() }))
        .filter((it) => it.name.length > 0),
    }),
    [order.number, order.shopName, order.shopPhone, title, neededBy, notes, selectedShop, items],
  );

  const pdfPayloadKey = useMemo(() => JSON.stringify(pdfPayload), [pdfPayload]);

  useEffect(() => {
    if (pdfPayload.items.length === 0) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { renderPurchaseOrderPdf } = await import("./PurchaseOrderPDF");
        const blob = await renderPurchaseOrderPdf(pdfPayload);
        if (!cancelled) setPreparedPdf({ key: pdfPayloadKey, blob });
      } catch {
        // Handled on explicit click if generation fails.
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pdfPayload, pdfPayloadKey]);

  const persistOrder = async (nextStatus?: PurchaseOrderStatus): Promise<PurchaseOrderRecord | null> => {
    setBusy(true);
    setError("");
    setSavedNotice("");
    try {
      const res = await fetch(`/adco/api/purchase/orders/${encodeURIComponent(order.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          neededBy,
          notes,
          shopId: shopId || null,
          status: nextStatus,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save order");
      const saved: PurchaseOrderRecord = data.order;
      setOrder(saved);
      onUpdated(saved);
      setItems(saved.items.map((it) => ({ id: it.id, name: it.name, qty: it.qty })));
      setSavedNotice("Saved");
      return saved;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save order");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const toggleCatalogItem = (name: string) => {
    const key = name.trim().toLowerCase();
    if (selectedNames.has(key)) {
      setItems((prev) => prev.filter((it) => it.name.trim().toLowerCase() !== key));
    } else {
      setItems((prev) => [...prev, { id: `poi_${uid()}`, name: name.trim(), qty: "" }]);
    }
  };

  const addCustomItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customItem.trim();
    if (!clean) return;
    if (!selectedNames.has(clean.toLowerCase())) {
      setItems((prev) => [...prev, { id: `poi_${uid()}`, name: clean, qty: "" }]);
    }
    if (saveCustomToMaster && catalog[0]) {
      const targetCatId = activeCatId !== "all" ? activeCatId : catalog[0].id;
      try {
        const res = await fetch("/adco/api/purchase/catalog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ categoryId: targetCatId, name: clean }),
        });
        if (res.ok) {
          const data = await res.json();
          const added = data.item;
          onCatalogChange(
            catalog.map((cat) =>
              cat.id === added.categoryId && !cat.items.some((i) => i.id === added.id)
                ? { ...cat, items: [...cat.items, added] }
                : cat,
            ),
          );
        }
      } catch {
        // Non-blocking: item is already added to this order.
      }
    }
    setCustomItem("");
  };

  const quickAddShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShopName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/adco/api/purchase/shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newShopName.trim(), phone: newShopPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add shop");
      const created: PurchaseShopRecord = data.shop;
      onShopsChange([...shops, created].sort((a, b) => a.name.localeCompare(b.name)));
      setShopId(created.id);
      setNewShopName("");
      setNewShopPhone("");
      setShowAddShop(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add shop");
    } finally {
      setBusy(false);
    }
  };

  const sendOnWhatsApp = async () => {
    if (items.length === 0) {
      setError("Select at least 1 product before sending.");
      return;
    }
    if (!shopId) {
      setError("Please select a shop before sending.");
      return;
    }

    const saved = await persistOrder("sent");
    if (!saved) return;

    const origin = window.location.origin;
    const orderLink = `${origin}/adco/purchase/order/${saved.token}`;
    const itemLines = saved.items.map((it, idx) => {
      const qtyPart = it.qty ? ` — ${it.qty}` : "";
      return `${idx + 1}. ${it.name}${qtyPart}`;
    });

    const lines = [
      `*ADCO CATERERS - PURCHASE ORDER (${saved.number})*`,
      saved.shopName ? `To: ${saved.shopName}` : "",
      saved.neededBy ? `Needed By: ${formatDate(saved.neededBy)}` : "",
      saved.notes ? `Note: ${saved.notes}` : "",
      ``,
      ...itemLines,
      ``,
      `Order Link: ${orderLink}`,
    ].filter((line, idx, arr) => line !== "" || (arr[idx - 1] !== "" && idx !== arr.length - 1));

    const digits = normalizeWaDigits(saved.shopPhone || selectedShop?.phone || "");
    const waUrl = digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`
      : `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const copyOrderLink = async () => {
    const saved = await persistOrder();
    if (!saved) return;
    const url = `${window.location.origin}/adco/purchase/order/${saved.token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy order link:", url);
    }
  };

  const makePdf = async (share: boolean) => {
    if (pdfPayload.items.length === 0) {
      setError("Select at least 1 product before making a PDF.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setPdfBusy(true);
    setError("");
    try {
      const { downloadBlobFile, purchasePdfFilename, renderPurchaseOrderPdf } = await import(
        "./PurchaseOrderPDF"
      );
      const blob =
        preparedPdf?.key === pdfPayloadKey
          ? preparedPdf.blob
          : await renderPurchaseOrderPdf(pdfPayload);
      const filename = purchasePdfFilename(pdfPayload.orderNumber, pdfPayload.shopName);
      if (share && navigator.share) {
        try {
          await navigator.share({
            files: [new File([blob], filename, { type: "application/pdf" })],
            title: `Purchase Order ${pdfPayload.orderNumber}`,
          });
          return;
        } catch (err) {
          if ((err as Error).name === "AbortError") return;
        }
      }
      downloadBlobFile(blob, filename);
      setSavedNotice("PDF downloaded");
      // Save latest changes silently in the background without blocking or flashing the Save button.
      void fetch(`/adco/api/purchase/orders/${encodeURIComponent(order.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          neededBy,
          notes,
          shopId: shopId || null,
          items,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.order) {
            setOrder(data.order);
            onUpdated(data.order);
          }
        })
        .catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate PDF");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setPdfBusy(false);
    }
  };

  const filteredCatalog = useMemo(() => {
    const term = search.trim().toLowerCase();
    return catalog
      .filter((c) => activeCatId === "all" || c.id === activeCatId)
      .map((c) => ({
        ...c,
        items: c.items.filter((it) => !term || it.name.toLowerCase().includes(term)),
      }))
      .filter((c) => c.items.length > 0);
  }, [catalog, activeCatId, search]);

  return (
    <div className="min-h-screen bg-[#f8f3ea] text-[#26221c] font-inter pb-28">
      <header className="bg-[#14120f] py-3 sticky top-0 z-20">
        <div className="max-w-275 mx-auto px-4 md:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="relative h-9 w-11 sm:h-11 sm:w-14 shrink-0">
              <Image src="/images/adco-logo.png" alt="Adco Caterers" className="object-contain" fill />
            </div>
            <button
              type="button"
              onClick={onBack}
              className="min-h-10 sm:min-h-11 px-2.5 sm:px-3 rounded-lg border border-[#a88a55]/60 text-xs sm:text-base text-[#e0c48a] hover:bg-[#26221c] whitespace-nowrap"
            >
              ← Back
            </button>
          </div>
          <div className="text-center min-w-0">
            <div className="text-sm font-semibold text-[#e0c48a] truncate">{order.number}</div>
            <div className="text-xs text-[#cbbda4] truncate">{title || "Kitchen Order"}</div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => persistOrder()}
            className="min-h-10 sm:min-h-11 px-3 sm:px-4 rounded-lg bg-[#e0c48a] text-xs sm:text-sm font-semibold text-[#14120f] hover:bg-[#d1b16f] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </header>

      <main className="max-w-275 mx-auto px-4 md:px-8 py-5 space-y-5">
        {error && (
          <div role="alert" className="rounded-lg border border-[#a32a1c] bg-[#fbeae7] px-4 py-3 text-sm text-[#a32a1c]">
            {error}
          </div>
        )}
        {savedNotice && (
          <div className="rounded-lg border border-[#5e8f61] bg-[#eef7ef] px-4 py-2 text-sm text-[#28532b]">
            {savedNotice}
          </div>
        )}

        {/* Shop & Order Details */}
        <section className="rounded-lg border border-[#e4d9c3] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-playfair text-xl text-[#5c4726]">Shop &amp; Details</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="text-sm text-[#5f574b] underline underline-offset-4"
              >
                {showDetails ? "Hide date & note" : "Date & note"}
              </button>
              <button
                type="button"
                onClick={() => setShowAddShop((v) => !v)}
                className="text-sm font-medium text-[#6f5629] underline underline-offset-4"
              >
                {showAddShop ? "Cancel shop" : "+ New shop"}
              </button>
            </div>
          </div>

          <select
            aria-label="Send order to shop"
            className={inputCls}
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
          >
            <option value="">-- Select a shop --</option>
            {shops.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}{s.phone ? ` (${s.phone})` : ""}
              </option>
            ))}
          </select>

          {showAddShop && (
            <form onSubmit={quickAddShop} className="rounded-lg border border-[#e4d9c3] bg-[#fcf9f3] p-3 space-y-2">
              <div className="text-xs font-semibold text-[#5c4726]">New Shop</div>
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  className={inputCls}
                  placeholder="Shop name"
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  required
                />
                <input
                  className={inputCls}
                  placeholder="WhatsApp number"
                  inputMode="tel"
                  value={newShopPhone}
                  onChange={(e) => setNewShopPhone(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={busy || !newShopName.trim()}
                className="min-h-10 rounded-lg bg-[#6f5629] px-4 text-sm font-medium text-white hover:bg-[#5c4726]"
              >
                Save Shop
              </button>
            </form>
          )}

          {showDetails && (
            <div className="space-y-3 pt-1 border-t border-[#e4d9c3]">
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-sm font-medium text-[#3d362c] mb-1">Order Title</span>
                  <input
                    className={inputCls}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Kitchen Order"
                  />
                </label>
                <label className="block">
                  <span className="block text-sm font-medium text-[#3d362c] mb-1">Needed By Date</span>
                  <input
                    type="date"
                    className={inputCls}
                    value={neededBy}
                    onChange={(e) => setNeededBy(e.target.value)}
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-sm font-medium text-[#3d362c] mb-1">Delivery Note (optional)</span>
                <input
                  className={inputCls}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Deliver before 8 AM at kitchen"
                />
              </label>
            </div>
          )}
        </section>

        {/* Unified Products & Inline Quantity Picker */}
        <section className="rounded-lg border border-[#e4d9c3] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-playfair text-xl text-[#5c4726]">Products</h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setProductView("all")}
                className={`min-h-9 px-3 rounded-lg text-sm font-medium transition-colors ${
                  productView === "all"
                    ? "bg-[#6f5629] text-white"
                    : "bg-[#f8f3ea] text-[#5c4726] border border-[#e4d9c3]"
                }`}
              >
                All Items
              </button>
              <button
                type="button"
                onClick={() => setProductView("selected")}
                className={`min-h-9 px-3 rounded-lg text-sm font-medium transition-colors ${
                  productView === "selected"
                    ? "bg-[#6f5629] text-white"
                    : "bg-[#f8f3ea] text-[#5c4726] border border-[#e4d9c3]"
                }`}
              >
                Selected ({items.length})
              </button>
            </div>
          </div>

          {productView === "selected" ? (
            items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#a08f70] p-6 text-center text-sm text-[#5f574b]">
                No products selected yet. Switch to <strong>All Items</strong> and type a quantity or tap an item.
              </div>
            ) : (
              <ul className="space-y-2">
                {items.map((it, idx) => (
                  <li
                    key={it.id}
                    className="flex items-center gap-2 rounded-lg border border-[#6f5629]/40 bg-[#fcf9f3] px-3 py-2"
                  >
                    <span className="text-xs text-[#7a7163] w-5 shrink-0">{idx + 1}.</span>
                    <span className="flex-1 font-medium text-base min-w-0 truncate">{it.name}</span>
                    <input
                      className="w-28 sm:w-36 min-h-10 rounded-md bg-white border border-[#a08f70] px-2.5 py-1 text-base sm:text-sm text-[#26221c] placeholder:text-[#7a7163] focus:outline-none focus:border-[#6f5629]"
                      placeholder="Qty (e.g. 10 kg)"
                      value={it.qty}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row) => (row.id === it.id ? { ...row, qty: e.target.value } : row)),
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((row) => row.id !== it.id))}
                      aria-label={`Remove ${it.name}`}
                      className="min-h-10 px-2 text-[#a32a1c] hover:bg-[#fbeae7] rounded"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <>
              <p className="text-xs text-[#5f574b]">
                Type a quantity directly to select an item, or tap the item name.
              </p>

              <input
                type="search"
                className={inputCls}
                placeholder="Search product (e.g. ഉള്ളി, തക്കാളി, Oil)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveCatId("all")}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                    activeCatId === "all"
                      ? "bg-[#6f5629] text-white"
                      : "bg-[#f8f3ea] text-[#5c4726] border border-[#e4d9c3]"
                  }`}
                >
                  All
                </button>
                {catalog.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCatId(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                      activeCatId === cat.id
                        ? "bg-[#6f5629] text-white"
                        : "bg-[#f8f3ea] text-[#5c4726] border border-[#e4d9c3]"
                    }`}
                  >
                    {cat.title.split("(")[0].trim()}
                  </button>
                ))}
              </div>

              <form onSubmit={addCustomItem} className="space-y-1.5 pt-1">
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    placeholder="Add product not in list..."
                    value={customItem}
                    onChange={(e) => setCustomItem(e.target.value)}
                  />
                  <button type="submit" className={`${btnCls} shrink-0`}>
                    + Add
                  </button>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#5f574b]">
                  <input
                    type="checkbox"
                    checked={saveCustomToMaster}
                    onChange={(e) => setSaveCustomToMaster(e.target.checked)}
                  />
                  Also save to master list for future use
                </label>
              </form>

              <div className="space-y-4">
                {filteredCatalog.map((cat) => (
                  <div key={cat.id} className="space-y-2">
                    <h3 className="text-sm font-semibold text-[#5c4726] border-b border-[#e4d9c3] pb-1">
                      {cat.title}
                    </h3>
                    <ul className="space-y-1.5">
                      {cat.items.map((it) => {
                        const selected = selectedByName.get(it.name.trim().toLowerCase());
                        const picked = Boolean(selected);
                        return (
                          <li
                            key={it.id}
                            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                              picked
                                ? "border-[#6f5629] bg-[#f3e6c9]/65"
                                : "border-[#e4d9c3] bg-[#fcf9f3]"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleCatalogItem(it.name)}
                              className="flex-1 min-w-0 min-h-10 flex items-center gap-2.5 text-left"
                            >
                              <span
                                className={`h-6 w-6 shrink-0 rounded-md border flex items-center justify-center text-xs font-bold ${
                                  picked
                                    ? "border-[#6f5629] bg-[#6f5629] text-white"
                                    : "border-[#a08f70] bg-white text-transparent"
                                }`}
                              >
                                ✓
                              </span>
                              <span className={`text-base truncate ${picked ? "font-semibold text-[#26221c]" : "text-[#26221c]"}`}>
                                {it.name}
                              </span>
                            </button>
                            <input
                              aria-label={`Quantity for ${it.name}`}
                              className={`w-28 sm:w-36 min-h-10 rounded-md border px-2.5 py-1 text-base sm:text-sm text-[#26221c] placeholder:text-[#7a7163] focus:outline-none focus:border-[#6f5629] ${
                                picked
                                  ? "border-[#6f5629] bg-white"
                                  : "border-[#d7ccb6] bg-white/80"
                              }`}
                              placeholder="Qty"
                              value={selected?.qty ?? ""}
                              onChange={(e) => setCatalogItemQty(it.name, e.target.value)}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Bottom Sticky Bar */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-[#e4d9c3] px-4 py-3 shadow-lg z-20">
        <div className="max-w-275 mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm text-[#5f574b]">
            <strong className="text-[#26221c]">{items.length}</strong> items
            {selectedShop ? ` · ${selectedShop.name}` : ""}
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={busy || pdfBusy}
              onClick={() => makePdf(false)}
              className={btnCls}
            >
              {pdfBusy ? "Making PDF…" : "Download PDF"}
            </button>
            {canShareFiles && (
              <button
                type="button"
                disabled={busy || pdfBusy}
                onClick={() => makePdf(true)}
                className={btnCls}
              >
                Share PDF
              </button>
            )}
            <button
              type="button"
              disabled={busy || pdfBusy}
              onClick={copyOrderLink}
              className={btnCls}
            >
              {copied ? "Copied!" : "Copy Link"}
            </button>
            <button
              type="button"
              disabled={busy || pdfBusy}
              onClick={sendOnWhatsApp}
              className="min-h-11 rounded-lg bg-[#25D366] px-5 py-2 text-sm sm:text-base font-semibold text-white hover:bg-[#20bd5a] transition-colors disabled:opacity-50"
            >
              {busy ? "Sending…" : "Send on WhatsApp"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
