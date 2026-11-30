import { NextResponse } from "next/server";
import { jsonError, requireEstimateAuth } from "@/lib/estimate/apiAuth";
import { deletePurchaseCatalogItem } from "@/lib/purchase/repo";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    await deletePurchaseCatalogItem(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err, 500);
  }
}
