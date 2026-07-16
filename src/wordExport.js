import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  Header,
  Footer,
  ShadingType,
  VerticalAlign,
  PageNumber,
  TabStopType,
} from "docx";
import { saveAs } from "file-saver";

const ORANGE = "CF731B";
const BLACK = "171513";
const GRAY = "666666";
const LIGHTGRAY = "F5F5F5";
const FONT = "Montserrat";

const fmtEUR = (n) =>
  new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(n) || 0
  ) + " €";

function noBorders() {
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  return { top: none, bottom: none, left: none, right: none };
}

function thinBottomBorder(color = "E0E0E0") {
  return {
    top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
    bottom: { style: BorderStyle.SINGLE, size: 4, color },
  };
}

function headerCell(text, widthDXA) {
  return new TableCell({
    width: { size: widthDXA, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, fill: BLACK, color: "auto" },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 100, bottom: 100, left: 120, right: 120 },
    borders: noBorders(),
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [
          new TextRun({ text, bold: true, color: "FFFFFF", font: FONT, size: 18 }),
        ],
      }),
    ],
  });
}

function dataCell(text, widthDXA, { bold = false, color = BLACK, align = AlignmentType.LEFT, fill = "FFFFFF" } = {}) {
  return new TableCell({
    width: { size: widthDXA, type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, fill, color: "auto" },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 90, bottom: 90, left: 120, right: 120 },
    borders: thinBottomBorder(),
    children: [
      new Paragraph({
        alignment: align,
        children: [new TextRun({ text, bold, color, font: FONT, size: 20 })],
      }),
    ],
  });
}

function sectionTitle(text) {
  return new Paragraph({
    spacing: { before: 320, after: 100 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: ORANGE, space: 4 },
    },
    children: [
      new TextRun({ text, bold: true, color: BLACK, font: FONT, size: 26 }),
    ],
  });
}

function noteParagraph(text) {
  return new Paragraph({
    spacing: { after: 60 },
    children: [new TextRun({ text: `* ${text}`, italics: true, color: GRAY, font: FONT, size: 16 })],
  });
}

export async function generarFormaPagoDocx({
  promocion,
  referencia,
  cliente,
  fechaTexto,
  ivaPct,
  numCuotas,
  resultado,
}) {
  const { desglose, cuotas, pctBucket1, pctBucket2, pctBucket3, reservaExcedeBucket } = resultado;

  const colConcepto = 3400;
  const colBase = 2200;
  const colIva = 2200;
  const colTotal = 2400;

  const desgloseRows = [];
  desgloseRows.push(
    new TableRow({
      children: [
        headerCell("CONCEPTO", colConcepto),
        headerCell("BASE (sin IVA)", colBase),
        headerCell("IVA", colIva),
        headerCell("TOTAL (con IVA)", colTotal),
      ],
    })
  );

  const addRow = (label, item, { bold = false, fill = "FFFFFF" } = {}) => {
    if (!item) return;
    desgloseRows.push(
      new TableRow({
        children: [
          dataCell(label, colConcepto, { bold, fill }),
          dataCell(fmtEUR(item.base), colBase, { bold, fill, align: AlignmentType.RIGHT }),
          dataCell(fmtEUR(item.iva), colIva, { bold, fill, align: AlignmentType.RIGHT }),
          dataCell(fmtEUR(item.total), colTotal, { bold, fill, align: AlignmentType.RIGHT, color: bold ? ORANGE : BLACK }),
        ],
      })
    );
  };

  addRow("Vivienda", desglose.vivienda, { fill: LIGHTGRAY });
  if (desglose.adicional) addRow("Garaje / Trastero", desglose.adicional);
  addRow("PRECIO TOTAL", desglose.total, { bold: true, fill: LIGHTGRAY });

  const pagoRows = [];
  pagoRows.push(
    new TableRow({
      children: [
        headerCell("FORMA DE PAGO", colConcepto),
        headerCell("BASE (sin IVA)", colBase),
        headerCell("IVA", colIva),
        headerCell("TOTAL (con IVA)", colTotal),
      ],
    })
  );
  const addPagoRow = (label, item, fill) => {
    if (!item) return;
    pagoRows.push(
      new TableRow({
        children: [
          dataCell(label, colConcepto, { fill }),
          dataCell(fmtEUR(item.base), colBase, { fill, align: AlignmentType.RIGHT }),
          dataCell(fmtEUR(item.iva), colIva, { fill, align: AlignmentType.RIGHT }),
          dataCell(fmtEUR(item.total), colTotal, { fill, align: AlignmentType.RIGHT }),
        ],
      })
    );
  };
  addPagoRow(`Reserva`, desglose.reserva, "FFFFFF");
  addPagoRow(`Contrato`, desglose.contrato, LIGHTGRAY);
  addPagoRow(`Aplazado (${numCuotas} cuota${numCuotas > 1 ? "s" : ""})`, desglose.aplazado, "FFFFFF");
  addPagoRow(`Escritura`, desglose.escritura, LIGHTGRAY);
  pagoRows.push(
    new TableRow({
      children: [
        dataCell("TOTAL", colConcepto, { bold: true, fill: "FFFFFF" }),
        dataCell(fmtEUR(desglose.total.base), colBase, { bold: true, align: AlignmentType.RIGHT }),
        dataCell(fmtEUR(desglose.total.iva), colIva, { bold: true, align: AlignmentType.RIGHT }),
        dataCell(fmtEUR(desglose.total.total), colTotal, { bold: true, align: AlignmentType.RIGHT, color: ORANGE }),
      ],
    })
  );

  const cuotaColNum = 1400;
  const cuotaColBase = 2900;
  const cuotaColIva = 2900;
  const cuotaColTotal = 3000;
  const cuotasRows = [];
  cuotasRows.push(
    new TableRow({
      children: [
        headerCell("Nº CUOTA", cuotaColNum),
        headerCell("BASE (sin IVA)", cuotaColBase),
        headerCell("IVA", cuotaColIva),
        headerCell("TOTAL (con IVA)", cuotaColTotal),
      ],
    })
  );
  cuotas.forEach((c, idx) => {
    const fill = idx % 2 === 0 ? "FFFFFF" : LIGHTGRAY;
    cuotasRows.push(
      new TableRow({
        children: [
          dataCell(`Cuota ${c.numero}`, cuotaColNum, { fill }),
          dataCell(fmtEUR(c.base), cuotaColBase, { fill, align: AlignmentType.RIGHT }),
          dataCell(fmtEUR(c.iva), cuotaColIva, { fill, align: AlignmentType.RIGHT }),
          dataCell(fmtEUR(c.total), cuotaColTotal, { fill, align: AlignmentType.RIGHT }),
        ],
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                spacing: { after: 60 },
                children: [
                  new TextRun({ text: "RK ", bold: true, color: BLACK, font: FONT, size: 26 }),
                  new TextRun({ text: "PALANCA FONTESTAD", bold: true, color: ORANGE, font: FONT, size: 26 }),
                ],
              }),
              new Paragraph({
                border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: ORANGE, space: 4 } },
                children: [new TextRun({ text: "", font: FONT })],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                border: { top: { style: BorderStyle.SINGLE, size: 6, color: ORANGE, space: 4 } },
                tabStops: [
                  { type: TabStopType.CENTER, position: 4535 },
                  { type: TabStopType.RIGHT, position: 9070 },
                ],
                children: [
                  new TextRun({ text: "RK Palanca Fontestad · by Realmark Inmobiliaria", color: "888888", font: FONT, size: 16 }),
                  new TextRun({ text: "\t" }),
                  new TextRun({ text: "L'Horta Nord · Valencia · Desde 1976", color: "888888", font: FONT, size: 16 }),
                  new TextRun({ text: "\t" }),
                  new TextRun({ text: "Pág. ", color: "888888", font: FONT, size: 16 }),
                  new TextRun({ children: [PageNumber.CURRENT], color: "888888", font: FONT, size: 16 }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            spacing: { before: 100, after: 40 },
            children: [
              new TextRun({ text: "FORMA DE PAGO — OBRA NUEVA", bold: true, color: ORANGE, font: FONT, size: 20 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({ text: promocion || "Promoción", bold: true, color: BLACK, font: FONT, size: 44 }),
            ],
          }),

          new Table({
            width: { size: 9600, type: WidthType.DXA },
            borders: noBorders(),
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 4800, type: WidthType.DXA },
                    borders: noBorders(),
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: "REFERENCIA", bold: true, color: GRAY, font: FONT, size: 16 })],
                      }),
                      new Paragraph({
                        spacing: { after: 100 },
                        children: [new TextRun({ text: referencia || "—", color: BLACK, font: FONT, size: 20 })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 4800, type: WidthType.DXA },
                    borders: noBorders(),
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: "FECHA", bold: true, color: GRAY, font: FONT, size: 16 })],
                      }),
                      new Paragraph({
                        spacing: { after: 100 },
                        children: [new TextRun({ text: fechaTexto, color: BLACK, font: FONT, size: 20 })],
                      }),
                    ],
                  }),
                ],
              }),
              ...(cliente
                ? [
                    new TableRow({
                      children: [
                        new TableCell({
                          width: { size: 4800, type: WidthType.DXA },
                          borders: noBorders(),
                          children: [
                            new Paragraph({
                              children: [new TextRun({ text: "CLIENTE", bold: true, color: GRAY, font: FONT, size: 16 })],
                            }),
                            new Paragraph({
                              children: [new TextRun({ text: cliente, color: BLACK, font: FONT, size: 20 })],
                            }),
                          ],
                        }),
                        new TableCell({ width: { size: 4800, type: WidthType.DXA }, borders: noBorders(), children: [new Paragraph({ children: [] })] }),
                      ],
                    }),
                  ]
                : []),
            ],
          }),

          sectionTitle("Precio de la vivienda"),
          new Table({ width: { size: 10200, type: WidthType.DXA }, rows: desgloseRows }),

          sectionTitle("Desglose de la forma de pago"),
          new Paragraph({
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: `Estructura: ${pctBucket1}% (Reserva + Contrato)  +  ${pctBucket2}% (Aplazado)  +  ${pctBucket3}% (Escritura)`,
                italics: true,
                color: GRAY,
                font: FONT,
                size: 18,
              }),
            ],
          }),
          new Table({ width: { size: 10200, type: WidthType.DXA }, rows: pagoRows }),

          sectionTitle(`Calendario de cuotas — Aplazado (${numCuotas} cuota${numCuotas > 1 ? "s" : ""})`),
          new Table({ width: { size: 10200, type: WidthType.DXA }, rows: cuotasRows }),

          new Paragraph({ spacing: { before: 260, after: 60 }, children: [] }),
          noteParagraph("Esta información y precios serán válidos durante 7 días desde la fecha de este documento."),
          noteParagraph("Gastos de escrituración no incluidos. La cantidad aproximada depende del importe de venta."),
          noteParagraph(`Calculado el IVA al ${ivaPct}%. Se aplicará el IVA al tipo impositivo vigente en cada momento.`),
          ...(reservaExcedeBucket
            ? [noteParagraph("El importe de reserva introducido superaba el tramo de Reserva+Contrato; se ha ajustado automáticamente.")]
            : []),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (promocion || "promocion").replace(/[^a-z0-9]+/gi, "_");
  saveAs(blob, `Forma_de_pago_${safeName}.docx`);
}
