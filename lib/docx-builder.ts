import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBorderDisplay,
  PageBorderOffsetFrom,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import {
  buildDocument,
  coverInfo,
  documentTitle,
  splitParagraphs,
} from "./document";
import { loadImages } from "./images";
import type { StoredPlan } from "./types";

/**
 * Rasmiy hujjat talablari: Times New Roman, asosiy matn 14 pt, faqat qora rang.
 * docx'da o'lcham yarim punktlarda: 28 = 14 pt.
 */
const FONT = "Times New Roman";
const BLACK = "000000";
const SIZE_TEXT = 28; // 14 pt
const SIZE_TABLE = 22; // 11 pt — keng raqamli jadvallar sahifaga sig'ishi uchun
const SIZE_COVER_TITLE = 40; // 20 pt
const SIZE_COVER_PROJECT = 32; // 16 pt
// Matn kengligi: 11906 − 1701 − 850 = 9355 twip; blok o'ng ~45% qismda.
const APPROVE_INDENT = 5100;
// Muqova ramkasi: qo'shaloq chiziq (o'lcham 1/8 pt, oraliq pt).
const FRAME = { style: BorderStyle.DOUBLE, size: 6, color: BLACK, space: 20 };

const BORDER = { style: BorderStyle.SINGLE, size: 4, color: BLACK };
const BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };

function run(text: string, opts: { bold?: boolean; size?: number } = {}) {
  return new TextRun({
    text,
    bold: opts.bold,
    size: opts.size ?? SIZE_TEXT,
    font: FONT,
    color: BLACK,
  });
}

function cell(text: string, opts: { bold?: boolean; right?: boolean } = {}) {
  return new TableCell({
    borders: BORDERS,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [
      new Paragraph({
        alignment: opts.right ? AlignmentType.RIGHT : AlignmentType.LEFT,
        children: [run(text, { bold: opts.bold, size: SIZE_TABLE })],
      }),
    ],
  });
}

function coverParagraphs(plan: StoredPlan): Paragraph[] {
  const c = coverInfo(plan);
  // "Tasdiqlayman" bloki: sahifaning o'ng yarmida, chapdan tekislangan ustun.
  const approve = (
    text: string,
    opts: { bold?: boolean; before?: number; after?: number } = {}
  ) =>
    new Paragraph({
      indent: { left: APPROVE_INDENT },
      spacing: { before: opts.before ?? 0, after: opts.after ?? 40 },
      children: [run(text, { bold: opts.bold })],
    });
  const center = (
    text: string,
    opts: { bold?: boolean; size?: number; before?: number; after?: number } = {}
  ) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: opts.before ?? 0, after: opts.after ?? 120 },
      children: [run(text, { bold: opts.bold, size: opts.size })],
    });

  // Jismoniy shaxsda "Tasdiqlayman" bloki yo'q; muhr o'rni faqat tashkilotda.
  const approveBlock: Paragraph[] = c.approve
    ? [
        approve(c.approve, { bold: true, after: 120 }),
        ...c.approverLines.map((line) => approve(line)),
        approve(`______________ ${c.signName}`.trimEnd(), { before: 200 }),
        approve(c.dateLine, { before: 120, after: c.stamp ? 40 : 0 }),
        ...(c.stamp ? [approve(c.stamp, { before: 80, after: 0 })] : []),
      ]
    : [];
  const out: Paragraph[] = [
    ...approveBlock,
    center(c.title, { bold: true, size: SIZE_COVER_TITLE, before: c.approve ? 2200 : 4200, after: 80 }),
    center(c.subtitle, { after: 480 }),
    center(c.project, { bold: true, size: SIZE_COVER_PROJECT, after: 1600 }),
  ];
  for (const [label, value] of c.details) {
    out.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [run(`${label}: `, { bold: true }), run(value)],
      })
    );
  }
  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 1400, after: 0 },
      children: [run(c.place), new PageBreak()],
    })
  );
  return out;
}

export async function buildDocxBuffer(
  plan: StoredPlan,
  approval?: { by: string; at: string }
): Promise<Buffer> {
  const blocks = buildDocument(plan, approval);
  const images = await loadImages(plan);
  const children: (Paragraph | Table)[] = coverParagraphs(plan);

  for (const block of blocks) {
    if (block.kind === "heading") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          keepNext: true,
          spacing: { before: 360, after: 160 },
          children: [run(block.text, { bold: true })],
        })
      );
      continue;
    }

    if (block.kind === "contents") {
      block.items.forEach((item, i) => {
        children.push(
          new Paragraph({
            spacing: { after: 60, line: 300 },
            children:
              i === block.items.length - 1
                ? [run(item), new PageBreak()]
                : [run(item)],
          })
        );
      });
      continue;
    }

    if (block.kind === "paragraphs") {
      for (const p of splitParagraphs(block.text)) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 709 }, // 1,25 sm xatboshi
            spacing: { after: 0, line: 360 }, // 1,5 interval
            children: [run(p)],
          })
        );
      }
      continue;
    }

    if (block.kind === "image") {
      const data = images.get(block.image.id);
      if (!data) continue;
      // Piksel (96 dpi): matn kengligi ~620, balandligi yarim sahifadan oshmaydi.
      const scale = Math.min(560 / block.image.width, 420 / block.image.height);
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 200, after: 60 },
          children: [
            new ImageRun({
              type: "jpg",
              data,
              transformation: {
                width: Math.round(block.image.width * scale),
                height: Math.round(block.image.height * scale),
              },
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [run(block.caption, { size: 24 })],
        })
      );
      continue;
    }

    if (block.caption) {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 200, after: 100 },
          children: [run(block.caption, { bold: true })],
        })
      );
    }

    const rows = [
      new TableRow({
        tableHeader: true,
        children: block.headers.map((h) => cell(h, { bold: true })),
      }),
      ...block.rows.map((row, idx) => {
        const isLast =
          block.emphasizeLastRow === true && idx === block.rows.length - 1;
        return new TableRow({
          cantSplit: true,
          children: row.map((value, i) =>
            cell(value, { bold: isLast, right: i > 0 && block.headers.length > 2 })
          ),
        });
      }),
    ];

    children.push(
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows })
    );
    children.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
  }

  const doc = new Document({
    title: documentTitle(plan),
    creator: plan.input.companyName,
    styles: {
      default: {
        document: { run: { font: FONT, size: SIZE_TEXT, color: BLACK } },
        heading1: {
          run: { font: FONT, size: SIZE_TEXT, bold: true, color: BLACK },
        },
      },
    },
    sections: [
      {
        properties: {
          titlePage: true, // muqovada sahifa raqami yo'q
          page: {
            margin: { top: 1134, bottom: 1134, left: 1701, right: 850 },
            // Ramka faqat muqovada.
            borders: {
              pageBorders: {
                display: PageBorderDisplay.FIRST_PAGE,
                offsetFrom: PageBorderOffsetFrom.TEXT,
              },
              pageBorderTop: FRAME,
              pageBorderBottom: FRAME,
              pageBorderLeft: FRAME,
              pageBorderRight: FRAME,
            },
          },
        },
        footers: {
          first: new Footer({ children: [] }),
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT,
                    size: 24,
                    color: BLACK,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
