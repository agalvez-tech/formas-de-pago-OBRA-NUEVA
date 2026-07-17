import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const ORANGE = [207, 115, 27];
const BLACK = [23, 21, 19];
const GRAY = [102, 102, 102];
const LIGHTGRAY = [245, 245, 245];

const fmtEUR = (n) =>
  new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(n) || 0
  ) + " €";

function drawBrandHeader(doc, pageWidth) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...BLACK);
  doc.text("RK", 40, 46);
  const rkWidth = doc.getTextWidth("RK ");
  doc.setTextColor(...ORANGE);
  doc.text("PALANCA FONTESTAD", 40 + rkWidth, 46);
  doc.setDrawColor(...ORANGE);
  doc.setLineWidth(2);
  doc.line(40, 56, pageWidth - 40, 56);
}

function drawBrandFooter(doc, pageWidth, pageHeight, pageNum) {
  doc.setDrawColor(...ORANGE);
  doc.setLineWidth(0.75);
  doc.line(40, pageHeight - 46, pageWidth - 40, pageHeight - 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(136, 136, 136);
  doc.text("RK Palanca Fontestad · by Realmark Inmobiliaria", 40, pageHeight - 32);
  doc.text("L'Horta Nord · Valencia · Desde 1976", pageWidth / 2, pageHeight - 32, { align: "center" });
  doc.text(`Pág. ${pageNum}`, pageWidth - 40, pageHeight - 32, { align: "right" });
}

export function generarFormaPagoPdf({
  promocion,
  referencia,
  cliente,
  fechaTexto,
  ivaPct,
  numCuotas,
  resultado,
}) {
  const { desglose, cuotas, pctBucket1, pctBucket2, pctBucket3, reservaExcedeBucket } = resultado;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 40;

  const addHeaderFooter = () => {
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      drawBrandHeader(doc, pageWidth);
      drawBrandFooter(doc, pageWidth, pageHeight, i);
    }
  };

  let y = 84;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...ORANGE);
  doc.text("FORMA DE PAGO — OBRA NUEVA", marginX, y);

  y += 24;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(...BLACK);
  doc.text(promocion || "Promoción", marginX, y);

  y += 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text("REFERENCIA", marginX, y);
  doc.text("FECHA", pageWidth / 2, y);
  y += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...BLACK);
  doc.text(referencia || "—", marginX, y);
  doc.text(fechaTexto, pageWidth / 2, y);

  if (cliente) {
    y += 18;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...GRAY);
    doc.text("CLIENTE", marginX, y);
    y += 12;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...BLACK);
    doc.text(cliente, marginX, y);
  }

  y += 22;

  const sectionTitle = (text) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...BLACK);
    doc.text(text, marginX, y);
    doc.setDrawColor(...ORANGE);
    doc.setLineWidth(1.2);
    doc.line(marginX, y + 5, pageWidth - marginX, y + 5);
    y += 20;
  };

  const tableHeadStyle = { fillColor: BLACK, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 9 };
  const tableBodyStyle = { fontSize: 9.5, textColor: BLACK, cellPadding: 6 };
  const rightCols = { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } };

  // Precio de la vivienda
  sectionTitle("Precio de la vivienda");
  const precioBody = [["Vivienda", fmtEUR(desglose.vivienda.base), fmtEUR(desglose.vivienda.iva), fmtEUR(desglose.vivienda.total)]];
  if (desglose.adicional) {
    precioBody.push(["Garaje / Trastero", fmtEUR(desglose.adicional.base), fmtEUR(desglose.adicional.iva), fmtEUR(desglose.adicional.total)]);
  }
  precioBody.push(["PRECIO TOTAL", fmtEUR(desglose.total.base), fmtEUR(desglose.total.iva), fmtEUR(desglose.total.total)]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [["Concepto", "Base (sin IVA)", "IVA", "Total (con IVA)"]],
    body: precioBody,
    headStyles: tableHeadStyle,
    bodyStyles: tableBodyStyle,
    alternateRowStyles: { fillColor: LIGHTGRAY },
    columnStyles: rightCols,
    didParseCell: (data) => {
      if (data.row.index === precioBody.length - 1) {
        data.cell.styles.fontStyle = "bold";
        if (data.column.index === 3) data.cell.styles.textColor = ORANGE;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 26;

  // Desglose de pagos
  sectionTitle("Desglose de la forma de pago");
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.setTextColor(...GRAY);
  doc.text(`Estructura: ${pctBucket1}% (Reserva + Contrato)  +  ${pctBucket2}% (Aplazado)  +  ${pctBucket3}% (Escritura)`, marginX, y);
  y += 12;

  const pagoBody = [];
  if (desglose.reserva) pagoBody.push(["Reserva", fmtEUR(desglose.reserva.base), fmtEUR(desglose.reserva.iva), fmtEUR(desglose.reserva.total)]);
  pagoBody.push(["Contrato", fmtEUR(desglose.contrato.base), fmtEUR(desglose.contrato.iva), fmtEUR(desglose.contrato.total)]);
  pagoBody.push([`Aplazado (${numCuotas} cuotas)`, fmtEUR(desglose.aplazado.base), fmtEUR(desglose.aplazado.iva), fmtEUR(desglose.aplazado.total)]);
  pagoBody.push(["Escritura", fmtEUR(desglose.escritura.base), fmtEUR(desglose.escritura.iva), fmtEUR(desglose.escritura.total)]);
  pagoBody.push(["TOTAL", fmtEUR(desglose.total.base), fmtEUR(desglose.total.iva), fmtEUR(desglose.total.total)]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [["Fase", "Base (sin IVA)", "IVA", "Total (con IVA)"]],
    body: pagoBody,
    headStyles: tableHeadStyle,
    bodyStyles: tableBodyStyle,
    alternateRowStyles: { fillColor: LIGHTGRAY },
    columnStyles: rightCols,
    didParseCell: (data) => {
      if (data.row.index === pagoBody.length - 1) {
        data.cell.styles.fontStyle = "bold";
        if (data.column.index === 3) data.cell.styles.textColor = ORANGE;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 26;

  // Calendario de cuotas
  if (y > pageHeight - 140) {
    doc.addPage();
    y = 84;
  }
  sectionTitle(`Calendario de cuotas — Aplazado (${numCuotas} cuota${numCuotas > 1 ? "s" : ""})`);
  const cuotasBody = cuotas.map((c) => [`Cuota ${c.numero}`, fmtEUR(c.base), fmtEUR(c.iva), fmtEUR(c.total)]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: 84, bottom: 60 },
    head: [["Nº Cuota", "Base (sin IVA)", "IVA", "Total (con IVA)"]],
    body: cuotasBody,
    headStyles: tableHeadStyle,
    bodyStyles: tableBodyStyle,
    alternateRowStyles: { fillColor: LIGHTGRAY },
    columnStyles: rightCols,
    didDrawPage: () => {
      // header/footer redrawn globally at the end for every page
    },
  });
  y = doc.lastAutoTable.finalY + 22;

  if (y > pageHeight - 100) {
    doc.addPage();
    y = 84;
  }
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  const notas = [
    "* Esta información y precios serán válidos durante 7 días desde la fecha de este documento.",
    "* Gastos de escrituración no incluidos. La cantidad aproximada depende del importe de venta.",
    `* Calculado el IVA al ${ivaPct}%. Se aplicará el IVA al tipo impositivo vigente en cada momento.`,
  ];
  if (reservaExcedeBucket) {
    notas.push(`* El importe de reserva introducido superaba el tramo de Reserva+Contrato; se ha ajustado automáticamente.`);
  }
  notas.forEach((n) => {
    doc.text(n, marginX, y);
    y += 12;
  });

  addHeaderFooter();

  const safeName = (promocion || "promocion").replace(/[^a-z0-9]+/gi, "_");
  doc.save(`Forma_de_pago_${safeName}.pdf`);
}
