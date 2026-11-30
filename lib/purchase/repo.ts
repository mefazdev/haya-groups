import { randomBytes } from "node:crypto";
import type { InStatement } from "@libsql/client";
import { uid } from "@/lib/estimate/utils";
import { ensurePurchaseDb } from "./db";
import type {
  PublicOrderPayload,
  PurchaseCatalogItemRecord,
  PurchaseCategoryRecord,
  PurchaseOrderItem,
  PurchaseOrderRecord,
  PurchaseOrderStatus,
  PurchaseShopRecord,
} from "./types";

const makeToken = () => randomBytes(16).toString("base64url");

async function nextOrderNumber(): Promise<string> {
  const db = await ensurePurchaseDb();
  const year = new Date().getFullYear();
  const res = await db.execute({
    sql: `INSERT INTO purchase_counters (kind, year, last_value) VALUES ('PO', ?, 1)
          ON CONFLICT(kind, year) DO UPDATE SET last_value = last_value + 1
          RETURNING last_value`,
    args: [year],
  });
  const n = Number(res.rows[0]?.last_value ?? 1);
  return `PO-${year}-${String(n).padStart(4, "0")}`;
}

export async function getPurchaseCatalog(): Promise<PurchaseCategoryRecord[]> {
  const db = await ensurePurchaseDb();
  const [catsRes, itemsRes] = await Promise.all([
    db.execute("SELECT id, title, sort_order FROM purchase_categories ORDER BY sort_order ASC, title ASC"),
    db.execute("SELECT id, category_id, name, sort_order FROM purchase_catalog_items ORDER BY sort_order ASC, name ASC"),
  ]);

  const byCat = new Map<string, PurchaseCatalogItemRecord[]>();
  for (const r of itemsRes.rows) {
    const catId = String(r.category_id);
    const list = byCat.get(catId) ?? [];
    list.push({
      id: String(r.id),
      categoryId: catId,
      name: String(r.name),
      sortOrder: Number(r.sort_order),
    });
    byCat.set(catId, list);
  }

  return catsRes.rows.map((r) => {
    const id = String(r.id);
    return {
      id,
      title: String(r.title),
      sortOrder: Number(r.sort_order),
      items: byCat.get(id) ?? [],
    };
  });
}

export async function addPurchaseCatalogItem(categoryId: string, name: string): Promise<PurchaseCatalogItemRecord> {
  const db = await ensurePurchaseDb();
  const cleanName = name.trim();
  if (!cleanName) throw new Error("Item name is required");

  const dup = await db.execute({
    sql: "SELECT id, category_id, name, sort_order FROM purchase_catalog_items WHERE LOWER(TRIM(name)) = LOWER(?) LIMIT 1",
    args: [cleanName],
  });
  if (dup.rows[0]) {
    const r = dup.rows[0];
    return {
      id: String(r.id),
      categoryId: String(r.category_id),
      name: String(r.name),
      sortOrder: Number(r.sort_order),
    };
  }

  const maxRes = await db.execute({
    sql: "SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM purchase_catalog_items WHERE category_id = ?",
    args: [categoryId],
  });
  const sortOrder = Number(maxRes.rows[0]?.next_order ?? 0);
  const id = `pitem_${uid()}`;
  await db.execute({
    sql: "INSERT INTO purchase_catalog_items (id, category_id, name, sort_order) VALUES (?, ?, ?, ?)",
    args: [id, categoryId, cleanName, sortOrder],
  });
  return { id, categoryId, name: cleanName, sortOrder };
}

export async function deletePurchaseCatalogItem(id: string): Promise<void> {
  const db = await ensurePurchaseDb();
  await db.execute({ sql: "DELETE FROM purchase_catalog_items WHERE id = ?", args: [id] });
}

export async function listPurchaseShops(): Promise<PurchaseShopRecord[]> {
  const db = await ensurePurchaseDb();
  const res = await db.execute("SELECT id, name, phone, created_at FROM purchase_shops ORDER BY name ASC");
  return res.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    phone: String(r.phone),
    createdAt: Number(r.created_at),
  }));
}

export async function upsertPurchaseShop(input: { id?: string; name: string; phone: string }): Promise<PurchaseShopRecord> {
  const db = await ensurePurchaseDb();
  const name = input.name.trim();
  const phone = input.phone.trim();
  if (!name) throw new Error("Shop name is required");

  const now = Date.now();
  if (input.id) {
    await db.execute({
      sql: "UPDATE purchase_shops SET name = ?, phone = ? WHERE id = ?",
      args: [name, phone, input.id],
    });
    return { id: input.id, name, phone, createdAt: now };
  }

  const id = `shop_${uid()}`;
  await db.execute({
    sql: "INSERT INTO purchase_shops (id, name, phone, created_at) VALUES (?, ?, ?, ?)",
    args: [id, name, phone, now],
  });
  return { id, name, phone, createdAt: now };
}

export async function deletePurchaseShop(id: string): Promise<void> {
  const db = await ensurePurchaseDb();
  await db.execute({ sql: "DELETE FROM purchase_shops WHERE id = ?", args: [id] });
}

const mapOrderRow = (
  r: Record<string, unknown>,
  items: PurchaseOrderItem[],
): PurchaseOrderRecord => ({
  id: String(r.id),
  number: String(r.number),
  title: String(r.title ?? ""),
  neededBy: String(r.needed_by ?? ""),
  notes: String(r.notes ?? ""),
  shopId: r.shop_id ? String(r.shop_id) : null,
  shopName: String(r.shop_name ?? ""),
  shopPhone: String(r.shop_phone ?? ""),
  token: String(r.token),
  status: String(r.status) as PurchaseOrderStatus,
  createdAt: Number(r.created_at),
  updatedAt: Number(r.updated_at),
  items,
});

export async function listPurchaseOrders(): Promise<PurchaseOrderRecord[]> {
  const db = await ensurePurchaseDb();
  const [ordRes, itemRes] = await Promise.all([
    db.execute("SELECT * FROM purchase_orders ORDER BY updated_at DESC"),
    db.execute("SELECT * FROM purchase_order_items ORDER BY sort_order ASC"),
  ]);

  const itemsByOrder = new Map<string, PurchaseOrderItem[]>();
  for (const r of itemRes.rows) {
    const orderId = String(r.order_id);
    const list = itemsByOrder.get(orderId) ?? [];
    list.push({
      id: String(r.id),
      orderId,
      name: String(r.name),
      qty: String(r.qty ?? ""),
      sortOrder: Number(r.sort_order),
    });
    itemsByOrder.set(orderId, list);
  }

  return ordRes.rows.map((r) => mapOrderRow(r, itemsByOrder.get(String(r.id)) ?? []));
}

export async function getPurchaseOrderById(id: string): Promise<PurchaseOrderRecord | null> {
  const db = await ensurePurchaseDb();
  const [ordRes, itemRes] = await Promise.all([
    db.execute({ sql: "SELECT * FROM purchase_orders WHERE id = ? LIMIT 1", args: [id] }),
    db.execute({ sql: "SELECT * FROM purchase_order_items WHERE order_id = ? ORDER BY sort_order ASC", args: [id] }),
  ]);
  const r = ordRes.rows[0];
  if (!r) return null;

  const items: PurchaseOrderItem[] = itemRes.rows.map((it) => ({
    id: String(it.id),
    orderId: id,
    name: String(it.name),
    qty: String(it.qty ?? ""),
    sortOrder: Number(it.sort_order),
  }));

  return mapOrderRow(r, items);
}

export async function createPurchaseOrder(): Promise<PurchaseOrderRecord> {
  const db = await ensurePurchaseDb();
  const number = await nextOrderNumber();
  const now = Date.now();
  const id = `po_${uid()}`;
  const today = new Date().toISOString().slice(0, 10);

  await db.execute({
    sql: `INSERT INTO purchase_orders (id, number, title, needed_by, notes, shop_id, shop_name, shop_phone, token, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, '', NULL, '', '', ?, 'draft', ?, ?)`,
    args: [id, number, "Kitchen Order", today, makeToken(), now, now],
  });

  const created = await getPurchaseOrderById(id);
  if (!created) throw new Error("Failed to create purchase order");
  return created;
}

export async function savePurchaseOrder(input: {
  id: string;
  title: string;
  neededBy: string;
  notes: string;
  shopId: string | null;
  status?: PurchaseOrderStatus;
  items: { id?: string; name: string; qty: string }[];
}): Promise<PurchaseOrderRecord> {
  const db = await ensurePurchaseDb();
  const existing = await getPurchaseOrderById(input.id);
  if (!existing) throw new Error("Purchase order not found");

  let shopId: string | null = null;
  let shopName = "";
  let shopPhone = "";
  if (input.shopId) {
    const shopRes = await db.execute({
      sql: "SELECT id, name, phone FROM purchase_shops WHERE id = ? LIMIT 1",
      args: [input.shopId],
    });
    const shopRow = shopRes.rows[0];
    if (shopRow) {
      shopId = String(shopRow.id);
      shopName = String(shopRow.name);
      shopPhone = String(shopRow.phone ?? "");
    }
  }

  const nextStatus: PurchaseOrderStatus =
    input.status === "sent" ? "sent" : existing.status === "sent" ? "sent" : "draft";

  const cleanItems = input.items
    .map((it) => ({ id: it.id || `poi_${uid()}`, name: it.name.trim(), qty: it.qty.trim() }))
    .filter((it) => it.name.length > 0);

  const now = Date.now();
  const stmts: InStatement[] = [
    {
      sql: `UPDATE purchase_orders
            SET title = ?, needed_by = ?, notes = ?, shop_id = ?, shop_name = ?, shop_phone = ?, status = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        input.title.trim() || "Kitchen Order",
        input.neededBy.trim(),
        input.notes.trim(),
        shopId,
        shopName,
        shopPhone,
        nextStatus,
        now,
        input.id,
      ],
    },
    { sql: "DELETE FROM purchase_order_items WHERE order_id = ?", args: [input.id] },
  ];

  cleanItems.forEach((it, idx) => {
    stmts.push({
      sql: "INSERT INTO purchase_order_items (id, order_id, name, qty, sort_order) VALUES (?, ?, ?, ?, ?)",
      args: [it.id, input.id, it.name, it.qty, idx],
    });
  });

  await db.batch(stmts, "write");
  const updated = await getPurchaseOrderById(input.id);
  if (!updated) throw new Error("Purchase order not found after save");
  return updated;
}

export async function deletePurchaseOrder(id: string): Promise<void> {
  const db = await ensurePurchaseDb();
  await db.execute({ sql: "DELETE FROM purchase_orders WHERE id = ?", args: [id] });
}

export async function getPublicOrderByToken(token: string): Promise<PublicOrderPayload | null> {
  const db = await ensurePurchaseDb();
  const ordRes = await db.execute({
    sql: "SELECT * FROM purchase_orders WHERE token = ? LIMIT 1",
    args: [token],
  });
  const r = ordRes.rows[0];
  if (!r) return null;

  const itemRes = await db.execute({
    sql: "SELECT name, qty FROM purchase_order_items WHERE order_id = ? ORDER BY sort_order ASC",
    args: [String(r.id)],
  });

  return {
    orderNumber: String(r.number),
    title: String(r.title ?? ""),
    neededBy: String(r.needed_by ?? ""),
    notes: String(r.notes ?? ""),
    shopName: String(r.shop_name ?? ""),
    shopPhone: String(r.shop_phone ?? ""),
    createdAt: Number(r.created_at),
    items: itemRes.rows.map((it) => ({
      name: String(it.name),
      qty: String(it.qty ?? ""),
    })),
  };
}
