import React, { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { EMAILJS_TEMPLATE_IDS } from "../config/emailjs";
import { sendMdsEmail } from "../utils/emailjsClient";
import { auth } from "../firebase/auth";
import { db } from "../firebase/config";
import { PROJECT_TYPES, FEATURES, ADDONS, SCALES, TIMELINES, MUTEX_GROUPS } from "./Packages";
import "./Admin.css";
import AdminFaqManager from "./AdminFaqManager";
import AdminTestimonials from "./AdminTestimonials";
import AdminCaseStudies from "./AdminCaseStudies";
import AdminLiveProjects from "./AdminLiveProjects";

const LEAD_STATUSES = ["New", "Contacted", "Quoted", "Negotiating", "Won", "Lost"];
const STATUS_CLASS = {
  New: "new",
  Contacted: "contacted",
  Quoted: "quoted",
  Negotiating: "negotiating",
  Won: "won",
  Lost: "lost",
};

const getDate = (value) => {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dateLabel = (value, withTime = false) => {
  const date = getDate(value);
  if (!date) return "—";
  return date.toLocaleString("en-PH", withTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" });
};

const money = (value) => `₱${Number(value || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;


function splitCatalogLabels(value) {
  return String(value || "")
    .split(",")
    .map((part) => part.trim().toLocaleLowerCase())
    .filter(Boolean);
}

function findPackageProject(lead) {
  const type = String(lead?.projectType || lead?.title || "").trim().toLocaleLowerCase();
  return PROJECT_TYPES.find((project) => project.id.toLocaleLowerCase() === type || project.label.toLocaleLowerCase() === type) || null;
}

function calculatePackagePricing(selection) {
  if (!selection?.projectId) return null;
  const project = PROJECT_TYPES.find((item) => item.id === selection.projectId);
  if (!project) return null;
  const featureCatalog = FEATURES[selection.projectId] || [];
  const selectedFeatures = featureCatalog.filter((feature) => selection.selectedFeatureIds?.includes(feature.id));
  const selectedAddons = ADDONS.filter((addon) => selection.selectedAddonIds?.includes(addon.id));
  const featureTotal = selectedFeatures.reduce((sum, feature) => sum + Math.max(0, Number(feature.cost || 0)), 0);
  const addonsTotal = selectedAddons.reduce((sum, addon) => sum + Math.max(0, Number(addon.cost || 0)), 0);
  const scale = SCALES.find((item) => item.id === selection.scaleId) || SCALES[0];
  const timeline = TIMELINES.find((item) => item.id === selection.timelineId) || TIMELINES[0];
  const basePrice = Number(project.base || 0);
  const manualAdjustment = Number(selection.manualAdjustment || 0);
  const subtotal = basePrice + featureTotal + addonsTotal + Number(scale.add || 0) + Number(timeline.add || 0);
  return {
    project,
    selectedFeatures,
    selectedAddons,
    scale,
    timeline,
    basePrice,
    featureTotal,
    addonsTotal,
    subtotal,
    manualAdjustment,
    total: subtotal + manualAdjustment,
  };
}

function buildPackageSelection(lead, sourceQuote = null) {
  const project = findPackageProject(lead);
  if (!project) return null;
  const featureCatalog = FEATURES[project.id] || [];
  const saved = sourceQuote?.packageSelection || null;
  const storedFeatureLabels = new Set(splitCatalogLabels(lead?.features));
  const storedAddonLabels = new Set(splitCatalogLabels(lead?.addons));
  const selectedFeatureIds = Array.isArray(saved?.selectedFeatureIds)
    ? saved.selectedFeatureIds.filter((id) => featureCatalog.some((feature) => feature.id === id))
    : featureCatalog
      .filter((feature) => feature.cost === 0 || storedFeatureLabels.has(feature.label.toLocaleLowerCase()))
      .map((feature) => feature.id);
  const selectedAddonIds = Array.isArray(saved?.selectedAddonIds)
    ? saved.selectedAddonIds.filter((id) => ADDONS.some((addon) => addon.id === id))
    : ADDONS.filter((addon) => storedAddonLabels.has(addon.label.toLocaleLowerCase())).map((addon) => addon.id);
  const scaleText = String(saved?.scaleLabel || lead?.scale || "").toLocaleLowerCase();
  const timelineText = String(saved?.timelineLabel || lead?.timeline || "").toLocaleLowerCase();
  const scale = SCALES.find((item) => item.id === saved?.scaleId || scaleText.startsWith(item.label.toLocaleLowerCase())) || SCALES[0];
  const timeline = TIMELINES.find((item) => item.id === saved?.timelineId || timelineText.startsWith(item.label.toLocaleLowerCase())) || TIMELINES[0];
  const selection = {
    projectId: project.id,
    selectedFeatureIds,
    selectedAddonIds,
    scaleId: scale.id,
    timelineId: timeline.id,
    manualAdjustment: Number(saved?.manualAdjustment ?? 0),
  };
  const basePricing = calculatePackagePricing({ ...selection, manualAdjustment: 0 });
  const referenceAmount = Number(sourceQuote?.amount ?? lead?.amount ?? basePricing?.total ?? 0);
  // Older admin quotations did not save feature IDs. Preserve their exact amount
  // as a transparent manual adjustment while the revision starts from the known
  // customer-selected package configuration.
  if (saved && saved.manualAdjustment !== undefined) {
    selection.manualAdjustment = Number(saved.manualAdjustment || 0);
  } else {
    selection.manualAdjustment = referenceAmount - Number(basePricing?.subtotal || 0);
  }
  return selection;
}

function snapshotPackageSelection(selection) {
  const pricing = calculatePackagePricing(selection);
  if (!pricing) return null;
  return {
    projectId: selection.projectId,
    projectLabel: pricing.project.label,
    basePrice: pricing.basePrice,
    selectedFeatureIds: [...(selection.selectedFeatureIds || [])],
    selectedFeatures: pricing.selectedFeatures.map((feature) => ({ id: feature.id, label: feature.label, group: feature.group, cost: Number(feature.cost || 0) })),
    featureTotal: pricing.featureTotal,
    scaleId: pricing.scale.id,
    scaleLabel: pricing.scale.label,
    scaleAdd: Number(pricing.scale.add || 0),
    timelineId: pricing.timeline.id,
    timelineLabel: `${pricing.timeline.label} (${pricing.timeline.weeks})`,
    timelineAdd: Number(pricing.timeline.add || 0),
    selectedAddonIds: [...(selection.selectedAddonIds || [])],
    selectedAddons: pricing.selectedAddons.map((addon) => ({ id: addon.id, label: addon.label, cost: Number(addon.cost || 0) })),
    addonsTotal: pricing.addonsTotal,
    subtotal: pricing.subtotal,
    manualAdjustment: pricing.manualAdjustment,
    total: pricing.total,
  };
}

function describePackageChanges(before, after) {
  if (!before || !after) return { added: [], removed: [] };
  const getItems = (selection) => {
    const featureItems = (FEATURES[selection.projectId] || [])
      .filter((item) => selection.selectedFeatureIds?.includes(item.id))
      .map((item) => ({ id: `feature:${item.id}`, label: item.label }));
    const addonItems = ADDONS
      .filter((item) => selection.selectedAddonIds?.includes(item.id))
      .map((item) => ({ id: `addon:${item.id}`, label: `Add-on: ${item.label}` }));
    return [...featureItems, ...addonItems];
  };
  const oldItems = getItems(before);
  const newItems = getItems(after);
  const oldIds = new Set(oldItems.map((item) => item.id));
  const newIds = new Set(newItems.map((item) => item.id));
  return {
    added: newItems.filter((item) => !oldIds.has(item.id)).map((item) => item.label),
    removed: oldItems.filter((item) => !newIds.has(item.id)).map((item) => item.label),
  };
}
const safeName = (value) => String(value || "customer").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 45) || "customer";

function normalizeLead(snapshot, source) {
  const data = snapshot.data();
  return {
    ...data,
    id: snapshot.id,
    source,
    collectionName: source === "contact" ? "contacts" : "package_inquiries",
    status: data.status || "New",
    name: data.name || "Unnamed customer",
    email: data.email || "",
    company: data.company || "",
    phone: data.phone || "",
    title: source === "contact" ? (data.subject || "General inquiry") : (data.projectType || "Quotation request"),
    amount: source === "package" ? Number(data.grandTotal || 0) : null,
  };
}

async function loadQuotationLogo() {
  try {
    const logoUrl = `${process.env.PUBLIC_URL || ""}/PDF_Logo.png`;
    const response = await fetch(logoUrl, { cache: "force-cache" });
    if (!response.ok) return null;
    const logoBlob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(logoBlob);
    });
  } catch (error) {
    console.warn("The MDS quotation logo could not be loaded.", error);
    return null;
  }
}

const pdfPeso = (value) => `PHP ${Number(value || 0).toLocaleString("en-PH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

async function createQuotationPdf(lead, quote) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const printableWidth = pageWidth - margin * 2;
  const createdDate = getDate(quote.createdAt) || new Date();
  const logoData = await loadQuotationLogo();
  const navy = [17, 43, 68];
  const teal = [16, 126, 148];
  const text = [39, 50, 61];
  const muted = [103, 116, 127];
  const line = [221, 229, 234];
  const pale = [246, 249, 251];

  pdf.setProperties({
    title: `MDS Quotation ${quote.quotationNo || ""}`.trim(),
    subject: String(quote.title || "Project quotation"),
    author: "MDS Software Development Services",
    creator: "MDS Lead Management System",
  });

  // Formal branded document header.
  pdf.setFillColor(...pale);
  pdf.rect(0, 0, pageWidth, 47, "F");
  pdf.setFillColor(...teal);
  pdf.rect(0, 0, 3, pageHeight, "F");
  if (logoData) {
    pdf.addImage(logoData, "PNG", margin, 5, 57, 31, undefined, "FAST");
  } else {
    pdf.setTextColor(...navy);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(25);
    pdf.text("MDS", margin, 21);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.text("SOFTWARE DEVELOPMENT SERVICES", margin, 28);
  }

  pdf.setTextColor(...teal);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.text("MDS SOFTWARE DEVELOPMENT SERVICES", pageWidth - margin, 12, { align: "right" });
  pdf.setTextColor(...navy);
  pdf.setFontSize(19);
  pdf.text("QUOTATION", pageWidth - margin, 24, { align: "right" });
  pdf.setTextColor(...muted);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.text(String(quote.quotationNo || "MDS QUOTATION"), pageWidth - margin, 31, { align: "right" });
  pdf.text("mdstechservices.info@gmail.com", pageWidth - margin, 38, { align: "right" });
  pdf.setDrawColor(...teal);
  pdf.setLineWidth(0.8);
  pdf.line(margin, 47, pageWidth - margin, 47);

  // Customer and quotation metadata cards.
  const cardY = 57;
  const cardGap = 8;
  const cardWidth = (printableWidth - cardGap) / 2;
  const cardHeight = 49;
  pdf.setFillColor(...pale);
  pdf.setDrawColor(...line);
  pdf.setLineWidth(0.25);
  pdf.roundedRect(margin, cardY, cardWidth, cardHeight, 1.5, 1.5, "FD");
  pdf.roundedRect(margin + cardWidth + cardGap, cardY, cardWidth, cardHeight, 1.5, 1.5, "FD");

  const drawCardLabel = (value, x, y) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(...teal);
    pdf.text(value, x, y);
  };
  const drawCardValue = (value, x, y, maxWidth, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(bold ? 10 : 8.5);
    pdf.setTextColor(...text);
    const lines = pdf.splitTextToSize(String(value || "—"), maxWidth);
    pdf.text(lines.slice(0, 2), x, y);
  };

  drawCardLabel("PREPARED FOR", margin + 6, cardY + 8);
  drawCardValue(lead.company || lead.name || "Customer", margin + 6, cardY + 16, cardWidth - 12, true);
  drawCardValue(lead.name && lead.company ? `Attention: ${lead.name}` : lead.email, margin + 6, cardY + 24, cardWidth - 12);
  if (lead.email && lead.company) drawCardValue(lead.email, margin + 6, cardY + 32, cardWidth - 12);

  const detailsX = margin + cardWidth + cardGap + 6;
  drawCardLabel("QUOTATION DETAILS", detailsX, cardY + 8);
  drawCardValue(`Date issued: ${dateLabel(createdDate)}`, detailsX, cardY + 16, cardWidth - 12);
  drawCardValue(`Reference: ${quote.quotationNo || "—"}`, detailsX, cardY + 24, cardWidth - 12);
  drawCardValue(`Validity: ${quote.validity || "As agreed"}`, detailsX, cardY + 32, cardWidth - 12);
  drawCardValue(`Version: ${quote.revisionNumber || 1}${quote.isRevision ? " (Revised)" : " (Initial)"}`, detailsX, cardY + 40, cardWidth - 12);

  let y = cardY + cardHeight + 14;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.setTextColor(...navy);
  pdf.text("PROJECT AND SCOPE", margin, y);
  y += 5;

  const scopeText = String(quote.description || "Scope of work to be confirmed with the customer.").trim();
  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 27 },
    head: [["DESCRIPTION / SCOPE OF WORK", "AMOUNT (PHP)"]],
    body: [[
      `${String(quote.title || "Project quotation")}\n\n${scopeText}`,
      pdfPeso(quote.amount),
    ]],
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 9.5,
      cellPadding: 5,
      textColor: text,
      lineColor: line,
      lineWidth: 0.25,
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: navy,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      cellPadding: 4,
    },
    columnStyles: {
      0: { cellWidth: printableWidth - 47 },
      1: { cellWidth: 47, halign: "right", fontStyle: "bold" },
    },
    alternateRowStyles: { fillColor: [252, 253, 254] },
  });
  y = pdf.lastAutoTable.finalY + 5;

  if (quote.packageSelection?.selectedFeatures) {
    const packageSnapshot = quote.packageSelection;
    const configurationRows = [
      ["Base package", pdfPeso(packageSnapshot.basePrice)],
      ...(packageSnapshot.selectedFeatures || []).map((item) => [item.label, Number(item.cost || 0) > 0 ? pdfPeso(item.cost) : "Included in base package"]),
      [`Scale — ${packageSnapshot.scaleLabel || "Not specified"}`, Number(packageSnapshot.scaleAdd || 0) ? pdfPeso(packageSnapshot.scaleAdd) : "Included"],
      [`Timeline — ${packageSnapshot.timelineLabel || "Not specified"}`, Number(packageSnapshot.timelineAdd || 0) ? pdfPeso(packageSnapshot.timelineAdd) : "Included"],
      ...(packageSnapshot.selectedAddons || []).map((item) => [`Add-on — ${item.label}`, pdfPeso(item.cost)]),
    ];
    if (Number(packageSnapshot.manualAdjustment || 0) !== 0) {
      configurationRows.push(["Additional pricing adjustment", `${Number(packageSnapshot.manualAdjustment) < 0 ? "−" : "+"}${pdfPeso(Math.abs(Number(packageSnapshot.manualAdjustment)))}`]);
    }
    autoTable(pdf, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 27 },
      head: [["PACKAGE CONFIGURATION", "AMOUNT (PHP)"]],
      body: configurationRows,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 3.2, textColor: text, lineColor: line, lineWidth: 0.2 },
      headStyles: { fillColor: teal, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      columnStyles: { 0: { cellWidth: printableWidth - 47 }, 1: { cellWidth: 47, halign: "right", fontStyle: "bold" } },
    });
    y = pdf.lastAutoTable.finalY + 5;
  }

  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 27 },
    body: [["TOTAL QUOTATION", pdfPeso(quote.amount)]],
    theme: "plain",
    styles: {
      font: "helvetica",
      fontStyle: "bold",
      fontSize: 12,
      cellPadding: 5,
      fillColor: [235, 244, 247],
      textColor: navy,
    },
    columnStyles: {
      0: { cellWidth: printableWidth - 47 },
      1: { cellWidth: 47, halign: "right" },
    },
  });
  y = pdf.lastAutoTable.finalY + 8;

  if (quote.customerEstimateAmount !== null && quote.customerEstimateAmount !== undefined && Number.isFinite(Number(quote.customerEstimateAmount))) {
    autoTable(pdf, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 27 },
      head: [["CUSTOMER ESTIMATE COMPARISON", "AMOUNT (PHP)"]],
      body: [
        ["Original customer estimate", pdfPeso(quote.customerEstimateAmount)],
        ["Issued quotation", pdfPeso(quote.amount)],
        ["Difference from original estimate", `${Number(quote.amountDifferenceFromEstimate || 0) > 0 ? "+" : Number(quote.amountDifferenceFromEstimate || 0) < 0 ? "−" : ""}${pdfPeso(Math.abs(Number(quote.amountDifferenceFromEstimate || 0)))}`],
      ],
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 3.5, textColor: text, lineColor: line, lineWidth: 0.2 },
      headStyles: { fillColor: teal, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      columnStyles: { 0: { cellWidth: printableWidth - 47 }, 1: { cellWidth: 47, halign: "right", fontStyle: "bold" } },
    });
    y = pdf.lastAutoTable.finalY + 8;
  }

  if (quote.isRevision || quote.revisionReason || quote.addedFeatures || quote.removedFeatures) {
    const revisionRows = [
      ["Quotation version", `Revision ${quote.revisionNumber || 2}`],
      ["Reason for revision", quote.revisionReason || "Customer-requested scope update"],
    ];
    if (quote.addedFeatures) revisionRows.push(["Added features", quote.addedFeatures]);
    if (quote.removedFeatures) revisionRows.push(["Removed features", quote.removedFeatures]);
    autoTable(pdf, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 27 },
      head: [["REVISION SUMMARY", "DETAILS"]],
      body: revisionRows,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 3.5, textColor: text, lineColor: line, lineWidth: 0.2, overflow: "linebreak" },
      headStyles: { fillColor: navy, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      columnStyles: { 0: { cellWidth: 47, fontStyle: "bold" }, 1: { cellWidth: printableWidth - 47 } },
    });
    y = pdf.lastAutoTable.finalY + 8;
  }

  if (quote.notes) {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(...navy);
    pdf.text("ADDITIONAL NOTES", margin, y);
    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(...text);
    const noteLines = pdf.splitTextToSize(String(quote.notes), printableWidth - 12);
    const noteHeight = Math.max(13, noteLines.length * 4.6 + 8);
    if (y + noteHeight > pageHeight - 43) {
      pdf.addPage();
      y = 24;
    }
    pdf.setFillColor(...pale);
    pdf.setDrawColor(...line);
    pdf.roundedRect(margin, y - 4, printableWidth, noteHeight, 1.5, 1.5, "FD");
    pdf.text(noteLines, margin + 6, y + 3);
    y += noteHeight + 10;
  }

  if (y + 43 > pageHeight - 28) {
    pdf.addPage();
    y = 25;
  }

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(...navy);
  pdf.text("ACCEPTANCE", margin, y);
  y += 6;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(...muted);
  pdf.text(
    "To proceed, please confirm your acceptance of the project scope, quotation amount, and validity period by replying to MDS.",
    margin,
    y,
    { maxWidth: printableWidth }
  );
  y += 18;
  pdf.setDrawColor(...line);
  pdf.line(margin, y, margin + 72, y);
  pdf.line(pageWidth - margin - 56, y, pageWidth - margin, y);
  y += 4;
  pdf.setFontSize(7.5);
  pdf.setTextColor(...muted);
  pdf.text("MDS representative", margin, y);
  pdf.text("Customer acceptance / date", pageWidth - margin, y, { align: "right" });

  // Consistent, unobtrusive footer on every page.
  const pageCount = pdf.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor(...line);
    pdf.setLineWidth(0.25);
    pdf.line(margin, pageHeight - 17, pageWidth - margin, pageHeight - 17);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...muted);
    pdf.text("MDS Software Development Services  |  mdstechservices-ph.online", margin, pageHeight - 10);
    pdf.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 10, { align: "right" });
  }

  const fileName = `${quote.quotationNo || "MDS-quotation"}-${safeName(lead.company || lead.name)}.pdf`;
  return { pdf, fileName };
}

async function downloadQuotationPdf(lead, quote) {
  const quoteForPdf = { ...quote };
  if ((quoteForPdf.customerEstimateAmount === undefined || quoteForPdf.customerEstimateAmount === null) && lead.source === "package") {
    quoteForPdf.customerEstimateAmount = Number(lead.amount || 0);
    quoteForPdf.amountDifferenceFromEstimate = Number(quoteForPdf.amount || 0) - quoteForPdf.customerEstimateAmount;
  }
  const { pdf, fileName } = await createQuotationPdf(lead, quoteForPdf);
  pdf.save(fileName);
}

function exportLeadsCsv(leads) {
  const headers = ["Lead ID", "Date Received", "Lead Type", "Customer", "Email", "Company", "Phone", "Inquiry / Project", "Status", "Estimated Amount (PHP)", "Follow-up Date"];
  const rows = leads.map((lead) => [
    lead.id,
    dateLabel(lead.createdAt, true),
    lead.source === "contact" ? "Contact inquiry" : "Quotation request",
    lead.name,
    lead.email,
    lead.company,
    lead.phone,
    lead.title,
    lead.status,
    lead.amount == null ? "" : lead.amount,
    dateLabel(lead.nextFollowUpAt, true),
  ]);
  const escape = (value) => {
    let safeValue = String(value ?? "");
    // Prevent spreadsheet formula execution when exported customer text begins
    // with a formula-significant character.
    if (/^[\t\r=+\-@]/.test(safeValue)) safeValue = `'${safeValue}`;
    return `"${safeValue.replace(/"/g, '""')}"`;
  };
  const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `mds-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadArchivedEstimate(chunks, lead) {
  const ordered = [...chunks].sort((a, b) => Number(a.chunkIndex) - Number(b.chunkIndex));
  if (!ordered.length) throw new Error("No archived customer estimate is available for this lead.");
  const expected = Number(ordered[0].totalChunks || 0);
  if (!expected || ordered.length !== expected || ordered.some((part, index) => Number(part.chunkIndex) !== index || Number(part.totalChunks) !== expected)) {
    throw new Error("The archived customer estimate is incomplete. Please contact the customer for a fresh PDF.");
  }
  const base64 = ordered.map((part) => part.chunkData || "").join("");
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = ordered[0].fileName || `MDS_Customer_Estimate_${safeName(lead.name)}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function AdminDashboard() {
  const navigate = useNavigate();
  const [adminUser, setAdminUser] = useState(null);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [authError, setAuthError] = useState("");
  const [contactLeads, setContactLeads] = useState([]);
  const [packageLeads, setPackageLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [selectedKey, setSelectedKey] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState("");

  const [profileForm, setProfileForm] = useState({ name: "", email: "", company: "", phone: "" });
  const [profileBusy, setProfileBusy] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [notes, setNotes] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [estimateChunks, setEstimateChunks] = useState([]);
  const [estimateArchiveLoading, setEstimateArchiveLoading] = useState(false);
  const [followUpTitle, setFollowUpTitle] = useState("Follow up with customer");
  const [followUpAt, setFollowUpAt] = useState("");
  const [followUpBusy, setFollowUpBusy] = useState(false);
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [revisionBaseQuote, setRevisionBaseQuote] = useState(null);
  const [packageSelection, setPackageSelection] = useState(null);
  const [packageSelectionBase, setPackageSelectionBase] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    title: "",
    amount: "",
    description: "",
    validity: "",
    notes: "",
    revisionReason: "",
    addedFeatures: "",
    removedFeatures: "",
    adjustmentReason: "",
  });
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [emailBusyKey, setEmailBusyKey] = useState("");
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setAdminUser(null);
        setCheckingAdmin(false);
        navigate("/secretlogin", { replace: true });
        return;
      }
      // MDS account creation is restricted to the project owner in Firebase Console.
      // Firestore rules enforce that all authenticated MDS accounts may administer leads.
      setAdminUser(user);
      setAuthError("");
      setCheckingAdmin(false);
    });
    return unsubscribe;
  }, [navigate]);

  useEffect(() => {
    if (!adminUser) return undefined;
    setLoadingLeads(true);
    setLoadError("");
    let contactsReady = false;
    let packagesReady = false;
    const finishInitialLoad = () => {
      if (contactsReady && packagesReady) setLoadingLeads(false);
    };
    const contactUnsubscribe = onSnapshot(collection(db, "contacts"), (snapshot) => {
      setContactLeads(snapshot.docs.map((item) => normalizeLead(item, "contact")));
      contactsReady = true;
      finishInitialLoad();
    }, (error) => {
      setLoadError("Could not load contact inquiries. Confirm that the admin Firestore rules are deployed.");
      setLoadingLeads(false);
      console.error("Contact lead listener error", error);
    });
    const packageUnsubscribe = onSnapshot(collection(db, "package_inquiries"), (snapshot) => {
      setPackageLeads(snapshot.docs.map((item) => normalizeLead(item, "package")));
      packagesReady = true;
      finishInitialLoad();
    }, (error) => {
      setLoadError("Could not load quotation requests. Confirm that the admin Firestore rules are deployed.");
      setLoadingLeads(false);
      console.error("Package lead listener error", error);
    });
    return () => {
      contactUnsubscribe();
      packageUnsubscribe();
    };
  }, [adminUser]);

  const allLeads = useMemo(() => [...contactLeads, ...packageLeads].sort((a, b) => {
    const first = getDate(a.createdAt)?.getTime() || 0;
    const second = getDate(b.createdAt)?.getTime() || 0;
    return second - first;
  }), [contactLeads, packageLeads]);

  const visibleLeads = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allLeads.filter((lead) => {
      const matchesStatus = statusFilter === "All statuses" || lead.status === statusFilter;
      const matchesType = typeFilter === "All types" || (typeFilter === "Contact inquiries" ? lead.source === "contact" : lead.source === "package");
      const haystack = [lead.name, lead.email, lead.company, lead.title, lead.message, lead.projectType].join(" ").toLowerCase();
      return matchesStatus && matchesType && (!term || haystack.includes(term));
    });
  }, [allLeads, search, statusFilter, typeFilter]);

  const selectedLead = useMemo(() => allLeads.find((lead) => `${lead.source}:${lead.id}` === selectedKey) || null, [allLeads, selectedKey]);

  useEffect(() => {
    if (!selectedLead || !adminUser) {
      setNotes([]);
      setFollowUps([]);
      setQuotes([]);
      setEstimateChunks([]);
      setEstimateArchiveLoading(false);
      return undefined;
    }
    setProfileForm({ name: selectedLead.name || "", email: selectedLead.email || "", company: selectedLead.company || "", phone: selectedLead.phone || "" });
    const base = doc(db, selectedLead.collectionName, selectedLead.id);
    const noteUnsubscribe = onSnapshot(query(collection(base, "notes"), orderBy("createdAt", "desc")), (snapshot) => {
      setNotes(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => console.error("Notes listener error", error));
    const followUpUnsubscribe = onSnapshot(query(collection(base, "follow_ups"), orderBy("dueAt", "asc")), (snapshot) => {
      setFollowUps(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => console.error("Follow-up listener error", error));
    const quoteUnsubscribe = onSnapshot(query(collection(base, "quotation_history"), orderBy("createdAt", "desc")), (snapshot) => {
      setQuotes(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => console.error("Quotation listener error", error));
    let estimateUnsubscribe = () => {};
    if (selectedLead.source === "package") {
      setEstimateArchiveLoading(true);
      estimateUnsubscribe = onSnapshot(collection(base, "documents"), (snapshot) => {
        setEstimateChunks(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        setEstimateArchiveLoading(false);
      }, (error) => {
        console.error("Customer estimate archive listener error", error);
        setEstimateChunks([]);
        setEstimateArchiveLoading(false);
      });
    } else {
      setEstimateChunks([]);
      setEstimateArchiveLoading(false);
    }
    return () => {
      noteUnsubscribe();
      followUpUnsubscribe();
      quoteUnsubscribe();
      estimateUnsubscribe();
    };
  }, [selectedLead, adminUser]);

  const dueFollowUps = useMemo(() => {
    const now = Date.now();
    return allLeads.reduce((count, lead) => {
      const due = getDate(lead.nextFollowUpAt);
      return count + (due && due.getTime() <= now && lead.nextFollowUpCompleted !== true ? 1 : 0);
    }, 0);
  }, [allLeads]);

  const totalQuoted = useMemo(() => allLeads.filter((lead) => lead.status === "Won").reduce((sum, lead) => sum + Number(lead.amount || 0), 0), [allLeads]);
  const statusCounts = useMemo(() => LEAD_STATUSES.reduce((counts, status) => ({ ...counts, [status]: allLeads.filter((lead) => lead.status === status).length }), {}), [allLeads]);

  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4500);
  };

  const updateLead = async (updates) => {
    if (!selectedLead) return;
    try {
      await updateDoc(doc(db, selectedLead.collectionName, selectedLead.id), { ...updates, updatedAt: serverTimestamp() });
      showNotice("Lead record updated.");
    } catch (error) {
      console.error("Lead update failed", error);
      showNotice("Could not update this lead. Check the deployed Firestore rules and connection.");
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!selectedLead) return;
    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      showNotice("Customer name and email are required.");
      return;
    }
    setProfileBusy(true);
    await updateLead({
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
      company: profileForm.company.trim(),
      phone: profileForm.phone.trim(),
    });
    setProfileBusy(false);
  };

  const addInternalNote = async (event) => {
    event.preventDefault();
    if (!selectedLead || !noteText.trim()) return;
    setNoteBusy(true);
    try {
      await addDoc(collection(db, selectedLead.collectionName, selectedLead.id, "notes"), {
        body: noteText.trim(),
        createdAt: serverTimestamp(),
        createdBy: adminUser.uid,
        authorEmail: adminUser.email || "",
      });
      setNoteText("");
      showNotice("Internal note added.");
    } catch (error) {
      console.error("Note save failed", error);
      showNotice("Could not save the internal note.");
    } finally {
      setNoteBusy(false);
    }
  };

  const addFollowUp = async (event) => {
    event.preventDefault();
    if (!selectedLead || !followUpAt) return;
    const dueDate = new Date(followUpAt);
    if (Number.isNaN(dueDate.getTime())) {
      showNotice("Enter a valid follow-up date and time.");
      return;
    }
    setFollowUpBusy(true);
    try {
      const dueAt = Timestamp.fromDate(dueDate);
      await addDoc(collection(db, selectedLead.collectionName, selectedLead.id, "follow_ups"), {
        title: followUpTitle.trim() || "Follow up with customer",
        dueAt,
        completed: false,
        createdAt: serverTimestamp(),
        createdBy: adminUser.uid,
      });
      const pendingDates = [...followUps.filter((item) => !item.completed).map((item) => getDate(item.dueAt)), dueDate]
        .filter(Boolean)
        .sort((a, b) => a - b);
      await updateDoc(doc(db, selectedLead.collectionName, selectedLead.id), {
        nextFollowUpAt: pendingDates.length ? Timestamp.fromDate(pendingDates[0]) : null,
        nextFollowUpCompleted: false,
        updatedAt: serverTimestamp(),
      });
      setFollowUpAt("");
      showNotice("Follow-up reminder scheduled.");
    } catch (error) {
      console.error("Follow-up save failed", error);
      showNotice("Could not schedule this reminder.");
    } finally {
      setFollowUpBusy(false);
    }
  };

  const toggleFollowUp = async (followUp) => {
    if (!selectedLead) return;
    try {
      await updateDoc(doc(db, selectedLead.collectionName, selectedLead.id, "follow_ups", followUp.id), { completed: !followUp.completed, completedAt: !followUp.completed ? serverTimestamp() : null });
      const pending = followUps.filter((item) => item.id !== followUp.id && !item.completed);
      const nextPending = !followUp.completed ? pending : [...pending, { ...followUp, completed: false }];
      const next = nextPending.map((item) => getDate(item.dueAt)).filter(Boolean).sort((a, b) => a - b)[0];
      await updateDoc(doc(db, selectedLead.collectionName, selectedLead.id), {
        nextFollowUpAt: next ? Timestamp.fromDate(next) : null,
        nextFollowUpCompleted: false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Follow-up status update failed", error);
      showNotice("Could not update the follow-up reminder.");
    }
  };


  const handleDownloadCustomerEstimate = () => {
    if (!selectedLead || selectedLead.source !== "package") return;
    if (estimateArchiveLoading) return;
    if (!estimateChunks.length) {
      showNotice(selectedLead.pdfExported
        ? "The customer generated a PDF, but no private archive is available. Ask the customer to export and submit the estimate again."
        : "The customer did not generate a PDF for this quotation request.");
      return;
    }
    try {
      downloadArchivedEstimate(estimateChunks, selectedLead);
      showNotice("Customer estimate PDF downloaded from the private admin archive.");
    } catch (error) {
      console.error("Customer estimate download failed", error);
      showNotice(error.message || "Could not download the customer estimate PDF.");
    }
  };

  const resetQuoteForm = () => {
    setPackageSelection(null);
    setPackageSelectionBase(null);
    setQuoteForm({
      title: selectedLead?.title || "Project quotation",
      amount: selectedLead?.source === "package" ? String(selectedLead.amount || "") : "",
      description: selectedLead?.source === "package"
        ? `Original requested project: ${selectedLead.projectType || selectedLead.title || "Website"}.\n\nOriginal features: ${selectedLead.features || "Not specified"}.\nOriginal add-ons: ${selectedLead.addons || "None"}.`
        : "",
      validity: "",
      notes: "",
      revisionReason: "",
      addedFeatures: "",
      removedFeatures: "",
      adjustmentReason: "",
    });
    setRevisionBaseQuote(null);
    setShowQuoteForm(true);
  };

  const startCustomerEstimateRevision = () => {
    if (!selectedLead || selectedLead.source !== "package") return;
    const estimateAmount = Number(selectedLead.amount || 0);
    const initialPackageSelection = buildPackageSelection(selectedLead);
    setPackageSelection(initialPackageSelection);
    setPackageSelectionBase(initialPackageSelection ? { ...initialPackageSelection, selectedFeatureIds: [...initialPackageSelection.selectedFeatureIds], selectedAddonIds: [...initialPackageSelection.selectedAddonIds] } : null);
    const originalDescription = [
      `Original customer-submitted project: ${selectedLead.projectType || selectedLead.title || "Website"}`,
      `Original selected features: ${selectedLead.features || "None specified"}`,
      `Original project scale: ${selectedLead.scale || "Not specified"}`,
      `Original target timeline: ${selectedLead.timeline || "Not specified"}`,
      `Original add-ons: ${selectedLead.addons || "None"}`,
      selectedLead.message ? `Customer message: ${selectedLead.message}` : "",
    ].filter(Boolean).join("\n\n");

    // A package inquiry is already the initial customer estimate. Start the
    // revision directly from that submission; do not require a separate
    // administrator-created quotation first.
    setRevisionBaseQuote({
      id: "",
      title: selectedLead.projectType || selectedLead.title || "Project quotation",
      amount: estimateAmount,
      customerEstimateAmount: estimateAmount,
      description: originalDescription,
      validity: "",
      notes: "",
      revisionNumber: 0,
      revisionGroupId: "",
      isCustomerEstimate: true,
    });
    setQuoteForm({
      title: selectedLead.projectType || selectedLead.title || "Project quotation",
      amount: String(estimateAmount),
      description: originalDescription,
      validity: "",
      notes: "",
      revisionReason: "",
      addedFeatures: "",
      removedFeatures: "",
      adjustmentReason: "",
    });
    setShowQuoteForm(true);
  };

  const startQuotationRevision = (baseQuote) => {
    if (!baseQuote) return;
    const nextPackageSelection = selectedLead?.source === "package" ? buildPackageSelection(selectedLead, baseQuote) : null;
    setPackageSelection(nextPackageSelection);
    setPackageSelectionBase(nextPackageSelection ? { ...nextPackageSelection, selectedFeatureIds: [...nextPackageSelection.selectedFeatureIds], selectedAddonIds: [...nextPackageSelection.selectedAddonIds] } : null);
    setRevisionBaseQuote(baseQuote);
    setQuoteForm({
      title: baseQuote.title || selectedLead?.title || "Project quotation",
      amount: String(baseQuote.amount ?? ""),
      description: baseQuote.description || "",
      validity: baseQuote.validity || "",
      notes: baseQuote.notes || "",
      revisionReason: "",
      addedFeatures: "",
      removedFeatures: "",
      adjustmentReason: baseQuote.adjustmentReason || "",
    });
    setShowQuoteForm(true);
  };

  const createQuotation = async (event) => {
    event.preventDefault();
    if (!selectedLead) return;
    const packagePricing = packageSelection ? calculatePackagePricing(packageSelection) : null;
    const amount = packagePricing ? packagePricing.total : Number(quoteForm.amount);
    if (!quoteForm.title.trim() || (!packagePricing && quoteForm.amount === "") || !Number.isFinite(amount) || amount < 0) {
      showNotice("Enter a quotation title and a valid amount.");
      return;
    }

    const customerEstimateAmount = selectedLead.source === "package"
      ? Number(revisionBaseQuote?.customerEstimateAmount ?? selectedLead.amount ?? 0)
      : null;
    const previousQuotationAmount = revisionBaseQuote && !revisionBaseQuote.isCustomerEstimate
      ? Number(revisionBaseQuote.amount)
      : null;
    const differsFromEstimate = customerEstimateAmount !== null && Math.abs(amount - customerEstimateAmount) > 0.009;
    const differsFromPrevious = previousQuotationAmount !== null && Math.abs(amount - previousQuotationAmount) > 0.009;
    const priceWasAdjusted = differsFromEstimate || differsFromPrevious;

    if (revisionBaseQuote && !quoteForm.revisionReason.trim()) {
      showNotice("Describe why the customer requested this quotation revision.");
      return;
    }
    if (priceWasAdjusted && !quoteForm.adjustmentReason.trim()) {
      showNotice("Enter a reason for the price difference before saving this quotation.");
      return;
    }

    setQuoteBusy(true);
    const quotationNo = `MDSQ-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const revisionNumber = revisionBaseQuote
      ? (revisionBaseQuote.isCustomerEstimate ? 1 : Number(revisionBaseQuote.revisionNumber || 1) + 1)
      : 1;
    const quote = {
      quotationNo,
      title: quoteForm.title.trim(),
      amount,
      description: quoteForm.description.trim(),
      validity: quoteForm.validity.trim(),
      notes: quoteForm.notes.trim(),
      customerEstimateAmount,
      previousQuotationAmount,
      amountDifferenceFromEstimate: customerEstimateAmount === null ? null : amount - customerEstimateAmount,
      adjustmentReason: quoteForm.adjustmentReason.trim(),
      revisionNumber,
      revisionGroupId: revisionBaseQuote?.revisionGroupId || revisionBaseQuote?.id || "",
      previousQuotationId: revisionBaseQuote && !revisionBaseQuote.isCustomerEstimate ? (revisionBaseQuote.id || "") : "",
      isRevision: Boolean(revisionBaseQuote),
      revisionSource: revisionBaseQuote?.isCustomerEstimate ? "customer_estimate" : revisionBaseQuote ? "issued_quotation" : "new_quotation",
      revisionReason: quoteForm.revisionReason.trim(),
      addedFeatures: packageSelection ? describePackageChanges(packageSelectionBase, packageSelection).added.join(", ") : quoteForm.addedFeatures.trim(),
      removedFeatures: packageSelection ? describePackageChanges(packageSelectionBase, packageSelection).removed.join(", ") : quoteForm.removedFeatures.trim(),
      ...(packageSelection ? { packageSelection: snapshotPackageSelection(packageSelection) } : {}),
      createdAt: new Date(),
      createdBy: adminUser.uid,
    };
    try {
      const quotationRef = doc(collection(db, selectedLead.collectionName, selectedLead.id, "quotation_history"));
      quote.revisionGroupId = quote.revisionGroupId || quotationRef.id;
      await setDoc(quotationRef, { ...quote, createdAt: serverTimestamp() });
      await updateLead({ status: "Quoted" });
      await downloadQuotationPdf(selectedLead, quote);
      setQuoteForm({ title: "", amount: "", description: "", validity: "", notes: "", revisionReason: "", addedFeatures: "", removedFeatures: "", adjustmentReason: "" });
      setRevisionBaseQuote(null);
      setPackageSelection(null);
      setPackageSelectionBase(null);
      setShowQuoteForm(false);
      showNotice(`${revisionBaseQuote ? `Revision ${revisionNumber}` : "Quotation"} ${quotationNo} saved. The PDF has been downloaded to your device.`);
    } catch (error) {
      console.error("Quotation creation or PDF generation failed", error);
      showNotice("The quotation was saved or generated with an error. Check the quotation history and try Download PDF again.");
    } finally {
      setQuoteBusy(false);
    }
  };

  const recordCustomerEmail = async (emailType, emailSubject, recipient) => {
    if (!selectedLead) return;
    try {
      await updateDoc(doc(db, selectedLead.collectionName, selectedLead.id), {
        lastCustomerEmailAt: serverTimestamp(),
        lastCustomerEmailType: emailType,
        lastCustomerEmailSubject: emailSubject,
        lastCustomerEmailTo: recipient,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      // Do not report an email failure when EmailJS already accepted the email.
      console.warn("Email sent, but the lead email activity could not be recorded.", error);
    }
  };

  const sendQuotationEmail = async (quote) => {
    if (!selectedLead) return;
    if (!selectedLead.email) {
      showNotice("Add a customer email address before sending the quotation.");
      return;
    }
    setEmailBusyKey(`quote:${quote.id}`);
    try {
      const customerEstimateValue = quote.customerEstimateAmount !== null && quote.customerEstimateAmount !== undefined
        ? Number(quote.customerEstimateAmount)
        : selectedLead.source === "package" && selectedLead.amount !== undefined
          ? Number(selectedLead.amount)
          : null;
      const previousQuotationValue = quote.previousQuotationAmount !== null && quote.previousQuotationAmount !== undefined
        ? Number(quote.previousQuotationAmount)
        : null;
      const comparisonValue = previousQuotationValue !== null ? previousQuotationValue : customerEstimateValue;
      const amountDifference = comparisonValue === null ? null : Number(quote.amount || 0) - comparisonValue;
      const packageSnapshot = quote.packageSelection || null;
      const addedFeaturesText = String(quote.addedFeatures || "");
      const removedFeaturesText = String(quote.removedFeatures || "");
      const adjustmentReasonText = String(quote.adjustmentReason || "");
      const revisionReasonText = String(quote.revisionReason || "");

      await sendMdsEmail(EMAILJS_TEMPLATE_IDS.customerCommunication, {
        to_email: selectedLead.email,
        reply_to: "mdstechservices.info@gmail.com",
        email_subject: `Your MDS quotation ${quote.quotationNo || ""}${quote.isRevision ? ` — Revision ${quote.revisionNumber || 2}` : ""}`.trim(),
        customer_name: selectedLead.name,
        is_acknowledgement: false,
        is_quotation: true,
        is_follow_up: false,
        inquiry_type: selectedLead.source === "contact" ? "Contact inquiry" : "Quotation request",
        inquiry_title: quote.title || "Project quotation",
        quotation_no: quote.quotationNo || "MDS quotation",
        quotation_title: quote.title || "Project quotation",
        quotation_amount: money(quote.amount),
        quotation_version_label: quote.isRevision ? `Revision ${quote.revisionNumber || 2}` : "Initial quotation",
        quotation_date: dateLabel(quote.createdAt || new Date()),
        is_revision: Boolean(quote.isRevision),
        has_customer_estimate: customerEstimateValue !== null && Number.isFinite(customerEstimateValue),
        customer_estimate_amount: customerEstimateValue !== null && Number.isFinite(customerEstimateValue) ? money(customerEstimateValue) : "",
        has_previous_quotation: previousQuotationValue !== null && Number.isFinite(previousQuotationValue),
        previous_quotation_amount: previousQuotationValue !== null && Number.isFinite(previousQuotationValue) ? money(previousQuotationValue) : "",
        has_price_comparison: comparisonValue !== null && Number.isFinite(comparisonValue),
        comparison_amount_label: previousQuotationValue !== null ? "Previous MDS quotation" : "Customer's original estimate",
        has_price_change: amountDifference !== null && Math.abs(amountDifference) > 0.009,
        price_change_direction: amountDifference === null || Math.abs(amountDifference) <= 0.009 ? "No change" : amountDifference > 0 ? "Increase" : "Reduction",
        price_change_amount: amountDifference === null ? "" : money(Math.abs(amountDifference)),
        has_adjustment_reason: Boolean(adjustmentReasonText),
        adjustment_reason: adjustmentReasonText,
        has_revision_reason: Boolean(revisionReasonText),
        revision_reason: revisionReasonText,
        has_added_features: Boolean(addedFeaturesText),
        added_features: addedFeaturesText,
        has_removed_features: Boolean(removedFeaturesText),
        removed_features: removedFeaturesText,
        has_package_details: Boolean(packageSnapshot),
        package_project_type: packageSnapshot?.projectLabel || quote.title || "Project quotation",
        selected_features: (packageSnapshot?.selectedFeatures || []).map((item) => item.label).join(", ") || "None specified",
        project_scale: packageSnapshot?.scaleLabel || "Not specified",
        target_timeline: packageSnapshot?.timelineLabel || "Not specified",
        selected_addons: (packageSnapshot?.selectedAddons || []).map((item) => item.label).join(", ") || "None",
        description: quote.description || "Scope to be confirmed.",
        validity: quote.validity || "As stated in the proposal",
        notes: quote.notes || "No additional notes.",
        has_notes: Boolean(String(quote.notes || "").trim()),
      });
      await recordCustomerEmail("quotation", `Your MDS quotation ${quote.quotationNo || ""}`.trim(), selectedLead.email);
      showNotice(`Quotation details emailed to ${selectedLead.email}. Download the PDF from quotation history if the customer requests a copy.`);
    } catch (error) {
      console.error("Quotation email failed:", error);
      showNotice(error?.text || error?.message || "Could not email this quotation. Check the EmailJS customer communication template.");
    } finally {
      setEmailBusyKey("");
    }
  };

  const sendFollowUpEmail = async (followUp) => {
    if (!selectedLead) return;
    if (!selectedLead.email) {
      showNotice("Add a customer email address before sending a follow-up.");
      return;
    }
    setEmailBusyKey(`followup:${followUp.id}`);
    try {
      await sendMdsEmail(EMAILJS_TEMPLATE_IDS.customerCommunication, {
        to_email: selectedLead.email,
        reply_to: "mdstechservices.info@gmail.com",
        email_subject: "Following up on your inquiry with MDS",
        customer_name: selectedLead.name,
        is_acknowledgement: false,
        is_quotation: false,
        is_follow_up: true,
        inquiry_type: selectedLead.source === "contact" ? "Contact inquiry" : "Quotation request",
        inquiry_title: selectedLead.title || "your inquiry",
        follow_up_title: followUp.title || "Following up on your inquiry",
        follow_up_date: dateLabel(followUp.dueAt, true),
      });
      await recordCustomerEmail("follow-up", followUp.title || "Customer follow-up", selectedLead.email);
      showNotice(`Follow-up email sent to ${selectedLead.email}.`);
    } catch (error) {
      console.error("Follow-up email failed:", error);
      showNotice(error?.text || error?.message || "Could not send the follow-up email. Check the EmailJS customer communication template.");
    } finally {
      setEmailBusyKey("");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/secretlogin", { replace: true });
    } catch (error) {
      showNotice("Could not sign out. Please try again.");
    }
  };

  const selectLead = (lead) => {
    setSelectedKey(`${lead.source}:${lead.id}`);
    setMobileDetailOpen(true);
    setActiveTab("leads");
  };

  if (checkingAdmin) {
    return <main id="main-content" tabIndex="-1" className="admin-shell admin-centered"><span className="admin-spinner" /> Verifying administrator access…</main>;
  }
  if (!adminUser) {
    return <main id="main-content" tabIndex="-1" className="admin-shell admin-centered">{authError || "Redirecting to administrator sign in…"}</main>;
  }

  return (
    <main id="main-content" tabIndex="-1" className="admin-shell">
      <Helmet>
        <title>MDS Lead Management | Private Administration</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <header className="admin-header">
        <div className="admin-header-brand">
          <div className="admin-header-logo">MDS</div>
          <div><strong>Lead Management</strong><span>PRIVATE ADMINISTRATION</span></div>
        </div>
        <div className="admin-header-actions">
          <span className="admin-session-user">{adminUser.email}</span>
          <button className="admin-outline-button" type="button" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <div className="admin-workspace">
        <aside className="admin-sidebar">
          <p className="admin-side-label">WORKSPACE</p>
          <button type="button" className={`admin-side-link ${activeTab === "overview" ? "active" : ""}`} onClick={() => setActiveTab("overview")}><span>▦</span> Overview</button>
          <button type="button" className={`admin-side-link ${activeTab === "leads" ? "active" : ""}`} onClick={() => setActiveTab("leads")}><span>◫</span> Leads <b>{allLeads.length}</b></button>
          <button type="button" className={`admin-side-link ${activeTab === "followups" ? "active" : ""}`} onClick={() => setActiveTab("followups")}><span>◷</span> Follow-ups <b>{dueFollowUps}</b></button>
          <button type="button" className={`admin-side-link ${activeTab === "faqs" ? "active" : ""}`} onClick={() => setActiveTab("faqs")}><span>?</span> FAQ & Knowledge</button>
          <button type="button" className={`admin-side-link ${activeTab === "testimonials" ? "active" : ""}`} onClick={() => setActiveTab("testimonials")}><span>★</span> Testimonials</button>
          <button type="button" className={`admin-side-link ${activeTab === "liveProjects" ? "active" : ""}`} onClick={() => setActiveTab("liveProjects")}><span>↗</span> Live Projects</button>
          <button type="button" className={`admin-side-link ${activeTab === "caseStudies" ? "active" : ""}`} onClick={() => setActiveTab("caseStudies")}><span>▣</span> Portfolio Case Studies</button>
          <div className="admin-sidebar-divider" />
          <p className="admin-side-label">LEAD STATUS</p>
          {LEAD_STATUSES.map((status) => <button key={status} type="button" className="admin-status-link" onClick={() => { setStatusFilter(status); setActiveTab("leads"); }}><span className={`admin-status-dot ${STATUS_CLASS[status]}`} />{status}<b>{statusCounts[status] || 0}</b></button>)}
          <div className="admin-sidebar-bottom"><span className="admin-online-dot" /> Firestore live connection</div>
        </aside>

        <section className="admin-main-content">
          {notice && <div className="admin-toast" role="status">{notice}</div>}
          {loadError && <div className="admin-alert admin-alert-error">{loadError}</div>}
          {activeTab === "overview" && (
            <>
              <div className="admin-page-heading"><div><p className="admin-eyebrow">BUSINESS PIPELINE</p><h1>Overview</h1><p>Monitor incoming inquiries and keep customer conversations moving.</p></div><button type="button" className="admin-primary-button" onClick={() => setActiveTab("leads")}>View all leads <span>→</span></button></div>
              <div className="admin-metrics-grid">
                <div className="admin-metric-card"><span>Total leads</span><strong>{allLeads.length}</strong><small>All customer inquiries</small></div>
                <div className="admin-metric-card"><span>New leads</span><strong>{statusCounts.New || 0}</strong><small>Awaiting first contact</small></div>
                <div className="admin-metric-card"><span>Follow-ups due</span><strong>{dueFollowUps}</strong><small>Scheduled for now or earlier</small></div>
                <div className="admin-metric-card"><span>Won value</span><strong>{money(totalQuoted)}</strong><small>Estimated value of won package leads</small></div>
              </div>
              <div className="admin-content-panel">
                <div className="admin-panel-heading"><div><h2>Recent leads</h2><p>Latest customer inquiries and quotation requests.</p></div><button className="admin-text-button" type="button" onClick={() => setActiveTab("leads")}>See all →</button></div>
                <LeadTable leads={allLeads.slice(0, 7)} loading={loadingLeads} onSelect={selectLead} />
              </div>
              <div className="admin-overview-bottom">
                <div className="admin-content-panel"><div className="admin-panel-heading"><div><h2>Pipeline by status</h2><p>Current distribution of all leads.</p></div></div><div className="admin-pipeline-list">{LEAD_STATUSES.map((status) => <div key={status} className="admin-pipeline-row"><span className={`admin-status-dot ${STATUS_CLASS[status]}`} /><span>{status}</span><div className="admin-pipeline-track"><i style={{ width: `${allLeads.length ? (statusCounts[status] / allLeads.length) * 100 : 0}%` }} /></div><b>{statusCounts[status] || 0}</b></div>)}</div></div>
                <div className="admin-content-panel admin-quick-panel"><div className="admin-panel-heading"><div><h2>Workspace tools</h2><p>Keep the lead pipeline up to date.</p></div></div><button type="button" onClick={() => setActiveTab("leads")}>Search customer records <span>→</span></button><button type="button" onClick={() => { setActiveTab("leads"); setStatusFilter("New"); }}>Review new inquiries <span>→</span></button><button type="button" onClick={() => setActiveTab("followups")}>Open follow-up reminders <span>→</span></button><button type="button" onClick={() => exportLeadsCsv(visibleLeads)}>Export current lead view <span>↓</span></button></div>
              </div>
            </>
          )}

          {activeTab === "leads" && (
            <div className={`admin-leads-layout ${mobileDetailOpen && selectedLead ? "detail-open" : ""}`}>
              <section className="admin-list-column">
                <div className="admin-page-heading admin-page-heading-compact"><div><p className="admin-eyebrow">CUSTOMER RELATIONSHIPS</p><h1>Leads</h1><p>Manage customer inquiries, quotation requests, and sales progress.</p></div><button type="button" className="admin-outline-button" onClick={() => exportLeadsCsv(visibleLeads)}>↓ Export CSV</button></div>
                <div className="admin-filter-bar">
                  <div className="admin-search-box"><span>⌕</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, company, project…" aria-label="Search leads" /></div>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option>All statuses</option>{LEAD_STATUSES.map((status) => <option key={status}>{status}</option>)}</select>
                  <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by lead type"><option>All types</option><option>Contact inquiries</option><option>Quotation requests</option></select>
                </div>
                <div className="admin-content-panel admin-lead-table-panel"><div className="admin-panel-heading"><div><h2>All leads <span className="admin-count-pill">{visibleLeads.length}</span></h2><p>Newest inquiries appear first.</p></div></div><LeadTable leads={visibleLeads} loading={loadingLeads} onSelect={selectLead} selectedKey={selectedKey} /></div>
              </section>
              <section className={`admin-detail-column ${selectedLead ? "has-selection" : ""}`}>
                {selectedLead ? (
                  <LeadDetail
                    lead={selectedLead}
                    adminUser={adminUser}
                    profileForm={profileForm}
                    setProfileForm={setProfileForm}
                    profileBusy={profileBusy}
                    saveProfile={saveProfile}
                    notes={notes}
                    noteText={noteText}
                    setNoteText={setNoteText}
                    noteBusy={noteBusy}
                    addInternalNote={addInternalNote}
                    followUps={followUps}
                    followUpTitle={followUpTitle}
                    setFollowUpTitle={setFollowUpTitle}
                    followUpAt={followUpAt}
                    setFollowUpAt={setFollowUpAt}
                    followUpBusy={followUpBusy}
                    addFollowUp={addFollowUp}
                    toggleFollowUp={toggleFollowUp}
                    quotes={quotes}
                    estimateChunks={estimateChunks}
                    estimateArchiveLoading={estimateArchiveLoading}
                    downloadCustomerEstimate={handleDownloadCustomerEstimate}
                    showQuoteForm={showQuoteForm}
                    setShowQuoteForm={setShowQuoteForm}
                    quoteForm={quoteForm}
                    setQuoteForm={setQuoteForm}
                    quoteBusy={quoteBusy}
                    createQuotation={createQuotation}
                    revisionBaseQuote={revisionBaseQuote}
                    packageSelection={packageSelection}
                    setPackageSelection={setPackageSelection}
                    packageSelectionBase={packageSelectionBase}
                    startNewQuotation={resetQuoteForm}
                    startCustomerEstimateRevision={startCustomerEstimateRevision}
                    startQuotationRevision={startQuotationRevision}
                    sendQuotationEmail={sendQuotationEmail}
                    sendFollowUpEmail={sendFollowUpEmail}
                    emailBusyKey={emailBusyKey}
                    showNotice={showNotice}
                    onStatusChange={(status) => updateLead({ status })}
                    onCloseMobile={() => setMobileDetailOpen(false)}
                  />
                ) : <div className="admin-empty-detail"><div className="admin-empty-icon">◫</div><h2>Select a lead</h2><p>Choose a customer record to view details, add notes, schedule follow-ups, and manage quotations.</p></div>}
              </section>
            </div>
          )}

          {activeTab === "followups" && (
            <>
              <div className="admin-page-heading"><div><p className="admin-eyebrow">CUSTOMER ENGAGEMENT</p><h1>Follow-ups</h1><p>Review upcoming and overdue reminders across your customer records.</p></div><button className="admin-outline-button" type="button" onClick={() => { setActiveTab("leads"); setStatusFilter("All statuses"); }}>Open lead records</button></div>
              <div className="admin-content-panel"><div className="admin-panel-heading"><div><h2>Scheduled reminders</h2><p>Open a lead to complete or manage its reminder.</p></div></div>
                {loadingLeads ? <div className="admin-table-empty">Loading reminders…</div> : <div className="admin-followup-overview">{allLeads.filter((lead) => lead.nextFollowUpAt && lead.nextFollowUpCompleted !== true).sort((a, b) => (getDate(a.nextFollowUpAt)?.getTime() || 0) - (getDate(b.nextFollowUpAt)?.getTime() || 0)).map((lead) => { const date = getDate(lead.nextFollowUpAt); const overdue = date && date.getTime() < Date.now(); return <button type="button" key={`${lead.source}:${lead.id}`} className="admin-followup-overview-row" onClick={() => selectLead(lead)}><span className={`admin-followup-date ${overdue ? "overdue" : ""}`}>{dateLabel(lead.nextFollowUpAt, true)}</span><span className="admin-followup-customer"><strong>{lead.name}</strong><small>{lead.title} · {lead.email}</small></span><span className={`admin-overdue-tag ${overdue ? "visible" : ""}`}>{overdue ? "OVERDUE" : "SCHEDULED"}</span><span>→</span></button>; })}{allLeads.filter((lead) => lead.nextFollowUpAt && lead.nextFollowUpCompleted !== true).length === 0 && <div className="admin-table-empty">No pending reminders. Schedule a follow-up from any lead record.</div>}</div>}
              </div>
            </>
          )}

          {activeTab === "faqs" && <AdminFaqManager adminUser={adminUser} showNotice={showNotice} />}
          {activeTab === "testimonials" && <AdminTestimonials adminUser={adminUser} showNotice={showNotice} />}
          {activeTab === "liveProjects" && <AdminLiveProjects adminUser={adminUser} showNotice={showNotice} />}
          {activeTab === "caseStudies" && <AdminCaseStudies adminUser={adminUser} showNotice={showNotice} />}
        </section>
      </div>
      <footer className="admin-footer"><span>MDS LEAD MANAGEMENT SYSTEM</span><span>Private workspace · Authorized administrators only</span></footer>
    </main>
  );
}

function LeadTable({ leads, loading, onSelect, selectedKey }) {
  if (loading) return <div className="admin-table-empty"><span className="admin-spinner" /> Loading lead records…</div>;
  if (!leads.length) return <div className="admin-table-empty"><div className="admin-empty-icon">⌕</div><strong>No leads found</strong><span>Try changing your search or filters.</span></div>;
  return (
    <div className="admin-table-scroll">
      <table className="admin-lead-table">
        <thead><tr><th>Customer</th><th>Inquiry / project</th><th>Type</th><th>Status</th><th>Received</th></tr></thead>
        <tbody>{leads.map((lead) => <tr key={`${lead.source}:${lead.id}`} className={selectedKey === `${lead.source}:${lead.id}` ? "selected" : ""} onClick={() => onSelect(lead)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(lead); } }}>
          <td><strong>{lead.name}</strong><small>{lead.company || lead.email}</small></td>
          <td><strong>{lead.title}</strong><small>{lead.source === "package" && lead.amount != null ? money(lead.amount) : (lead.message || "Customer inquiry")}</small></td>
          <td><span className={`admin-source-pill ${lead.source}`}>{lead.source === "contact" ? "Contact" : "Quote request"}</span></td>
          <td><span className={`admin-status-pill ${STATUS_CLASS[lead.status] || "new"}`}>{lead.status}</span></td>
          <td className="admin-date-cell">{dateLabel(lead.createdAt)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  );
}

function LeadDetail(props) {
  const {
    lead, profileForm, setProfileForm, profileBusy, saveProfile, notes, noteText, setNoteText,
    noteBusy, addInternalNote, followUps, followUpTitle, setFollowUpTitle, followUpAt,
    setFollowUpAt, followUpBusy, addFollowUp, toggleFollowUp, quotes, estimateChunks,
    estimateArchiveLoading, downloadCustomerEstimate, showQuoteForm, setShowQuoteForm, quoteForm, setQuoteForm, quoteBusy, createQuotation,
    revisionBaseQuote, packageSelection, setPackageSelection, packageSelectionBase, startNewQuotation, startCustomerEstimateRevision, startQuotationRevision,
    sendQuotationEmail, sendFollowUpEmail, emailBusyKey, showNotice, onStatusChange, onCloseMobile,
  } = props;
  const packagePricing = packageSelection ? calculatePackagePricing(packageSelection) : null;
  const originalEstimateAmount = lead.source === "package"
    ? Number(revisionBaseQuote?.customerEstimateAmount ?? lead.amount ?? 0)
    : null;
  const enteredQuotationAmount = packagePricing
    ? packagePricing.total
    : quoteForm.amount === "" ? null : Number(quoteForm.amount);
  const amountDifference = originalEstimateAmount === null || enteredQuotationAmount === null
    ? null
    : enteredQuotationAmount - originalEstimateAmount;
  const previousQuotationAmount = revisionBaseQuote ? Number(revisionBaseQuote.amount) : null;
  const amountDiffersFromPrevious = previousQuotationAmount !== null && enteredQuotationAmount !== null
    && Math.abs(enteredQuotationAmount - previousQuotationAmount) > 0.009;
  const amountDiffersFromEstimate = amountDifference !== null && Math.abs(amountDifference) > 0.009;
  const priceAdjustmentNeeded = amountDiffersFromEstimate || amountDiffersFromPrevious;
  const packageProject = packageSelection ? PROJECT_TYPES.find((item) => item.id === packageSelection.projectId) : null;
  const packageFeatureGroups = (packageProject ? (FEATURES[packageProject.id] || []) : []).reduce((groups, feature) => {
    const group = feature.group || "Other features";
    if (!groups[group]) groups[group] = [];
    groups[group].push(feature);
    return groups;
  }, {});
  const packageChanges = packageSelection ? describePackageChanges(packageSelectionBase, packageSelection) : { added: [], removed: [] };
  const latestQuotation = quotes[0] || null;

  return (
    <div className="admin-detail-card">
      <div className="admin-detail-top"><button className="admin-mobile-back" type="button" onClick={onCloseMobile}>← Back to leads</button><span className="admin-eyebrow">LEAD RECORD</span><span className="admin-record-id">{lead.id.slice(0, 10).toUpperCase()}</span></div>
      <div className="admin-detail-title-row"><div><h2>{lead.name}</h2><p>{lead.company || lead.email}</p></div><select className={`admin-status-select ${STATUS_CLASS[lead.status] || "new"}`} value={lead.status} onChange={(event) => onStatusChange(event.target.value)} aria-label="Lead status">{LEAD_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></div>
      <div className="admin-detail-meta"><span>{lead.source === "contact" ? "CONTACT INQUIRY" : "QUOTATION REQUEST"}</span><span>RECEIVED {dateLabel(lead.createdAt).toUpperCase()}</span></div>

      <section className="admin-detail-section"><div className="admin-section-title"><h3>Customer record</h3><span>Editable details</span></div>
        <form className="admin-profile-form" onSubmit={saveProfile}>
          <label>Customer name<input value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} required maxLength={100} /></label>
          <label>Email address<input type="email" value={profileForm.email} onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })} required maxLength={254} /></label>
          <label>Company / organization<input value={profileForm.company} onChange={(event) => setProfileForm({ ...profileForm, company: event.target.value })} maxLength={150} /></label>
          <label>Phone number<input value={profileForm.phone} onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })} maxLength={40} placeholder="Not provided" /></label>
          <button className="admin-outline-button admin-small-button" type="submit" disabled={profileBusy}>{profileBusy ? "Saving…" : "Save customer details"}</button>
        </form>
        {lead.lastCustomerEmailAt && <p className="admin-email-activity">Last customer email: {lead.lastCustomerEmailType || "Email"} · {dateLabel(lead.lastCustomerEmailAt, true)} · {lead.lastCustomerEmailTo || lead.email}</p>}
      </section>

      <section className="admin-detail-section"><div className="admin-section-title"><h3>Inquiry details</h3><span>Original submission</span></div>
        <div className="admin-inquiry-info"><div><small>SUBJECT / PROJECT</small><strong>{lead.title}</strong></div>{lead.source === "package" && <div><small>ESTIMATED PACKAGE TOTAL</small><strong>{money(lead.amount)}</strong></div>}{lead.source === "package" && <><div><small>PROJECT SCALE</small><strong>{lead.scale || "—"}</strong></div><div><small>TARGET TIMELINE</small><strong>{lead.timeline || "—"}</strong></div><div><small>FEATURES</small><p>{lead.features || "—"}</p></div><div><small>ADD-ONS</small><p>{lead.addons || "None"}</p></div></>}<div><small>CUSTOMER MESSAGE</small><p className="admin-message-text">{lead.message || "No message provided."}</p></div></div>
      </section>

      <section className="admin-detail-section"><div className="admin-section-title"><h3>Follow-up reminders</h3><span>{followUps.filter((item) => !item.completed).length} pending</span></div>
        <form className="admin-followup-form" onSubmit={addFollowUp}><input aria-label="Reminder title" value={followUpTitle} onChange={(event) => setFollowUpTitle(event.target.value)} maxLength={120} placeholder="Reminder title" /><input aria-label="Follow-up date and time" type="datetime-local" value={followUpAt} onChange={(event) => setFollowUpAt(event.target.value)} required /><button type="submit" className="admin-primary-button admin-small-button" disabled={followUpBusy || !followUpAt}>{followUpBusy ? "Adding…" : "Add reminder"}</button></form>
        {followUps.length > 0 ? <div className="admin-reminder-list">{followUps.map((item) => <div key={item.id} className={`admin-reminder-item ${item.completed ? "completed" : ""}`}><button type="button" className="admin-reminder-check" onClick={() => toggleFollowUp(item)} aria-label={item.completed ? "Reopen reminder" : "Complete reminder"}>{item.completed ? "✓" : ""}</button><div><strong>{item.title}</strong><small>{dateLabel(item.dueAt, true)} {getDate(item.dueAt)?.getTime() < Date.now() && !item.completed ? "· OVERDUE" : ""}</small></div>{!item.completed && <button type="button" className="admin-email-action" onClick={() => sendFollowUpEmail(item)} disabled={emailBusyKey === `followup:${item.id}`}>{emailBusyKey === `followup:${item.id}` ? "Sending…" : "Email customer"}</button>}<span>{item.completed ? "DONE" : "OPEN"}</span></div>)}</div> : <p className="admin-empty-inline">No reminders scheduled for this lead.</p>}
        <p className="admin-form-footnote">Reminder emails are sent when you click “Email customer”; reminders do not send automatically at the scheduled time.</p>
      </section>

      <section className="admin-detail-section"><div className="admin-section-title"><h3>Internal notes</h3><span>Private to administrators</span></div>
        <form className="admin-note-form" onSubmit={addInternalNote}><textarea value={noteText} onChange={(event) => setNoteText(event.target.value)} rows={3} maxLength={4000} placeholder="Record call summaries, customer preferences, next steps, or other internal information…" /><div><small>{noteText.length}/4,000</small><button type="submit" className="admin-outline-button admin-small-button" disabled={noteBusy || !noteText.trim()}>{noteBusy ? "Saving…" : "Add internal note"}</button></div></form>
        <div className="admin-note-list">{notes.length ? notes.map((note) => <article key={note.id} className="admin-note-item"><p>{note.body}</p><small>{dateLabel(note.createdAt, true)}{note.authorEmail ? ` · ${note.authorEmail}` : ""}</small></article>) : <p className="admin-empty-inline">No internal notes yet.</p>}</div>
      </section>

      {lead.source === "package" && <section className="admin-detail-section admin-customer-estimate-section">
        <div className="admin-section-title"><div><h3>Customer-generated estimate PDF</h3><span>Private copy · administrators only</span></div>
          <button type="button" className="admin-outline-button admin-small-button" onClick={downloadCustomerEstimate} disabled={estimateArchiveLoading || !estimateChunks.length}>
            {estimateArchiveLoading ? "Loading PDF…" : estimateChunks.length ? "Download customer PDF" : "No PDF archived"}
          </button>
        </div>
        <p className="admin-form-footnote">{estimateChunks.length ? `A private copy of ${estimateChunks[0].fileName || "the customer's estimate"} is saved with this lead.` : lead.pdfExported ? "The customer selected PDF export, but an archive copy is not available. You may ask them to export and submit the estimate again." : "The customer did not choose to generate a PDF for this request."}</p>
      </section>}

      <section className="admin-detail-section admin-quotation-section">
        <div className="admin-section-title">
          <div><h3>Quotation history</h3><span>{quotes.length} saved quotation{quotes.length === 1 ? "" : "s"} · previous versions are preserved</span></div>
          {showQuoteForm ? (
            <button type="button" className="admin-text-button" onClick={() => { setShowQuoteForm(false); }}>Cancel</button>
          ) : (
            <button
              type="button"
              className="admin-text-button"
              onClick={() => {
                if (latestQuotation) startQuotationRevision(latestQuotation);
                else if (lead.source === "package") startCustomerEstimateRevision();
                else startNewQuotation();
              }}
            >
              {latestQuotation ? "+ Revise latest quotation" : lead.source === "package" ? "+ Revise customer quotation" : "+ Create quotation"}
            </button>
          )}
        </div>

        {showQuoteForm && <form className="admin-quote-form" onSubmit={createQuotation}>
          <div className="admin-quote-form-heading">
            <strong>{revisionBaseQuote?.isCustomerEstimate
              ? "Revise the customer's submitted quotation"
              : revisionBaseQuote
                ? `Create revision ${Number(revisionBaseQuote.revisionNumber || 1) + 1}`
                : "Create initial quotation"}</strong>
            <span>{revisionBaseQuote?.isCustomerEstimate
              ? "This starts directly from the customer's original package submission. You do not need to create a separate quotation first. The original submission will remain unchanged."
              : revisionBaseQuote
                ? `Based on ${revisionBaseQuote.quotationNo || "the latest issued quotation"}. Previous versions will remain in history.`
                : "The customer's submitted estimate is used as the starting amount when available."}</span>
          </div>

          {lead.source === "package" && revisionBaseQuote?.isCustomerEstimate && <div className="admin-customer-original-selections">
            <strong>Customer's original selections</strong>
            <span><b>Project:</b> {lead.projectType || lead.title || "Not specified"}</span>
            <span><b>Features:</b> {lead.features || "None specified"}</span>
            <span><b>Scale:</b> {lead.scale || "Not specified"}</span>
            <span><b>Timeline:</b> {lead.timeline || "Not specified"}</span>
            <span><b>Add-ons:</b> {lead.addons || "None"}</span>
          </div>}

          {lead.source === "package" && <div className="admin-quote-comparison-card">
            <div><small>ORIGINAL CUSTOMER ESTIMATE</small><strong>{money(originalEstimateAmount)}</strong></div>
            {revisionBaseQuote && !revisionBaseQuote.isCustomerEstimate && <div><small>PREVIOUS ISSUED QUOTATION</small><strong>{money(previousQuotationAmount)}</strong></div>}
            <div><small>{revisionBaseQuote ? "REVISED QUOTATION AMOUNT" : "ISSUED QUOTATION AMOUNT"}</small><strong>{enteredQuotationAmount === null || !Number.isFinite(enteredQuotationAmount) ? "Enter an amount" : money(enteredQuotationAmount)}</strong></div>
            {amountDifference !== null && <p className={amountDiffersFromEstimate ? "is-adjusted" : "is-matched"}>{amountDiffersFromEstimate ? `${amountDifference > 0 ? "Increase" : "Reduction"} of ${money(Math.abs(amountDifference))} compared with the customer's original estimate.` : "The quotation matches the customer's original estimate."}</p>}
          </div>}

          <label>Quotation title<input value={quoteForm.title} onChange={(event) => setQuoteForm({ ...quoteForm, title: event.target.value })} required maxLength={150} placeholder="e.g. Business Website Development" /></label>
          {packageSelection && packagePricing ? (
            <div className="admin-package-revision-configurator">
              <div className="admin-package-revision-heading">
                <strong>Revise the customer's actual package selections</strong>
                <span>Options below are loaded from the exact project type selected by the customer. Changes recalculate the quotation automatically.</span>
              </div>
              <div className="admin-package-config-field">
                <label>Project type</label>
                <input value={packageProject?.label || "Selected project"} readOnly />
              </div>
              <details className="admin-package-option-dropdown">
                <summary>Features <span>{packageSelection.selectedFeatureIds.length} selected · {money(packagePricing.featureTotal)}</span></summary>
                {Object.entries(packageFeatureGroups).map(([groupName, groupFeatures]) => (
                  <div className="admin-package-option-group" key={groupName}>
                    <strong>{groupName}</strong>
                    {groupFeatures.map((feature) => {
                      const checked = packageSelection.selectedFeatureIds.includes(feature.id);
                      const included = Number(feature.cost || 0) === 0;
                      return <label className="admin-package-option" key={feature.id}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={included}
                          onChange={() => setPackageSelection((previous) => {
                            if (!previous) return previous;
                            const mutex = (MUTEX_GROUPS[previous.projectId] || []).find((items) => items.includes(feature.id)) || [];
                            const next = new Set(previous.selectedFeatureIds || []);
                            if (next.has(feature.id)) next.delete(feature.id);
                            else {
                              mutex.forEach((id) => next.delete(id));
                              next.add(feature.id);
                            }
                            return { ...previous, selectedFeatureIds: [...next] };
                          })}
                        />
                        <span className="admin-package-option-copy"><b>{feature.label}</b><small>{feature.desc}</small></span>
                        <strong>{included ? "Included" : money(feature.cost)}</strong>
                      </label>;
                    })}
                  </div>
                ))}
              </details>
              <details className="admin-package-option-dropdown">
                <summary>Add-ons <span>{packageSelection.selectedAddonIds.length} selected · {money(packagePricing.addonsTotal)}</span></summary>
                <div className="admin-package-option-group">
                  {ADDONS.map((addon) => <label className="admin-package-option" key={addon.id}>
                    <input type="checkbox" checked={packageSelection.selectedAddonIds.includes(addon.id)} onChange={() => setPackageSelection((previous) => {
                      if (!previous) return previous;
                      const next = new Set(previous.selectedAddonIds || []);
                      if (next.has(addon.id)) next.delete(addon.id); else next.add(addon.id);
                      return { ...previous, selectedAddonIds: [...next] };
                    })} />
                    <span className="admin-package-option-copy"><b>{addon.label}</b><small>{addon.desc}</small></span>
                    <strong>{money(addon.cost)}</strong>
                  </label>)}
                </div>
              </details>
              <div className="admin-package-select-grid">
                <label>Project scale<select value={packageSelection.scaleId} onChange={(event) => setPackageSelection((previous) => ({ ...previous, scaleId: event.target.value }))}>{SCALES.map((item) => <option key={item.id} value={item.id}>{item.label} — {item.sub}{item.add ? ` (+${money(item.add)})` : " (Included)"}</option>)}</select></label>
                <label>Target timeline<select value={packageSelection.timelineId} onChange={(event) => setPackageSelection((previous) => ({ ...previous, timelineId: event.target.value }))}>{TIMELINES.map((item) => <option key={item.id} value={item.id}>{item.label} — {item.weeks}{item.add ? ` (+${money(item.add)})` : " (Included)"}</option>)}</select></label>
              </div>
              <label className="admin-package-adjustment-field">Additional price adjustment (optional)
                <input type="number" step="0.01" value={packageSelection.manualAdjustment} onChange={(event) => setPackageSelection((previous) => ({ ...previous, manualAdjustment: Number(event.target.value || 0) }))} />
                <small>Use a negative amount for a discount or a positive amount for an additional negotiated charge. A reason is required when the final total differs from the customer's original estimate.</small>
              </label>
              <div className="admin-package-pricing-breakdown">
                <div><span>Base package</span><b>{money(packagePricing.basePrice)}</b></div>
                <div><span>Selected paid features</span><b>{money(packagePricing.featureTotal)}</b></div>
                <div><span>Project scale</span><b>{money(packagePricing.scale.add)}</b></div>
                <div><span>Timeline</span><b>{money(packagePricing.timeline.add)}</b></div>
                <div><span>Add-ons</span><b>{money(packagePricing.addonsTotal)}</b></div>
                <div><span>Additional adjustment</span><b>{packagePricing.manualAdjustment < 0 ? `−${money(Math.abs(packagePricing.manualAdjustment))}` : money(packagePricing.manualAdjustment)}</b></div>
                <div className="admin-package-total"><span>Recalculated quotation</span><strong>{money(packagePricing.total)}</strong></div>
              </div>
              {revisionBaseQuote && <div className="admin-package-selection-diff">
                <strong>Changes from the previous selection</strong>
                <p><b>Added:</b> {packageChanges.added.length ? packageChanges.added.join(", ") : "None"}</p>
                <p><b>Removed:</b> {packageChanges.removed.length ? packageChanges.removed.join(", ") : "None"}</p>
              </div>}
            </div>
          ) : (
            <label>Quotation amount (PHP / Philippine peso)<input type="number" min="0" step="0.01" value={quoteForm.amount} onChange={(event) => setQuoteForm({ ...quoteForm, amount: event.target.value })} required placeholder="0.00" /></label>
          )}

          {priceAdjustmentNeeded && <div className="admin-quote-warning" role="status">
            <strong>Price adjustment detected</strong>
            <span>{amountDiffersFromEstimate ? `The amount differs from the original customer estimate by ${money(Math.abs(amountDifference))}.` : "The amount differs from the previous issued quotation."} Please record the reason before saving.</span>
          </div>}
          {priceAdjustmentNeeded && <label>Reason for price adjustment <span className="admin-required-label">Required</span><textarea rows={2} value={quoteForm.adjustmentReason} onChange={(event) => setQuoteForm({ ...quoteForm, adjustmentReason: event.target.value })} required maxLength={1500} placeholder="Explain the discount, added work, removed features, or pricing adjustment." /></label>}

          {revisionBaseQuote && <>
            <label>Why is the customer requesting this revision? <span className="admin-required-label">Required</span><textarea rows={2} value={quoteForm.revisionReason} onChange={(event) => setQuoteForm({ ...quoteForm, revisionReason: event.target.value })} required maxLength={1500} placeholder="Summarize the customer's requested changes." /></label>
            {packageSelection ? <p className="admin-form-footnote">Added and removed features are detected automatically from the project feature selectors above and saved in this revision's history.</p> : <>
              <label>Added features / scope (optional)<textarea rows={2} value={quoteForm.addedFeatures} onChange={(event) => setQuoteForm({ ...quoteForm, addedFeatures: event.target.value })} maxLength={2000} placeholder="List features or scope added in this revision." /></label>
              <label>Removed features / scope (optional)<textarea rows={2} value={quoteForm.removedFeatures} onChange={(event) => setQuoteForm({ ...quoteForm, removedFeatures: event.target.value })} maxLength={2000} placeholder="List features or scope removed in this revision." /></label>
            </>}
          </>}

          <label>Scope / description<textarea rows={3} value={quoteForm.description} onChange={(event) => setQuoteForm({ ...quoteForm, description: event.target.value })} maxLength={5000} placeholder="Describe the work covered by this quotation." /></label>
          <label>Validity (optional)<input value={quoteForm.validity} onChange={(event) => setQuoteForm({ ...quoteForm, validity: event.target.value })} maxLength={100} placeholder="e.g. Valid until [date]" /></label>
          <label>Additional notes (optional)<textarea rows={2} value={quoteForm.notes} onChange={(event) => setQuoteForm({ ...quoteForm, notes: event.target.value })} maxLength={2000} placeholder="Terms or notes to include in the PDF." /></label>
          <button type="submit" className="admin-primary-button" disabled={quoteBusy}>{quoteBusy
            ? "Preparing quotation…"
            : revisionBaseQuote?.isCustomerEstimate
              ? "Save revised customer quotation & download PDF"
              : revisionBaseQuote
                ? "Save revision & download PDF"
                : "Save quotation & download PDF"}</button>
          <p className="admin-form-footnote">{revisionBaseQuote?.isCustomerEstimate
            ? "This saves Revision 1 directly from the customer's submitted estimate. The customer's original selections and amount remain unchanged."
            : "Saving creates a new version; it never overwrites the customer's original estimate or a previously issued quotation."} The PDF is downloaded to your device. Email delivery remains a separate manual action.</p>
        </form>}

        {quotes.length ? <div className="admin-quote-history">{quotes.map((quote) => {
          const estimateAmount = quote.customerEstimateAmount != null
            ? Number(quote.customerEstimateAmount)
            : (lead.source === "package" ? Number(lead.amount || 0) : null);
          const difference = estimateAmount === null ? null : Number(quote.amount || 0) - estimateAmount;
          return <article key={quote.id} className="admin-quote-row">
            <div className="admin-quote-row-main">
              <strong>{quote.title}</strong>
              <small>{quote.quotationNo || "MDS quotation"} · {dateLabel(quote.createdAt)} · {quote.revisionSource === "customer_estimate" ? `Revision ${quote.revisionNumber || 1} · based on customer submission` : quote.isRevision ? `Revision ${quote.revisionNumber || 2}` : `Version ${quote.revisionNumber || 1}`}</small>
              {estimateAmount !== null && <small>Original estimate: {money(estimateAmount)} · {difference === null || Math.abs(difference) <= 0.009 ? "Matches estimate" : `${difference > 0 ? "+" : "−"}${money(Math.abs(difference))} vs. estimate`}</small>}
              {quote.revisionReason && <small>Change request: {quote.revisionReason}</small>}
              {quote.adjustmentReason && <small>Price adjustment: {quote.adjustmentReason}</small>}
            </div>
            <b>{money(quote.amount)}</b>
            {quote.id === latestQuotation?.id && (
              <button
                type="button"
                className="admin-revision-button"
                onClick={() => startQuotationRevision(quote)}
                aria-label={`Create a revision based on ${quote.quotationNo || "the latest quotation"}`}
              >
                Revise latest quotation
              </button>
            )}
            <button type="button" onClick={() => downloadQuotationPdf(lead, quote).catch((error) => { console.error("Quotation PDF download failed:", error); showNotice("Could not generate the quotation PDF. Please try again."); })} aria-label={`Download ${quote.quotationNo || "quotation"} PDF`}>Download PDF</button>
            <button type="button" className="admin-email-action" onClick={() => sendQuotationEmail(quote)} disabled={emailBusyKey === `quote:${quote.id}`}>{emailBusyKey === `quote:${quote.id}` ? "Sending…" : "Email quotation"}</button>
          </article>;
        })}</div> : <p className="admin-empty-inline">{lead.source === "package"
          ? `The customer already submitted an estimate of ${money(lead.amount)}. Use “Revise customer quotation” above to adjust that submission directly; you do not need to create a separate quotation first.`
          : "No quotations have been created for this customer."}</p>}
      </section>
    </div>
  );
}

export default AdminDashboard;
