import path from "node:path";
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import React from "react";
import {
  buildDocument,
  coverInfo,
  documentTitle,
  splitParagraphs,
} from "./document";
import type { StoredPlan } from "./types";

/**
 * Shrift: Tinos (fonts/ papkasi, SIL OFL) — Times New Roman bilan o'lchamlari
 * bir xil va lotin, kirill, o'zbek apostroflarini to'liq qo'llaydi. PDF ichiga
 * joylanadi, shuning uchun hujjat har qanday kompyuterda bir xil ko'rinadi.
 */
const FONT = "Tinos";
const FONT_BOLD = "Tinos-Bold";
const BLACK = "#000000";
const FONT_DIR = path.join(process.cwd(), "fonts");

Font.register({ family: FONT, src: path.join(FONT_DIR, "Tinos-Regular.ttf") });
Font.register({ family: FONT_BOLD, src: path.join(FONT_DIR, "Tinos-Bold.ttf") });
// So'zlarni inglizcha qoidalar bo'yicha bo'g'inga bo'lmaslik (o'zbek/rus matni uchun).
Font.registerHyphenationCallback((word) => [word]);

function pdfText(text: string): string {
  return text.replace(/[  ]/g, " ");
}

// Sahifa chekkalari Word bilan bir xil: yuqori/past 2 sm, chap 3 sm, o'ng 1,5 sm.
const styles = StyleSheet.create({
  page: {
    paddingTop: 57,
    paddingBottom: 57,
    paddingLeft: 85,
    paddingRight: 42.5,
    fontFamily: FONT,
    fontSize: 14,
    lineHeight: 1.5,
    color: BLACK,
  },
  coverPage: {
    paddingTop: 57,
    paddingBottom: 57,
    paddingLeft: 85,
    paddingRight: 42.5,
    fontFamily: FONT,
    fontSize: 14,
    lineHeight: 1.4,
    color: BLACK,
    flexDirection: "column",
  },
  // Qo'shaloq ramka: tashqi qalin va ichki ingichka chiziq.
  frameOuter: { flexGrow: 1, borderWidth: 1.5, borderColor: BLACK, padding: 2.5 },
  frameInner: {
    flexGrow: 1,
    borderWidth: 0.5,
    borderColor: BLACK,
    paddingVertical: 24,
    paddingHorizontal: 22,
    flexDirection: "column",
  },
  approve: { marginLeft: "50%" },
  approveSpace: { marginTop: 10 },
  coverMiddle: { flexGrow: 1, justifyContent: "center", alignItems: "center" },
  coverTitle: { fontFamily: FONT_BOLD, fontSize: 20, textAlign: "center" },
  coverSubtitle: { textAlign: "center", marginBottom: 22 },
  coverProject: { fontFamily: FONT_BOLD, fontSize: 16, textAlign: "center" },
  coverDetails: { marginBottom: 36 },
  coverPlace: { textAlign: "center" },
  bold: { fontFamily: FONT_BOLD },
  heading: {
    fontFamily: FONT_BOLD,
    marginTop: 14,
    marginBottom: 6,
  },
  paragraph: { textAlign: "justify", textIndent: 35 },
  tocItem: { marginBottom: 3 },
  caption: { fontFamily: FONT_BOLD, marginTop: 8, marginBottom: 4 },
  table: { marginBottom: 10 },
  row: { flexDirection: "row" },
  cell: {
    borderWidth: 0.5,
    borderColor: BLACK,
    paddingVertical: 2,
    paddingHorizontal: 3,
    lineHeight: 1.25,
  },
  // Balandlik aniq berilmasa, react-pdf "fixed" matn balandligini har sahifada
  // ko'paytirib yuboradi va PDF yaratish xato bilan to'xtaydi.
  pageNumber: {
    position: "absolute",
    bottom: 22,
    height: 16,
    lineHeight: 1,
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 12,
  },
});

function DocTable({
  headers,
  rows,
  emphasizeLastRow,
}: {
  headers: string[];
  rows: string[][];
  emphasizeLastRow?: boolean;
}) {
  const firstColWidth = headers.length > 2 ? 24 : 48;
  const restWidth = (100 - firstColWidth) / Math.max(headers.length - 1, 1);
  const widthFor = (i: number) =>
    `${i === 0 ? firstColWidth : restWidth}%` as const;
  // Ko'p ustunli jadvallar sahifaga sig'ishi uchun kichikroq shrift.
  const fontSize = headers.length > 5 ? 9 : 11;
  const alignRight = headers.length > 2;

  return (
    <View style={styles.table}>
      <View style={styles.row} wrap={false}>
        {headers.map((h, i) => (
          <Text
            key={i}
            style={[
              styles.cell,
              styles.bold,
              { width: widthFor(i), fontSize },
              i > 0 && alignRight ? { textAlign: "right" } : {},
            ]}
          >
            {pdfText(h)}
          </Text>
        ))}
      </View>
      {rows.map((row, rIdx) => {
        const isLast = emphasizeLastRow && rIdx === rows.length - 1;
        return (
          <View key={rIdx} style={styles.row} wrap={false}>
            {row.map((value, i) => (
              <Text
                key={i}
                style={[
                  styles.cell,
                  { width: widthFor(i), fontSize },
                  i > 0 && alignRight ? { textAlign: "right" } : {},
                  isLast ? styles.bold : {},
                ]}
              >
                {pdfText(value)}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
}

function Cover({ plan }: { plan: StoredPlan }) {
  const c = coverInfo(plan);
  return (
    <Page size="A4" style={styles.coverPage}>
      <View style={styles.frameOuter}>
      <View style={styles.frameInner}>
      {c.approve ? (
      <View style={styles.approve}>
        <Text style={[styles.bold, { marginBottom: 4 }]}>{pdfText(c.approve)}</Text>
        {c.approverLines.map((line, i) => (
          <Text key={i}>{pdfText(line)}</Text>
        ))}
        <Text style={styles.approveSpace}>
          {pdfText(`______________ ${c.signName}`.trimEnd())}
        </Text>
        <Text style={styles.approveSpace}>{pdfText(c.dateLine)}</Text>
        {c.stamp ? <Text style={{ marginTop: 4 }}>{pdfText(c.stamp)}</Text> : null}
      </View>
      ) : null}

      <View style={styles.coverMiddle}>
        <Text style={styles.coverTitle}>{pdfText(c.title)}</Text>
        <Text style={styles.coverSubtitle}>{pdfText(c.subtitle)}</Text>
        <Text style={styles.coverProject}>{pdfText(c.project)}</Text>
      </View>

      <View style={styles.coverDetails}>
        {c.details.map(([label, value], i) => (
          <Text key={i}>
            <Text style={styles.bold}>{pdfText(`${label}: `)}</Text>
            {pdfText(value)}
          </Text>
        ))}
      </View>
      <Text style={styles.coverPlace}>{pdfText(c.place)}</Text>
      </View>
      </View>
    </Page>
  );
}

function PlanPdf({ plan }: { plan: StoredPlan }) {
  const blocks = buildDocument(plan);

  return (
    <Document
      title={`${documentTitle(plan)} — ${plan.input.projectName}`}
      author={plan.input.companyName}
    >
      <Cover plan={plan} />
      <Page size="A4" style={styles.page}>
        {blocks.map((block, idx) => {
          if (block.kind === "heading") {
            return (
              <Text
                key={idx}
                style={styles.heading}
                minPresenceAhead={60}
                // Mundarijadan keyingi birinchi bo'lim yangi sahifadan boshlanadi
                break={blocks[idx - 1]?.kind === "contents"}
              >
                {pdfText(block.text)}
              </Text>
            );
          }
          if (block.kind === "contents") {
            return (
              <View key={idx}>
                {block.items.map((item, i) => (
                  <Text key={i} style={styles.tocItem}>
                    {pdfText(item)}
                  </Text>
                ))}
              </View>
            );
          }
          if (block.kind === "paragraphs") {
            return (
              <View key={idx}>
                {splitParagraphs(block.text).map((p, i) => (
                  <Text key={i} style={styles.paragraph}>
                    {pdfText(p)}
                  </Text>
                ))}
              </View>
            );
          }
          return (
            <View key={idx}>
              {block.caption ? (
                <Text style={styles.caption} minPresenceAhead={40}>
                  {pdfText(block.caption)}
                </Text>
              ) : null}
              <DocTable
                headers={block.headers}
                rows={block.rows}
                emphasizeLastRow={block.emphasizeLastRow}
              />
            </View>
          );
        })}

        <Text
          style={styles.pageNumber}
          // Muqova 1-sahifa hisoblanadi, shuning uchun asosiy qism 2 dan boshlanadi.
          render={({ pageNumber }) => `${pageNumber}`}
          fixed
        />
      </Page>
    </Document>
  );
}

export async function buildPdfBuffer(plan: StoredPlan): Promise<Buffer> {
  return renderToBuffer(<PlanPdf plan={plan} />);
}
