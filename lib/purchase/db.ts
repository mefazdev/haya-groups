import type { Client, InStatement } from "@libsql/client";
import { getDb } from "@/lib/estimate/db";
import { buildDefaultPurchaseCatalog } from "./catalogSeed";

let purchaseSchemaReady: Promise<void> | null = null;

/** Ensures purchase tables exist and seeds default Malayalam kitchen catalog once. */
export async function ensurePurchaseDb(): Promise<Client> {
  const db = getDb();
  if (!purchaseSchemaReady) {
    purchaseSchemaReady = (async () => {
      await db.execute("PRAGMA foreign_keys = ON");
      await db.batch(
        [
          `CREATE TABLE IF NOT EXISTS purchase_categories (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 0
          )`,
          `CREATE TABLE IF NOT EXISTS purchase_catalog_items (
            id TEXT PRIMARY KEY,
            category_id TEXT NOT NULL REFERENCES purchase_categories(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 0
          )`,
          `CREATE INDEX IF NOT EXISTS idx_purchase_catalog_cat ON purchase_catalog_items(category_id, sort_order)`,
          `CREATE TABLE IF NOT EXISTS purchase_shops (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT NOT NULL DEFAULT '',
            created_at INTEGER NOT NULL
          )`,
          `CREATE TABLE IF NOT EXISTS purchase_counters (
            kind TEXT NOT NULL,
            year INTEGER NOT NULL,
            last_value INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (kind, year)
          )`,
          `CREATE TABLE IF NOT EXISTS purchase_orders (
            id TEXT PRIMARY KEY,
            number TEXT NOT NULL,
            title TEXT NOT NULL DEFAULT '',
            needed_by TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            shop_id TEXT,
            shop_name TEXT NOT NULL DEFAULT '',
            shop_phone TEXT NOT NULL DEFAULT '',
            token TEXT NOT NULL UNIQUE,
            status TEXT NOT NULL DEFAULT 'draft',
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
          )`,
          `CREATE INDEX IF NOT EXISTS idx_purchase_orders_updated ON purchase_orders(updated_at DESC)`,
          `CREATE TABLE IF NOT EXISTS purchase_order_items (
            id TEXT PRIMARY KEY,
            order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            qty TEXT NOT NULL DEFAULT '',
            sort_order INTEGER NOT NULL DEFAULT 0
          )`,
          `CREATE INDEX IF NOT EXISTS idx_purchase_order_items_order ON purchase_order_items(order_id, sort_order)`,
        ],
        "write",
      );

      const countRes = await db.execute("SELECT COUNT(*) AS count FROM purchase_categories");
      if (Number(countRes.rows[0]?.count ?? 0) === 0) {
        const seed = buildDefaultPurchaseCatalog();
        const stmts: InStatement[] = [];
        for (const cat of seed) {
          stmts.push({
            sql: "INSERT OR IGNORE INTO purchase_categories (id, title, sort_order) VALUES (?, ?, ?)",
            args: [cat.id, cat.title, cat.sortOrder],
          });
          for (const item of cat.items) {
            stmts.push({
              sql: "INSERT OR IGNORE INTO purchase_catalog_items (id, category_id, name, sort_order) VALUES (?, ?, ?, ?)",
              args: [item.id, item.categoryId, item.name, item.sortOrder],
            });
          }
        }
        if (stmts.length > 0) await db.batch(stmts, "write");
      }
    })().catch((err) => {
      purchaseSchemaReady = null;
      throw err;
    });
  }
  await purchaseSchemaReady;
  return db;
}
