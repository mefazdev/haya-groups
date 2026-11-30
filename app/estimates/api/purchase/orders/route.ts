import { NextResponse } from "next/server";
import { jsonError, requireEstimateAuth } from "@/lib/estimate/apiAuth";
import {
  createPurchaseOrder,
  getPurchaseCatalog,
  listPurchaseOrders,
  listPurchaseShops,
} from "@/lib/purchase/repo";

export async function GET() {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const [orders, shops, catalog] = await Promise.all([
      listPurchaseOrders(),
      listPurchaseShops(),
      getPurchaseCatalog(),
    ]);
    return NextResponse.json({ orders, shops, catalog });
  } catch (err) {
    return jsonError(err, 500);
  }
}

export async function POST() {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const order = await createPurchaseOrder();
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return jsonError(err, 500);
  }
}
