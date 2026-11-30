"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MenuCategoryRecord } from "@/lib/estimate/types";
import MenuManager from "./MenuManager";

export default function MenuManagerPageClient({
  initialCatalog,
}: {
  initialCatalog: MenuCategoryRecord[];
}) {
  const router = useRouter();
  const [catalog, setCatalog] = useState(initialCatalog);

  return (
    <MenuManager
      catalog={catalog}
      onChange={setCatalog}
      onBack={() => router.push("/adco")}
      backLabel="Home"
    />
  );
}
