import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDate } from "@/lib/estimate/utils";

export interface PurchasePdfInput {
  orderNumber: string;
  title: string;
  neededBy: string;
  notes: string;
  shopName: string;
  shopPhone: string;
  items: { name: string; qty: string }[];
}

let fontsRegisteredOrigin = "";

function registerPurchaseFonts(origin: string) {
  if (fontsRegisteredOrigin === origin) return;
  Font.register({
    family: "MalayalamSans",
    fonts: [
      { src: `${origin}/fonts/Manjari-Regular.ttf` },
      { src: `${origin}/fonts/Manjari-Bold.ttf`, fontWeight: "bold" },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegisteredOrigin = origin;
}

const PALETTE = {
  ACCENT: "#a88a55",
  DEEP: "#5c4726",
  INK: "#26221c",
  MUTED: "#6f675b",
  PAGE: "#f8f3ea",
  BAND: "#14120f",
  LINE: "#d9ccb4",
  TABLE_HEAD: "#efe5d3",
};

const s = StyleSheet.create({
  page: {
    backgroundColor: PALETTE.PAGE,
    fontFamily: "MalayalamSans",
    fontSize: 11,
    color: PALETTE.INK,
    paddingTop: 32,
    paddingBottom: 50,
    paddingHorizontal: 30,
  },
  band: {
    backgroundColor: PALETTE.BAND,
    marginHorizontal: -30,
    marginTop: -32,
    paddingHorizontal: 30,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  bandLogo: { width: 72, height: 52, objectFit: "contain" },
  bandRight: { alignItems: "flex-end" },
  bandTitle: {
    color: PALETTE.ACCENT,
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  bandNumber: { color: "#e8dcc6", fontSize: 11, marginTop: 2 },

  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
    paddingBottom: 12,
    borderBottomWidth: 0.8,
    borderBottomColor: PALETTE.ACCENT,
    marginBottom: 12,
  },
  metaBlock: { flex: 1 },
  metaLabel: {
    fontSize: 8.5,
    color: PALETTE.MUTED,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 2,
  },
  shopName: { fontSize: 15, fontWeight: "bold", color: PALETTE.DEEP },
  small: { fontSize: 10, color: PALETTE.MUTED, lineHeight: 1.4 },
  metaRight: { alignItems: "flex-end" },
  metaValue: { fontSize: 10.5, color: PALETTE.INK, fontWeight: "bold", marginBottom: 2 },

  noteBox: {
    backgroundColor: "#fffaf0",
    borderWidth: 0.6,
    borderColor: PALETTE.LINE,
    borderRadius: 4,
    padding: 8,
    marginBottom: 12,
    fontSize: 10,
  },

  table: {
    borderWidth: 0.8,
    borderColor: PALETTE.ACCENT,
    backgroundColor: "#ffffff",
  },
  th: {
    flexDirection: "row",
    backgroundColor: PALETTE.TABLE_HEAD,
    borderBottomWidth: 0.8,
    borderBottomColor: PALETTE.ACCENT,
  },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 0.4,
    borderBottomColor: PALETTE.LINE,
  },
  colNum: {
    width: 34,
    paddingVertical: 6,
    paddingHorizontal: 6,
    textAlign: "center",
    color: PALETTE.MUTED,
  },
  colItem: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderLeftWidth: 0.4,
    borderLeftColor: PALETTE.LINE,
  },
  colQty: {
    width: 120,
    paddingVertical: 6,
    paddingHorizontal: 8,
    textAlign: "right",
    borderLeftWidth: 0.4,
    borderLeftColor: PALETTE.LINE,
    fontWeight: "bold",
    color: PALETTE.DEEP,
  },
  thText: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: PALETTE.DEEP,
    textTransform: "uppercase",
  },

  footer: {
    position: "absolute",
    left: 30,
    right: 30,
    bottom: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 9,
    color: PALETTE.MUTED,
  },
});

export function PurchaseOrderDocument({
  order,
  logoSrc,
}: {
  order: PurchasePdfInput;
  logoSrc: string;
}) {
  return (
    <Document
      title={`Purchase Order ${order.orderNumber}${order.shopName ? ` - ${order.shopName}` : ""}`}
      author="Adco Caterers"
    >
      <Page size="A4" style={s.page}>
        <View style={s.band}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoSrc} style={s.bandLogo} />
          <View style={s.bandRight}>
            <Text style={s.bandTitle}>PURCHASE ORDER</Text>
            <Text style={s.bandNumber}>{order.orderNumber}</Text>
          </View>
        </View>

        <View style={s.metaRow}>
          <View style={s.metaBlock}>
            <Text style={s.metaLabel}>Order To</Text>
            <Text style={s.shopName}>{order.shopName || "Supplier"}</Text>
            {order.shopPhone ? <Text style={s.small}>Phone: {order.shopPhone}</Text> : null}
          </View>
          <View style={[s.metaBlock, s.metaRight]}>
            {order.title ? <Text style={s.metaValue}>{order.title}</Text> : null}
            {order.neededBy ? (
              <Text style={s.small}>Needed By: {formatDate(order.neededBy)}</Text>
            ) : null}
            <Text style={s.small}>Total Items: {order.items.length}</Text>
          </View>
        </View>

        {order.notes ? (
          <View style={s.noteBox}>
            <Text>
              <Text style={{ fontWeight: "bold", color: PALETTE.DEEP }}>Note: </Text>
              {order.notes}
            </Text>
          </View>
        ) : null}

        <View style={s.table}>
          <View style={s.th} fixed>
            <Text style={[s.colNum, s.thText]}>#</Text>
            <Text style={[s.colItem, s.thText]}>Product</Text>
            <Text style={[s.colQty, s.thText]}>Quantity</Text>
          </View>
          {order.items.map((it, idx) => (
            <View key={`${it.name}-${idx}`} style={s.tr} wrap={false}>
              <Text style={s.colNum}>{idx + 1}</Text>
              <Text style={s.colItem}>{it.name}</Text>
              <Text style={s.colQty}>{it.qty || "—"}</Text>
            </View>
          ))}
        </View>

        <View style={s.footer} fixed>
          <Text>Adco Caterers · Kitchen Purchase</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `${order.orderNumber} · Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function renderPurchaseOrderPdf(order: PurchasePdfInput): Promise<Blob> {
  const { pdf } = await import("@react-pdf/renderer");
  const origin = window.location.origin;
  registerPurchaseFonts(origin);
  return pdf(
    <PurchaseOrderDocument order={order} logoSrc={`${origin}/images/adco-logo.png`} />,
  ).toBlob();
}

export function downloadBlobFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function purchasePdfFilename(orderNumber: string, shopName: string) {
  const safeShop = shopName.trim().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
  return `${orderNumber || "Purchase-Order"}${safeShop ? `-${safeShop}` : ""}.pdf`;
}
