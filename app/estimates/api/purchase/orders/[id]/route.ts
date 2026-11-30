import { NextResponse } from "next/server";
import { jsonError, requireEstimateAuth } from "@/lib/estimate/apiAuth";
import {
  deletePurchaseOrder,
  getPurchaseOrderById,
  savePurchaseOrder,
} from "@/lib/purchase/repo";
import type { PurchaseOrderStatus } from "@/lib/purchase/types";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const order = await getPurchaseOrderById(id);
    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ order });
  } catch (err) {
    return jsonError(err, 500);
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = (await req.json()) as {
      title?: string;
      neededBy?: string;
      notes?: string;
      shopId?: string | null;
      status?: PurchaseOrderStatus;
      items?: { id?: string; name: string; qty: string }[];
    };
    const order = await savePurchaseOrder({
      id,
      title: body.title ?? "",
      neededBy: body.neededBy ?? "",
      notes: body.notes ?? "",
      shopId: body.shopId ?? null,
      status: body.status,
      items: Array.isArray(body.items) ? body.items : [],
    });
    return NextResponse.json({ order });
  } catch (err) {
    return jsonError(err, 400);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    await deletePurchaseOrder(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err, 500);
  }
}
