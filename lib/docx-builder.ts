import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { buildDocument, documentTitle, splitParagraphs } from "./document";
import { t } from "./labels";
import type { StoredPlan } from "./types";

const BORDER = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const BORDERS = {
  top: BORDER,
  bottom: BORDER,
  left: BORDER,
  right: BORDER,
};

function cell(text: string, opts: { bold?: boolean; shaded?: boolean } = {}) {
  return new TableCell({
    borders: BORDERS,
    shading: opts.shaded ? { fill: "F2F2F2" } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
    children: [
      new Paragraph({
        children: [new TextRun({ text, bold: opts.bold, size: 20 })],
      }),
    ],
  });
}

export async function buildDocxBuffer(plan: StoredPlan): Promise<Buffer> {
  const blocks = buildDocument(plan);
  const L = t(plan.input.language);
  const children: (Paragraph | Table)[] = [];

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({ text: documentTitle(plan), bold: true, size: 32 }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({ text: plan.input.projectName, bold: true, size: 26 }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
      children: [
        new TextRun({ text: plan.input.companyName, size: 24 }),
        new TextRun({
          text: `\n${L.generatedOn}: ${new Date(
            plan.createdAt
          ).toLocaleDateString(plan.input.language === "ru" ? "ru-RU" : "uz-UZ")}`,
          size: 20,
          break: 1,
        }),
      ],
    })
  );

  for (const block of blocks) {
    if (block.kind === "heading") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 320, after: 140 },
          children: [new TextRun({ text: block.text, bold: true, size: 26 })],
        })
      );
      continue;
    }

    if (block.kind === "paragraphs") {
      for (const p of splitParagraphs(block.text)) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 140, line: 300 },
            children: [new TextRun({ text: p, size: 22 })],
          })
        );
      }
      continue;
    }

    if (block.caption) {
      children.push(
        new Paragraph({
          spacing: { before: 200, after: 100 },
          children: [new TextRun({ text: block.caption, bold: true, size: 22 })],
        })
      );
    }

    const rows = [
      new TableRow({
        tableHeader: true,
        children: block.headers.map((h) =>
          cell(h, { bold: true, shaded: true })
        ),
      }),
      ...block.rows.map((row, idx) => {
        const isLast =
          block.emphasizeLastRow === true && idx === block.rows.length - 1;
        return new TableRow({
          children: row.map((value) =>
            cell(value, { bold: isLast, shaded: isLast })
          ),
        });
      }),
    ];

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows,
      })
    );
    children.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
  }

  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: "Times New Roman", size: 22 } },
      },
    },
    sections: [
      {
        properties: {
          page: { margin: { top: 1134, bottom: 1134, left: 1701, right: 850 } },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
