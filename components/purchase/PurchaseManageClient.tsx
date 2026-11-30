"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PurchaseCategoryRecord, PurchaseShopRecord } from "@/lib/purchase/types";
import PurchaseManageView from "./PurchaseManageView";

export default function PurchaseManageClient({
  initialCatalog,
  initialShops,
}: {
  initialCatalog: PurchaseCategoryRecord[];
  initialShops: PurchaseShopRecord[];
}) {
  const router = useRouter();
  const [catalog, setCatalog] = useState(initialCatalog);
  const [shops, setShops] = useState(initialShops);

  return (
    <PurchaseManageView
      catalog={catalog}
      shops={shops}
      onCatalogChange={setCatalog}
      onShopsChange={setShops}
      onBack={() => router.push("/adco")}
      backLabel="← Home"
    />
  );
}
