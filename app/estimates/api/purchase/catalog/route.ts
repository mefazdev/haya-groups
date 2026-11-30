import { NextResponse } from "next/server";
import { jsonError, requireEstimateAuth } from "@/lib/estimate/apiAuth";
import { addPurchaseCatalogItem, getPurchaseCatalog } from "@/lib/purchase/repo";

export async function GET() {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const catalog = await getPurchaseCatalog();
    return NextResponse.json({ catalog });
  } catch (err) {
    return jsonError(err, 500);
  }
}

export async function POST(req: Request) {
  const authError = await requireEstimateAuth();
  if (authError) return authError;

  try {
    const body = (await req.json()) as { categoryId?: string; name?: string };
    if (!body.categoryId) return NextResponse.json({ error: "categoryId is required" }, { status: 400 });
    const item = await addPurchaseCatalogItem(body.categoryId, body.name ?? "");
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return jsonError(err, 400);
  }
}
