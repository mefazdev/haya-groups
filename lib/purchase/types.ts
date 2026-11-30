export type PurchaseOrderStatus = "draft" | "sent";

export interface PurchaseCategoryRecord {
  id: string;
  title: string;
  sortOrder: number;
  items: PurchaseCatalogItemRecord[];
}

export interface PurchaseCatalogItemRecord {
  id: string;
  categoryId: string;
  name: string;
  sortOrder: number;
}

export interface PurchaseShopRecord {
  id: string;
  name: string;
  phone: string;
  createdAt: number;
}

export interface PurchaseOrderItem {
  id: string;
  orderId: string;
  name: string;
  qty: string;
  sortOrder: number;
}

export interface PurchaseOrderRecord {
  id: string;
  number: string;
  title: string;
  neededBy: string;
  notes: string;
  shopId: string | null;
  shopName: string;
  shopPhone: string;
  token: string;
  status: PurchaseOrderStatus;
  createdAt: number;
  updatedAt: number;
  items: PurchaseOrderItem[];
}

export interface PublicOrderPayload {
  orderNumber: string;
  title: string;
  neededBy: string;
  notes: string;
  shopName: string;
  shopPhone: string;
  createdAt: number;
  items: {
    name: string;
    qty: string;
  }[];
}
