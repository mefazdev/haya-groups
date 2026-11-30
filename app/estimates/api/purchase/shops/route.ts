import { NextResponse } from "next/server";
import { jsonError, requireEstimateAuth } from "@/lib/estimate/apiAuth";
import { listPurchaseShops, upsertPurchaseShop } from "@/lib/purchase/repo";

export async function GET() {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const shops = await listPurchaseShops();
    return NextResponse.json({ shops });
  } catch (err) {
    return jsonError(err, 500);
  }
}

export async function POST(req: Request) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const body = (await req.json()) as { name?: string; phone?: string };
    const shop = await upsertPurchaseShop({ name: body.name ?? "", phone: body.phone ?? "" });
    return NextResponse.json({ shop }, { status: 201 });
  } catch (err) {
    return jsonError(err, 400);
  }
}
