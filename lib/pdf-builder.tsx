import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import React from "react";
import { buildDocument, documentTitle, splitParagraphs } from "./document";
import { t } from "./labels";
import type { StoredPlan } from "./types";

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 48,
    paddingHorizontal: 44,
    fontSize: 10,
    lineHeight: 1.5,
    color: "#111827",
  },
  coverTitle: {
    fontSize: 16,
    textAlign: "center",
    fontWeight: 700,
    marginBottom: 10,
  },
  coverProject: {
    fontSize: 13,
    textAlign: "center",
    fontWeight: 700,
    marginBottom: 6,
  },
  coverCompany: { fontSize: 11, textAlign: "center", marginBottom: 4 },
  coverDate: { fontSize: 9, textAlign: "center", color: "#6b7280" },
  heading: {
    fontSize: 12,
    fontWeight: 700,
    marginTop: 16,
    marginBottom: 7,
    color: "#0f172a",
  },
  paragraph: { marginBottom: 7, textAlign: "justify" },
  caption: { fontSize: 10, fontWeight: 700, marginTop: 8, marginBottom: 5 },
  table: {
    borderWidth: 0.5,
    borderColor: "#d1d5db",
    marginBottom: 10,
  },
  row: { flexDirection: "row" },
  headerRow: { backgroundColor: "#f3f4f6" },
  emphRow: { backgroundColor: "#f9fafb" },
  cell: {
    borderWidth: 0.5,
    borderColor: "#d1d5db",
    paddingVertical: 3,
    paddingHorizontal: 4,
    fontSize: 8.5,
  },
  pageNumber: {
    position: "absolute",
    bottom: 22,
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 8,
    color: "#9ca3af",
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

  return (
    <View style={styles.table}>
      <View style={[styles.row, styles.headerRow]} wrap={false}>
        {headers.map((h, i) => (
          <Text
            key={i}
            style={[
              styles.cell,
              { width: widthFor(i), fontWeight: 700 },
              i > 0 ? { textAlign: "right" } : {},
            ]}
          >
            {h}
          </Text>
        ))}
      </View>
      {rows.map((row, rIdx) => {
        const isLast = emphasizeLastRow && rIdx === rows.length - 1;
        return (
          <View
            key={rIdx}
            style={isLast ? [styles.row, styles.emphRow] : styles.row}
            wrap={false}
          >
            {row.map((value, i) => (
              <Text
                key={i}
                style={[
                  styles.cell,
                  { width: widthFor(i) },
                  i > 0 ? { textAlign: "right" } : {},
                  isLast ? { fontWeight: 700 } : {},
                ]}
              >
                {value}
              </Text>
            ))}
          </View>
        );
      })}
    </View>
  );
}

function PlanPdf({ plan }: { plan: StoredPlan }) {
  const blocks = buildDocument(plan);
  const L = t(plan.input.language);
  const locale = plan.input.language === "ru" ? "ru-RU" : "uz-UZ";

  return (
    <Document
      title={`${documentTitle(plan)} — ${plan.input.projectName}`}
      author={plan.input.companyName}
    >
      <Page size="A4" style={styles.page}>
        <View style={{ marginBottom: 24 }}>
          <Text style={styles.coverTitle}>{documentTitle(plan)}</Text>
          <Text style={styles.coverProject}>{plan.input.projectName}</Text>
          <Text style={styles.coverCompany}>{plan.input.companyName}</Text>
          <Text style={styles.coverDate}>
            {L.generatedOn}:{" "}
            {new Date(plan.createdAt).toLocaleDateString(locale)}
          </Text>
        </View>

        {blocks.map((block, idx) => {
          if (block.kind === "heading") {
            return (
              <Text key={idx} style={styles.heading}>
                {block.text}
              </Text>
            );
          }
          if (block.kind === "paragraphs") {
            return (
              <View key={idx}>
                {splitParagraphs(block.text).map((p, i) => (
                  <Text key={i} style={styles.paragraph}>
                    {p}
                  </Text>
                ))}
              </View>
            );
          }
          return (
            <View key={idx}>
              {block.caption ? (
                <Text style={styles.caption}>{block.caption}</Text>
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
          render={({ pageNumber, totalPages }) =>
            `${pageNumber} / ${totalPages}`
          }
          fixed
        />
      </Page>
    </Document>
  );
}

export async function buildPdfBuffer(plan: StoredPlan): Promise<Buffer> {
  return renderToBuffer(<PlanPdf plan={plan} />);
}
