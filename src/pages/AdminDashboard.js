import React, { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { getIdTokenResult, onAuthStateChanged, signOut } from "firebase/auth";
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
import { auth, db } from "../firebase/config";
import "./Admin.css";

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
  const cardHeight = 43;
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
  y = pdf.lastAutoTable.finalY + 12;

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
  const { pdf, fileName } = await createQuotationPdf(lead, quote);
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
  const [followUpTitle, setFollowUpTitle] = useState("Follow up with customer");
  const [followUpAt, setFollowUpAt] = useState("");
  const [followUpBusy, setFollowUpBusy] = useState(false);
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [quoteForm, setQuoteForm] = useState({ title: "", amount: "", description: "", validity: "", notes: "" });
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [emailBusyKey, setEmailBusyKey] = useState("");
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAdminUser(null);
        setCheckingAdmin(false);
        navigate("/secretlogin", { replace: true });
        return;
      }
      try {
        const token = await getIdTokenResult(user);
        if (token.claims.admin !== true) {
          await signOut(auth);
          setAuthError("This account does not have administrator access.");
          navigate("/secretlogin", { replace: true });
          return;
        }
        setAdminUser(user);
      } catch (error) {
        setAuthError("Administrator access could not be verified. Please sign in again.");
        await signOut(auth);
        navigate("/secretlogin", { replace: true });
      } finally {
        setCheckingAdmin(false);
      }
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
    return () => {
      noteUnsubscribe();
      followUpUnsubscribe();
      quoteUnsubscribe();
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


  const createQuotation = async (event) => {
    event.preventDefault();
    if (!selectedLead) return;
    const amount = Number(quoteForm.amount);
    if (!quoteForm.title.trim() || !Number.isFinite(amount) || amount < 0) {
      showNotice("Enter a quotation title and a valid amount.");
      return;
    }
    setQuoteBusy(true);
    const quotationNo = `MDSQ-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const quote = {
      quotationNo,
      title: quoteForm.title.trim(),
      amount,
      description: quoteForm.description.trim(),
      validity: quoteForm.validity.trim(),
      notes: quoteForm.notes.trim(),
      createdAt: new Date(),
      createdBy: adminUser.uid,
    };
    try {
      const quotationRef = doc(collection(db, selectedLead.collectionName, selectedLead.id, "quotation_history"));
      await setDoc(quotationRef, { ...quote, createdAt: serverTimestamp() });
      await updateLead({ status: "Quoted" });
      await downloadQuotationPdf(selectedLead, quote);
      setQuoteForm({ title: "", amount: "", description: "", validity: "", notes: "" });
      setShowQuoteForm(false);
      showNotice(`Quotation ${quotationNo} saved. The PDF has been downloaded to your device.`);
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
      await sendMdsEmail(EMAILJS_TEMPLATE_IDS.customerCommunication, {
        to_email: selectedLead.email,
        reply_to: "mdstechservices.info@gmail.com",
        email_subject: `Your MDS quotation ${quote.quotationNo || ""}`.trim(),
        customer_name: selectedLead.name,
        is_acknowledgement: false,
        is_quotation: true,
        is_follow_up: false,
        inquiry_type: selectedLead.source === "contact" ? "Contact inquiry" : "Quotation request",
        inquiry_title: quote.title || "Project quotation",
        quotation_no: quote.quotationNo || "MDS quotation",
        quotation_title: quote.title || "Project quotation",
        quotation_amount: money(quote.amount),
        description: quote.description || "Scope to be confirmed.",
        validity: quote.validity || "As stated in the proposal",
        notes: quote.notes || "No additional notes.",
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
    return <main className="admin-shell admin-centered"><span className="admin-spinner" /> Verifying administrator access…</main>;
  }
  if (!adminUser) {
    return <main className="admin-shell admin-centered">{authError || "Redirecting to administrator sign in…"}</main>;
  }

  return (
    <main className="admin-shell">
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
                    showQuoteForm={showQuoteForm}
                    setShowQuoteForm={setShowQuoteForm}
                    quoteForm={quoteForm}
                    setQuoteForm={setQuoteForm}
                    quoteBusy={quoteBusy}
                    createQuotation={createQuotation}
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
    setFollowUpAt, followUpBusy, addFollowUp, toggleFollowUp, quotes, showQuoteForm,
    setShowQuoteForm, quoteForm, setQuoteForm, quoteBusy, createQuotation,
    sendQuotationEmail, sendFollowUpEmail, emailBusyKey, showNotice, onStatusChange, onCloseMobile,
  } = props;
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

      <section className="admin-detail-section admin-quotation-section"><div className="admin-section-title"><div><h3>Quotation history</h3><span>{quotes.length} saved quotation{quotes.length === 1 ? "" : "s"}</span></div><button type="button" className="admin-text-button" onClick={() => setShowQuoteForm((value) => !value)}>{showQuoteForm ? "Cancel" : "+ Create quotation"}</button></div>
        {showQuoteForm && <form className="admin-quote-form" onSubmit={createQuotation}><label>Quotation title<input value={quoteForm.title} onChange={(event) => setQuoteForm({ ...quoteForm, title: event.target.value })} required maxLength={150} placeholder="e.g. Business Website Development" /></label><label>Quotation amount (PHP / Philippine peso)<input type="number" min="0" step="0.01" value={quoteForm.amount} onChange={(event) => setQuoteForm({ ...quoteForm, amount: event.target.value })} required placeholder="0.00" /></label><label>Scope / description<textarea rows={3} value={quoteForm.description} onChange={(event) => setQuoteForm({ ...quoteForm, description: event.target.value })} maxLength={5000} placeholder="Describe the work covered by this quotation." /></label><label>Validity (optional)<input value={quoteForm.validity} onChange={(event) => setQuoteForm({ ...quoteForm, validity: event.target.value })} maxLength={100} placeholder="e.g. Valid until [date]" /></label><label>Additional notes (optional)<textarea rows={2} value={quoteForm.notes} onChange={(event) => setQuoteForm({ ...quoteForm, notes: event.target.value })} maxLength={2000} placeholder="Terms or notes to include in the PDF." /></label><button type="submit" className="admin-primary-button" disabled={quoteBusy}>{quoteBusy ? "Preparing quotation…" : "Save & download PDF"}</button><p className="admin-form-footnote">The quotation is saved in this customer’s history and a branded PDF is downloaded to your device. No PDF is uploaded to Firebase. Review all amounts and terms before sending it to the customer.</p></form>}
        {quotes.length ? <div className="admin-quote-history">{quotes.map((quote) => <article key={quote.id} className="admin-quote-row"><div><strong>{quote.title}</strong><small>{quote.quotationNo || "MDS quotation"} · {dateLabel(quote.createdAt)}</small></div><b>{money(quote.amount)}</b><button type="button" onClick={() => downloadQuotationPdf(lead, quote).catch((error) => { console.error("Quotation PDF download failed:", error); showNotice("Could not generate the quotation PDF. Please try again."); })} aria-label={`Download ${quote.quotationNo || "quotation"} PDF`}>Download PDF</button><button type="button" className="admin-email-action" onClick={() => sendQuotationEmail(quote)} disabled={emailBusyKey === `quote:${quote.id}`}>{emailBusyKey === `quote:${quote.id}` ? "Sending…" : "Email quotation"}</button></article>)}</div> : <p className="admin-empty-inline">No quotations have been created for this customer.</p>}
      </section>
    </div>
  );
}

export default AdminDashboard;
