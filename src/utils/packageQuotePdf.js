import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const cleanPdfText = (value) => String(value == null ? "" : value)
  .replace(/[\u2012-\u2015]/g, "-")
  .replace(/[\u2018\u2019]/g, "'")
  .replace(/[\u201C\u201D]/g, '"')
  .replace(/\u2026/g, "...")
  .replace(/\u00A0/g, " ")
  .replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\u2300-\u23FF\uFE00-\uFE0F\u200D]/gu, "")
  .replace(/\s{2,}/g, " ")
  .trim();

const money = (value) => `PHP ${Number(value || 0).toLocaleString("en-PH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

const safeFilePart = (value) => cleanPdfText(value)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .slice(0, 48) || "project-estimate";

async function loadLogoDataUrl() {
  try {
    const response = await fetch(`${process.env.PUBLIC_URL || ""}/PDF_Logo_Cropped.png`, {
      cache: "force-cache",
    });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.warn("MDS quotation logo could not be loaded.", error);
    return null;
  }
}

/**
 * Creates the customer-facing preliminary estimate from the Packages page.
 * The Packages page validates the customer full name and email before calling
 * this generator, so each exported estimate is personalized for its recipient.
 */
export async function generatePackageQuotePDF({
  project,
  features,
  selectedFeatures,
  scale,
  timeline,
  selectedAddons,
  ADDONS,
  basePrice,
  featuresTotal,
  scaleAdd,
  timelineAdd,
  addonsTotal,
  grandTotal,
  customer = {},
}) {
  if (!project) throw new Error("Select a project type before exporting the estimate.");

  const logoDataUrl = await loadLogoDataUrl();
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const ML = 16;
  const MR = 16;
  const CW = pageW - ML - MR;
  const FOOTER_Y = pageH - 16;
  const CONTENT_BOTTOM = pageH - 22;

  const NAVY = [19, 43, 67];
  const TEAL = [18, 126, 145];
  const TEXT = [39, 50, 61];
  const MUTED = [96, 109, 120];
  const PALE = [245, 248, 250];
  const PALE_TEAL = [237, 247, 248];
  const BORDER = [216, 225, 231];
  const WHITE = [255, 255, 255];
  const ALT = [249, 251, 252];

  const today = new Date();
  const dateText = today.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const reference = `MDS-${String(Date.now()).slice(-8)}`;
  const customerName = cleanPdfText(customer.name);
  const customerCompany = cleanPdfText(customer.company);
  const customerEmail = cleanPdfText(customer.email);
  const preparedFor = customerCompany || customerName || "Prospective Client";

  doc.setProperties({
    title: `MDS Project Estimate ${reference}`,
    subject: `${cleanPdfText(project.label)} project estimate`,
    author: "MDS Software Development Services",
    creator: "MDS Project Estimate Generator",
    keywords: "MDS, project estimate, PHP quotation",
  });

  const drawPrimaryHeader = () => {
    doc.setFillColor(...PALE);
    doc.rect(0, 0, pageW, 49, "F");
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, "PNG", ML, 3, 43, 42, undefined, "FAST");
    } else {
      doc.setTextColor(...NAVY);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.text("MDS", ML, 22);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text("SOFTWARE DEVELOPMENT SERVICES", ML, 29);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...NAVY);
    doc.text("PROJECT ESTIMATE", pageW - MR, 14, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...TEAL);
    doc.text("PRELIMINARY COST ESTIMATE", pageW - MR, 20, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`Date issued: ${dateText}`, pageW - MR, 28, { align: "right" });
    doc.text(`Reference: ${reference}`, pageW - MR, 34, { align: "right" });
    doc.setFontSize(7.3);
    doc.text("mdstechservices.info@gmail.com", pageW - MR, 40, { align: "right" });
    doc.text("mdstechservices-ph.online", pageW - MR, 45, { align: "right" });

    doc.setFillColor(...TEAL);
    doc.rect(0, 48, pageW, 1.3, "F");
  };

  const drawContinuationHeader = () => {
    doc.setFillColor(...PALE);
    doc.rect(0, 0, pageW, 20, "F");
    doc.setFillColor(...TEAL);
    doc.rect(0, 19, pageW, 1, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...NAVY);
    doc.text("MDS SOFTWARE DEVELOPMENT SERVICES", ML, 9);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(`PROJECT ESTIMATE  |  ${reference}`, pageW - MR, 9, { align: "right" });
  };

  let y = 56;
  drawPrimaryHeader();

  const ensureSpace = (required) => {
    if (y + required > CONTENT_BOTTOM) {
      doc.addPage();
      y = 27;
    }
  };

  const sectionTitle = (title) => {
    ensureSpace(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...NAVY);
    doc.text(cleanPdfText(title).toUpperCase(), ML, y + 4);
    doc.setDrawColor(...TEAL);
    doc.setLineWidth(0.45);
    doc.line(ML, y + 6, pageW - MR, y + 6);
    y += 10;
  };

  const tableBase = {
    theme: "grid",
    margin: { left: ML, right: MR, top: 25, bottom: 22 },
    styles: {
      font: "helvetica",
      fontSize: 8.4,
      cellPadding: { top: 2.7, bottom: 2.7, left: 3.2, right: 3.2 },
      textColor: TEXT,
      lineColor: BORDER,
      lineWidth: 0.2,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: NAVY,
      textColor: WHITE,
      fontStyle: "bold",
      fontSize: 8,
      cellPadding: { top: 3, bottom: 3, left: 3.2, right: 3.2 },
    },
    alternateRowStyles: { fillColor: ALT },
    rowPageBreak: "avoid",
  };

  // Prepared-for and estimate metadata.
  const cardY = y;
  const cardGap = 6;
  const cardW = (CW - cardGap) / 2;
  const cardH = 32;
  [ML, ML + cardW + cardGap].forEach((x) => {
    doc.setFillColor(...WHITE);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, cardY, cardW, cardH, 1.6, 1.6, "FD");
  });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...TEAL);
  doc.text("PREPARED FOR", ML + 4, cardY + 6);
  doc.setFontSize(9.4);
  doc.setTextColor(...NAVY);
  doc.text(doc.splitTextToSize(preparedFor, cardW - 8).slice(0, 1), ML + 4, cardY + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  if (customerName && customerCompany) {
    doc.text(doc.splitTextToSize(`Attention: ${customerName}`, cardW - 8).slice(0, 1), ML + 4, cardY + 19);
    doc.text(doc.splitTextToSize(customerEmail, cardW - 8).slice(0, 1), ML + 4, cardY + 26);
  } else {
    doc.text(doc.splitTextToSize(customerName || "Customer", cardW - 8).slice(0, 1), ML + 4, cardY + 19);
    doc.text(doc.splitTextToSize(customerEmail, cardW - 8).slice(0, 1), ML + 4, cardY + 26);
  }

  const detailsX = ML + cardW + cardGap + 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...TEAL);
  doc.text("ESTIMATE DETAILS", detailsX, cardY + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT);
  doc.text(`Reference: ${reference}`, detailsX, cardY + 12);
  doc.text(`Issued: ${dateText}`, detailsX, cardY + 18);
  y += cardH + 6;

  // High-contrast estimated total summary.
  doc.setFillColor(...NAVY);
  doc.roundedRect(ML, y, CW, 27, 2.2, 2.2, "F");
  doc.setFillColor(...TEAL);
  doc.roundedRect(ML, y, 3, 27, 1.2, 1.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  doc.setTextColor(205, 224, 231);
  doc.text("ESTIMATED PROJECT TOTAL", ML + 8, y + 7);
  doc.setFontSize(19);
  doc.setTextColor(...WHITE);
  doc.text(money(grandTotal), ML + 8, y + 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(222, 232, 237);
  doc.text("All amounts are in Philippine pesos (PHP). Final pricing is subject to requirements review.", ML + 8, y + 23.5);
  y += 34;

  // Project overview.
  sectionTitle("Project Overview");
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [["PROJECT DETAIL", "SELECTION", "AMOUNT"]],
    body: [
      ["Project type", cleanPdfText(project.label), money(basePrice)],
      ["User scale", cleanPdfText(`${scale.label} - ${scale.sub}`), scale.add > 0 ? `+ ${money(scale.add)}` : "Included"],
      ["Timeline", cleanPdfText(`${timeline.label} (${timeline.weeks}) - ${timeline.sub}`), timeline.add > 0 ? `+ ${money(timeline.add)}` : "Included"],
    ],
    columnStyles: {
      0: { cellWidth: 35, fontStyle: "bold", textColor: MUTED },
      1: { cellWidth: "auto" },
      2: { cellWidth: 43, halign: "right", fontStyle: "bold" },
    },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 2 && data.cell.raw === "Included") {
        data.cell.styles.textColor = TEAL;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 5;

  // Included base package.
  if (Array.isArray(project.includes) && project.includes.length > 0) {
    sectionTitle(`Base Package - Included in ${money(basePrice)}`);
    autoTable(doc, {
      ...tableBase,
      startY: y,
      head: [["INCLUDED DELIVERABLES"]],
      body: project.includes.map((item) => [cleanPdfText(item)]),
      headStyles: {
        fillColor: TEAL,
        textColor: WHITE,
        fontStyle: "bold",
        fontSize: 7.8,
      },
      alternateRowStyles: { fillColor: PALE_TEAL },
    });
    y = doc.lastAutoTable.finalY + 5;
  }

  // Selected features.
  const featureRows = (features || [])
    .filter((feature) => selectedFeatures.includes(feature.id) && Number(feature.cost) > 0)
    .map((feature) => [
      cleanPdfText(feature.group || "Feature"),
      cleanPdfText(feature.label),
      cleanPdfText(feature.desc || "Included in the selected feature."),
      `+ ${money(feature.cost)}`,
    ]);
  if (featureRows.length > 0) {
    sectionTitle("Selected Features");
    autoTable(doc, {
      ...tableBase,
      startY: y,
      head: [["CATEGORY", "FEATURE", "DESCRIPTION", "COST"]],
      body: featureRows,
      columnStyles: {
        0: { cellWidth: 27, fontStyle: "bold", fontSize: 7.2, textColor: MUTED },
        1: { cellWidth: 39, fontStyle: "bold" },
        2: { cellWidth: "auto", fontSize: 7.8 },
        3: { cellWidth: 32, halign: "right", fontStyle: "bold", textColor: TEAL },
      },
    });
    y = doc.lastAutoTable.finalY + 5;
  }

  // Optional add-ons.
  const addonRows = (ADDONS || [])
    .filter((addon) => selectedAddons.includes(addon.id))
    .map((addon) => [cleanPdfText(addon.label), cleanPdfText(addon.desc || "Optional project add-on."), `+ ${money(addon.cost)}`]);
  if (addonRows.length > 0) {
    sectionTitle("Optional Add-ons");
    autoTable(doc, {
      ...tableBase,
      startY: y,
      head: [["ADD-ON", "DESCRIPTION", "COST"]],
      body: addonRows,
      columnStyles: {
        0: { cellWidth: 43, fontStyle: "bold" },
        1: { cellWidth: "auto" },
        2: { cellWidth: 32, halign: "right", fontStyle: "bold", textColor: TEAL },
      },
    });
    y = doc.lastAutoTable.finalY + 5;
  }

  // Detailed price breakdown - the total is deliberately part of this table
  // so it cannot fall onto a mostly-empty page with low-contrast styling.
  sectionTitle("Price Breakdown");
  const breakdownRows = [
    ["Base package", money(basePrice)],
    ["Selected features", featuresTotal > 0 ? `+ ${money(featuresTotal)}` : money(0)],
    ["User scale", scaleAdd > 0 ? `+ ${money(scaleAdd)}` : "Included"],
    ["Timeline", timelineAdd > 0 ? `+ ${money(timelineAdd)}` : "Included"],
    ["Add-ons", addonsTotal > 0 ? `+ ${money(addonsTotal)}` : "None"],
    ["ESTIMATED TOTAL", money(grandTotal)],
  ];
  const totalRowIndex = breakdownRows.length - 1;
  autoTable(doc, {
    ...tableBase,
    startY: y,
    head: [["COST COMPONENT", "AMOUNT (PHP)"]],
    body: breakdownRows,
    columnStyles: {
      0: { cellWidth: "auto" },
      1: { cellWidth: 55, halign: "right", fontStyle: "bold" },
    },
    didParseCell(data) {
      if (data.section === "body" && data.row.index === totalRowIndex) {
        data.cell.styles.fillColor = NAVY;
        data.cell.styles.textColor = WHITE;
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fontSize = 9.2;
      } else if (data.section === "body" && data.column.index === 1 && data.cell.raw === "Included") {
        data.cell.styles.textColor = TEAL;
      }
    },
  });
  y = doc.lastAutoTable.finalY + 7;

  // Payment terms and conditions.
  ensureSpace(25);
  doc.setFillColor(...PALE_TEAL);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(ML, y, CW, 22, 1.8, 1.8, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text("PAYMENT TERMS", ML + 5, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.7);
  doc.setTextColor(...TEXT);
  doc.text(
    "Payment milestones, due dates, and applicable payment methods will be stated in the approved project proposal and service agreement.",
    ML + 5,
    y + 14,
    { maxWidth: CW - 10 },
  );
  y += 28;

  sectionTitle("Terms and Notes");
  const terms = [
    "This document is an indicative estimate based on the selections shown. It is not a binding offer. Final scope, schedule, and pricing are confirmed after MDS reviews the project requirements.",
    "Domain registration, hosting, third-party licenses, and subscriptions are excluded unless expressly listed in the approved proposal.",
    "Payment milestones and due dates will be confirmed in the approved project proposal and service agreement.",
    "Source code and project files are turned over in accordance with the payment and handover terms in the signed agreement.",
    "Changes to the approved scope or additional requirements may require a revised estimate and additional costing.",
    "This estimate does not establish a quotation validity period. Any validity period will be stated in the formal proposal.",
  ];
  terms.forEach((term, index) => {
    const lines = doc.splitTextToSize(`${index + 1}. ${cleanPdfText(term)}`, CW - 5);
    const lineH = 3.9;
    const paragraphH = lines.length * lineH + 2.2;
    ensureSpace(paragraphH);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(...TEXT);
    doc.text(lines, ML + 2, y + 3);
    y += paragraphH;
  });

  // Acknowledgment of receipt (not an acceptance of a binding offer).
  ensureSpace(29);
  y += 1;
  doc.setFillColor(...WHITE);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(ML, y, CW, 25, 1.6, 1.6, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.7);
  doc.setTextColor(...NAVY);
  doc.text("CUSTOMER ACKNOWLEDGMENT OF RECEIPT", ML + 4, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.9);
  doc.setTextColor(...MUTED);
  doc.text(
    "Acknowledgment confirms receipt of this estimate only. Any engagement is subject to an approved proposal and signed service agreement.",
    ML + 4,
    y + 11,
    { maxWidth: CW - 8 },
  );
  const lineY = y + 20;
  doc.setDrawColor(...MUTED);
  doc.line(ML + 4, lineY, ML + 82, lineY);
  doc.line(pageW - MR - 47, lineY, pageW - MR - 4, lineY);
  doc.setFontSize(6.5);
  doc.text("Customer representative / signature", ML + 4, y + 23.5);
  doc.text("Date", pageW - MR - 4, y + 23.5, { align: "right" });

  // Stable repeated page header and footer. Content tables reserve top space
  // on overflow pages, so the continuation header never overlaps content.
  const pageCount = doc.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    if (page > 1) drawContinuationHeader();
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(ML, FOOTER_Y, pageW - MR, FOOTER_Y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text("MDS Software Development Services  |  mdstechservices.info@gmail.com  |  mdstechservices-ph.online", ML, pageH - 9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...NAVY);
    doc.text(`Page ${page} of ${pageCount}`, pageW - MR, pageH - 9, { align: "right" });
  }

  const fileName = `MDS_Project_Estimate_${safeFilePart(customerCompany || customerName || project.label)}_${reference}.pdf`;
  const blob = doc.output("blob");
  doc.save(fileName);
  return { fileName, reference, pageCount, blob, sizeBytes: blob.size };
}

export default generatePackageQuotePDF;
