import { NextResponse } from "next/server";
import { jsonError, requireEstimateAuth } from "@/lib/estimate/apiAuth";
import { deletePurchaseShop, upsertPurchaseShop } from "@/lib/purchase/repo";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = (await req.json()) as { name?: string; phone?: string };
    const shop = await upsertPurchaseShop({ id, name: body.name ?? "", phone: body.phone ?? "" });
    return NextResponse.json({ shop });
  } catch (err) {
    return jsonError(err, 400);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    await deletePurchaseShop(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err, 500);
  }
}
