"use client";

import Image from "next/image";
import { useState } from "react";
import { formatDate } from "@/lib/estimate/utils";
import type { PublicOrderPayload } from "@/lib/purchase/types";

export default function PublicOrderView({ order }: { order: PublicOrderPayload }) {
  const [pdfBusy, setPdfBusy] = useState(false);

  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const { downloadBlobFile, purchasePdfFilename, renderPurchaseOrderPdf } = await import(
        "./PurchaseOrderPDF"
      );
      const blob = await renderPurchaseOrderPdf({
        orderNumber: order.orderNumber,
        title: order.title,
        neededBy: order.neededBy,
        notes: order.notes,
        shopName: order.shopName,
        shopPhone: order.shopPhone,
        items: order.items,
      });
      downloadBlobFile(blob, purchasePdfFilename(order.orderNumber, order.shopName));
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f3ea] text-[#26221c] font-inter py-6 px-4">
      <div className="max-w-2xl mx-auto rounded-lg border border-[#e4d9c3] bg-white overflow-hidden">
        <div className="bg-[#14120f] p-4 flex items-center justify-between gap-3">
          <div className="relative h-12 w-16 shrink-0">
            <Image src="/images/adco-logo.png" alt="Adco Caterers" className="object-contain" fill />
          </div>
          <div className="text-right">
            <div className="text-sm font-semibold text-[#e0c48a]">PURCHASE ORDER</div>
            <div className="text-xs text-[#cbbda4]">{order.orderNumber}</div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e4d9c3] pb-4">
            <div>
              <div className="text-xs uppercase tracking-wide text-[#7a7163]">Order To</div>
              <h1 className="font-playfair text-2xl text-[#5c4726]">
                {order.shopName || "Supplier"}
              </h1>
              {order.shopPhone && <div className="text-sm text-[#5f574b]">{order.shopPhone}</div>}
            </div>
            <div className="text-sm text-right text-[#5f574b]">
              {order.title && <div className="font-medium text-[#26221c]">{order.title}</div>}
              {order.neededBy && <div>Needed By: {formatDate(order.neededBy)}</div>}
              <div>{order.items.length} items</div>
            </div>
          </div>

          {order.notes && (
            <div className="rounded bg-[#fcf9f3] border border-[#e4d9c3] p-3 text-sm">
              <strong>Delivery Note:</strong> {order.notes}
            </div>
          )}

          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e4d9c3] text-[#5c4726]">
                <th className="py-2 pr-2 w-10">#</th>
                <th className="py-2 pr-2">Item</th>
                <th className="py-2 text-right">Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4d9c3]">
              {order.items.map((it, idx) => (
                <tr key={`${it.name}-${idx}`}>
                  <td className="py-2.5 pr-2 text-[#7a7163]">{idx + 1}</td>
                  <td className="py-2.5 pr-2 font-medium text-base">{it.name}</td>
                  <td className="py-2.5 text-right font-semibold text-[#5c4726]">
                    {it.qty || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pt-2 print:hidden flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-11 rounded-lg border border-[#6f5629] px-5 text-sm font-medium text-[#5c4726] hover:bg-[#f3e6c9]"
            >
              Print
            </button>
            <button
              type="button"
              disabled={pdfBusy}
              onClick={downloadPdf}
              className="min-h-11 rounded-lg bg-[#6f5629] px-5 text-sm font-medium text-white hover:bg-[#5c4726] disabled:opacity-50"
            >
              {pdfBusy ? "Making PDF…" : "Download PDF"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
