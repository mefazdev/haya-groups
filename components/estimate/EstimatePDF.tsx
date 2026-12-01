import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Estimate, Party, Section } from "@/lib/estimate/types";
import { amountInWords, costLabel, formatDate, formatINR, grandTotalOf, partyLabel } from "@/lib/estimate/utils";

// Noto includes the ₹ glyph, which the built-in PDF fonts lack; Manjari covers Malayalam + Latin.
export function registerFonts(origin: string) {
  Font.register({
    family: "Sans",
    fonts: [
      { src: `${origin}/fonts/NotoSans-Regular.ttf` },
      { src: `${origin}/fonts/NotoSans-Bold.ttf`, fontWeight: "bold" },
    ],
  });
  Font.register({
    family: "Serif",
    fonts: [
      { src: `${origin}/fonts/NotoSerif-Regular.ttf` },
      { src: `${origin}/fonts/NotoSerif-Bold.ttf`, fontWeight: "bold" },
    ],
  });
  Font.register({
    family: "Malayalam",
    fonts: [
      { src: `${origin}/fonts/Manjari-Regular.ttf` },
      { src: `${origin}/fonts/Manjari-Bold.ttf`, fontWeight: "bold" },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
}

const ml = (text?: string) =>
  text && /[\u0D00-\u0D7F]/.test(text) ? { fontFamily: "Malayalam" as const } : {};

type Palette = Record<"ACCENT" | "DEEP" | "INK" | "MUTED" | "PAGE" | "COVER" | "COVER_TEXT" | "COVER_MUTED" | "BAND" | "LINE" | "TABLE_HEAD", string>;

const PALETTE: Palette = {
  ACCENT: "#a88a55",
  DEEP: "#5c4726",
  INK: "#26221c",
  MUTED: "#6f675b",
  PAGE: "#f8f3ea",
  COVER: "#14120f",
  COVER_TEXT: "#f8f3ea",
  COVER_MUTED: "#cbbf9f",
  BAND: "#14120f",
  LINE: "#d9ccb4",
  TABLE_HEAD: "#efe5d3",
};

const makeStyles = ({ ACCENT, DEEP, INK, MUTED, PAGE, COVER, COVER_TEXT, COVER_MUTED, BAND, LINE, TABLE_HEAD }: Palette) => StyleSheet.create({
  page: { backgroundColor: PAGE, fontFamily: "Sans", fontSize: 17, color: INK, paddingTop: 44, paddingBottom: 62, paddingHorizontal: 36 },
  frame: { position: "absolute", top: 14, left: 14, right: 14, bottom: 40, borderWidth: 0.8, borderColor: ACCENT, borderRadius: 22 },
  footer: { position: "absolute", left: 24, right: 24, bottom: 16, flexDirection: "row", justifyContent: "space-between", fontSize: 12, color: MUTED },

  cover: { backgroundColor: COVER, color: COVER_TEXT, fontFamily: "Sans", padding: 0 },
  coverFrame: { position: "absolute", top: 28, left: 28, right: 28, bottom: 28, borderWidth: 0.8, borderColor: ACCENT, borderRadius: 26 },
  coverBody: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 48 },
  coverLogo: { width: 210, height: 160, objectFit: "contain", marginBottom: 28 },
  coverName: { fontFamily: "Serif", fontSize: 50, color: ACCENT, textAlign: "center" },
  coverTagline: { fontSize: 18, letterSpacing: 4, textTransform: "uppercase", color: COVER_MUTED, marginTop: 8 },
  coverRule: { width: 60, height: 1, backgroundColor: ACCENT, marginVertical: 30 },
  coverDoc: { fontSize: 17, letterSpacing: 3, textTransform: "uppercase", color: COVER_MUTED },
  coverClient: { fontFamily: "Serif", fontSize: 34, marginTop: 6, textAlign: "center" },
  coverEvent: { fontSize: 17, color: COVER_MUTED, marginTop: 10, textAlign: "center" },
  coverContact: { position: "absolute", left: 44, right: 44, bottom: 52, textAlign: "center", fontSize: 15, color: COVER_MUTED, lineHeight: 1.6 },

  menuTitle: { fontFamily: "Serif", fontWeight: "bold", fontSize: 37, color: DEEP, textAlign: "center", marginBottom: 10 },
  partyName: { fontFamily: "Serif", fontWeight: "bold", fontSize: 25, color: ACCENT, textAlign: "center" },
  partyMeta: { fontSize: 15, color: MUTED, textAlign: "center", marginTop: 3, marginBottom: 8 },
  sectionTitle: { fontFamily: "Serif", fontWeight: "bold", fontSize: 21, color: DEEP, marginTop: 14, marginBottom: 6, paddingBottom: 3, borderBottomWidth: 0.6, borderBottomColor: LINE },
  items: { flexDirection: "row", flexWrap: "wrap" },
  item: { flexDirection: "row", paddingVertical: 3, paddingLeft: 4 },
  bullet: { width: 15, color: ACCENT },
  itemName: { flex: 1 },
  itemQty: { marginLeft: 8, color: DEEP, fontWeight: "bold" },

  band: { backgroundColor: BAND, marginHorizontal: -36, marginTop: -44, paddingHorizontal: 36, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  bandTitle: { color: ACCENT, fontSize: 30, letterSpacing: 5, textTransform: "uppercase" },
  bandLogo: { width: 84, height: 64, objectFit: "contain" },
  row: { flexDirection: "row" },
  companyName: { fontFamily: "Serif", fontWeight: "bold", fontSize: 22, color: DEEP, marginBottom: 3 },
  small: { fontSize: 15, color: MUTED, lineHeight: 1.45 },
  metaLabel: { fontSize: 15, color: MUTED, textTransform: "uppercase", letterSpacing: 1 },
  metaValue: { fontSize: 17, fontWeight: "bold", color: DEEP, marginBottom: 6 },
  blockTitle: { fontSize: 15, fontWeight: "bold", textTransform: "uppercase", letterSpacing: 1, color: DEEP, paddingBottom: 4, marginBottom: 6, borderBottomWidth: 0.8, borderBottomColor: ACCENT },
  detailRow: { flexDirection: "row", paddingVertical: 2, borderBottomWidth: 0.4, borderBottomColor: LINE },
  detailLabel: { width: 76, color: MUTED, fontSize: 15 },
  detailValue: { flex: 1, fontSize: 16 },

  table: { marginTop: 16, borderWidth: 0.8, borderColor: ACCENT },
  th: { flexDirection: "row", backgroundColor: TABLE_HEAD, borderBottomWidth: 0.8, borderBottomColor: ACCENT },
  tr: { flexDirection: "row", borderBottomWidth: 0.4, borderBottomColor: LINE },
  cellDesc: { flex: 3, padding: 7, fontWeight: "bold" },
  cellAmt: { width: 150, padding: 7, textAlign: "right", borderLeftWidth: 0.4, borderLeftColor: LINE },
  thText: { fontSize: 15, textTransform: "uppercase", letterSpacing: 1, color: DEEP, fontWeight: "bold" },

  totals: { marginTop: 10 },
  grand: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, paddingTop: 6, borderTopWidth: 0.8, borderTopColor: ACCENT },
  grandText: { fontSize: 22, fontWeight: "bold", color: DEEP },
  words: { textAlign: "right", fontWeight: "bold", color: DEEP, fontSize: 17, marginTop: 8 },

  notesTitle: { fontSize: 15, fontWeight: "bold", color: DEEP, marginTop: 16, marginBottom: 4 },
  sign: { marginTop: 18, paddingTop: 12, borderTopWidth: 0.6, borderTopColor: LINE },
});

const s = makeStyles(PALETTE);

const MAX_UNBROKEN_ROWS = 18;

const chunk = <T,>(arr: T[], size: number) =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, (i + 1) * size));

const clean = (sections: Section[]) =>
  sections
    .map((sec) => ({ ...sec, items: sec.items.filter((i) => i.name.trim()) }))
    .filter((sec) => sec.items.length > 0);

const Footer = ({ q }: { q: Estimate }) => (
  <View style={s.footer} fixed>
    <Text>{[q.company.name, q.company.phone, q.company.website].filter(Boolean).join("  ·  ")}</Text>
    <Text render={({ pageNumber, totalPages }) => `${q.number}  ·  Page ${pageNumber} of ${totalPages}`} />
  </View>
);

// The party name is printed beside this, so a time or nature matching it would read twice.
const partySummary = ({ name, event: { date, time, venue, pax, nature } }: Party) => {
  const differsFromName = (value: string) => value.trim().toLowerCase() !== name.trim().toLowerCase();
  return [date && formatDate(date), differsFromName(time) && time, venue, pax && `${pax} Pax`, differsFromName(nature) && nature]
    .filter(Boolean)
    .join("  ·  ");
};

export function EstimateDocument({ q, logoSrc }: { q: Estimate; logoSrc: string }) {
  const hasManyParties = q.parties.length > 1;
  const { event } = q.parties[0];
  const total = grandTotalOf(q);
  const eventLine = hasManyParties
    ? ""
    : [event.nature, event.date && formatDate(event.date), event.venue].filter(Boolean).join("  ·  ");
  const eventDetails: [string, string][] = hasManyParties
    ? q.parties.map((p, i) => [partyLabel(p, i), partySummary(p)])
    : [
        ["Date", formatDate(event.date)],
        ["Venue", event.venue],
        ["No. Pax", event.pax],
        ["Time", event.time],
        ["Nature", event.nature],
      ];

  return (
    <Document title={`${q.documentTitle} ${q.number} - ${q.client.name}`} author={q.company.name}>
      {q.showCover && (
        <Page size="A4" style={s.cover}>
          <View style={s.coverFrame} fixed />
          <View style={s.coverBody}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={logoSrc} style={s.coverLogo} />
            {/* <Text style={s.coverName}>{q.company.name}</Text> */}
            {q.company.tagline ? <Text style={s.coverTagline}>{q.company.tagline}</Text> : null}
            <View style={s.coverRule} />
            <Text style={[s.coverDoc, ml(q.documentTitle)]}>{q.documentTitle} prepared for</Text>
            <Text style={[s.coverClient, ml(q.client.name)]}>{q.client.name || "—"}</Text>
            {eventLine ? <Text style={[s.coverEvent, ml(eventLine)]}>{eventLine}</Text> : null}
          </View>
          <Text style={s.coverContact}>
            {q.company.address}
            {"\n"}
            {[q.company.phone, q.company.email, q.company.website].filter(Boolean).join("   |   ")}
          </Text>
        </Page>
      )}

      {q.parties.map((party, partyIndex) => {
        const sections = clean(party.sections);
        const summary = partySummary(party);
        if (sections.length === 0) return null;
        return (
        <Page key={party.id} size="A4" style={s.page}>
          <View style={s.frame} fixed />
          {q.menuTitle ? <Text style={[s.menuTitle, ml(q.menuTitle)]}>{q.menuTitle}</Text> : null}
          {hasManyParties ? <Text style={[s.partyName, ml(partyLabel(party, partyIndex))]}>{partyLabel(party, partyIndex)}</Text> : null}
          {hasManyParties && summary ? <Text style={[s.partyMeta, ml(summary)]}>{summary}</Text> : null}
          {sections.map((sec) => {
            const rows = chunk(sec.items, sec.columns);
            const renderRow = (row: typeof sec.items, key: number) => (
              <View key={key} style={s.items} wrap={false}>
                {row.map((it) => (
                  <View key={it.id} style={[s.item, { width: sec.columns === 2 ? "50%" : "100%" }]}>
                    <Text style={s.bullet}>•</Text>
                    <Text style={[s.itemName, ml(it.name)]}>{it.name}</Text>
                    {it.qty ? <Text style={[s.itemQty, ml(it.qty)]}>{it.qty}</Text> : null}
                  </View>
                ))}
              </View>
            );
            return (
              // Keep a category on one page unless it is too long to fit.
              <View key={sec.id} wrap={rows.length > MAX_UNBROKEN_ROWS}>
                {/* Heading travels with its first row so it is never orphaned at a page end. */}
                <View wrap={false}>
                  <Text style={[s.sectionTitle, ml(sec.title)]}>{sec.title}</Text>
                  {renderRow(rows[0], 0)}
                </View>
                {rows.slice(1).map((row, i) => renderRow(row, i + 1))}
              </View>
            );
          })}
          <Footer q={q} />
        </Page>
        );
      })}

      <Page size="A4" style={s.page}>
        <View style={s.band}>
          <Text style={[s.bandTitle, ml(q.documentTitle)]}>{q.documentTitle}</Text>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoSrc} style={s.bandLogo} />
        </View>

        <View style={[s.row, { justifyContent: "space-between" }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={s.companyName}>{q.company.name}</Text>
            <Text style={s.small}>{q.company.address}</Text>
            <Text style={s.small}>{[q.company.phone, q.company.website].filter(Boolean).join(" | ")}</Text>
            <Text style={s.small}>{q.company.email}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.metaLabel}>Date</Text>
            <Text style={s.metaValue}>{formatDate(q.date)}</Text>
            <Text style={s.metaLabel}>{q.documentTitle} No.</Text>
            <Text style={s.metaValue}>{q.number}</Text>
          </View>
        </View>

        <View style={[s.row, { marginTop: 20 }]}>
          <View style={{ flex: 1, marginRight: 16 }}>
            <Text style={s.blockTitle}>Bill To</Text>
            <Text style={[{ fontWeight: "bold", fontSize: 18 }, ml(q.client.name)]}>{q.client.name}</Text>
            {q.client.phone ? <Text style={s.small}>{q.client.phone}</Text> : null}
            {q.client.address ? <Text style={[s.small, ml(q.client.address)]}>{q.client.address}</Text> : null}
          </View>
          <View style={{ flex: 1.2 }}>
            <Text style={s.blockTitle}>Event Details</Text>
            {eventDetails
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <View key={label} style={s.detailRow}>
                  <Text style={[s.detailLabel, ml(label)]}>{label}</Text>
                  <Text style={[s.detailValue, ml(value)]}>{value}</Text>
                </View>
              ))}
          </View>
        </View>

        <View style={s.table}>
          <View style={s.th}>
            <Text style={[s.cellDesc, s.thText]}>Description</Text>
            <Text style={[s.cellAmt, s.thText]}>Total (₹)</Text>
          </View>
          {q.costs.map((c, i) => {
            const label = costLabel(q, c);
            return (
            <View key={c.id} style={[s.tr, i === q.costs.length - 1 ? { borderBottomWidth: 0 } : {}]} wrap={false}>
              <Text style={[s.cellDesc, ml(label)]}>{label}</Text>
              <Text style={s.cellAmt}>{formatINR(Number(c.amount) || 0)}</Text>
            </View>
            );
          })}
        </View>

        <View style={s.totals} wrap={false}>
          <View style={s.grand}>
            <Text style={s.grandText}>{q.documentTitle} Total</Text>
            <Text style={s.grandText}>₹ {formatINR(total)}</Text>
          </View>
        </View>
        <Text style={s.words}>{amountInWords(total)}</Text>

        {q.quantityNote ? <Text style={[s.small, { marginTop: 14 }, ml(q.quantityNote)]}>** {q.quantityNote} **</Text> : null}
        <Footer q={q} />
      </Page>

      <Page size="A4" style={s.page}>
        {q.paymentTerms ? <Text style={s.notesTitle}>Payment Terms</Text> : null}
        {q.paymentTerms ? <Text style={[s.small, ml(q.paymentTerms)]}>{q.paymentTerms}</Text> : null}
        {q.terms ? <Text style={s.notesTitle}>Terms & Conditions</Text> : null}
        {q.terms ? <Text style={[s.small, ml(q.terms)]}>{q.terms}</Text> : null}
        {q.wasteTerms ? <Text style={s.notesTitle}>Waste Management</Text> : null}
        {q.wasteTerms ? <Text style={[s.small, ml(q.wasteTerms)]}>{q.wasteTerms}</Text> : null}
        <View style={s.sign} wrap={false}>
          <Text>For {q.company.name},</Text>
          <View style={{ height: 30 }} />
          {q.signatory.name ? <Text style={{ fontWeight: "bold" }}>{q.signatory.name}</Text> : null}
          {q.signatory.title ? <Text style={s.small}>{q.signatory.title}</Text> : null}
          {q.signatory.contact ? <Text style={s.small}>{q.signatory.contact}</Text> : null}
        </View>
        <Footer q={q} />
      </Page>
    </Document>
  );
}

// Loaded on demand from the editor so react-pdf never touches the server bundle.
export async function renderEstimatePdf(q: Estimate): Promise<Blob> {
  const { pdf } = await import("@react-pdf/renderer");
  const origin = window.location.origin;
  registerFonts(origin);
  return pdf(<EstimateDocument q={q} logoSrc={`${origin}/images/adco-logo.png`} />).toBlob();
}

// A4 at 2.5x is about 1490 x 2105 px: sharp on phones and still quick to share.
const IMAGE_SCALE = 2.5;

// One PNG per page, so images always match the PDF layout and pagination.
export async function renderEstimateImages(q: Estimate, pdfBlob?: Blob): Promise<Blob[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();

  const data = await (pdfBlob ?? (await renderEstimatePdf(q))).arrayBuffer();
  const task = pdfjs.getDocument({ data });
  try {
    const doc = await task.promise;
    const images: Blob[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: IMAGE_SCALE });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport }).promise;
      page.cleanup();
      images.push(
        await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode page image"))), "image/png"),
        ),
      );
    }
    return images;
  } finally {
    await task.destroy();
  }
}
