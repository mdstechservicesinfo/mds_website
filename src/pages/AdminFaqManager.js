import React, { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { DEFAULT_FAQS, FAQ_CATEGORIES } from "../data/faqData";
import "./AdminFaqManager.css";

const EMPTY_FORM = {
  question: "",
  answer: "",
  category: FAQ_CATEGORIES[0],
  keywords: "",
  sortOrder: 100,
  published: true,
};

function AdminFaqManager({ adminUser, showNotice }) {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [filter, setFilter] = useState("All topics");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!adminUser) return undefined;
    setLoading(true);
    const unsubscribe = onSnapshot(collection(db, "faqs"), (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      rows.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || String(a.question || "").localeCompare(String(b.question || "")));
      setFaqs(rows);
      setLoading(false);
      setLoadError("");
    }, (error) => {
      console.error("FAQ admin listener error", error);
      setLoadError("Could not load FAQ records. Confirm that the updated FAQ Firestore rules are published.");
      setLoading(false);
    });
    return unsubscribe;
  }, [adminUser]);

  const filteredFaqs = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return faqs.filter((item) => {
      const categoryMatch = filter === "All topics" || item.category === filter;
      const haystack = [item.question, item.answer, item.category, ...(Array.isArray(item.keywords) ? item.keywords : [])].join(" ").toLocaleLowerCase();
      return categoryMatch && (!term || haystack.includes(term));
    });
  }, [faqs, filter, search]);

  const updateForm = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const resetForm = () => {
    setEditingId("");
    setForm({ ...EMPTY_FORM, sortOrder: (faqs.length + 1) * 10 });
    setSaveError("");
  };

  const editFaq = (item) => {
    setEditingId(item.id);
    setForm({
      question: item.question || "",
      answer: item.answer || "",
      category: item.category || FAQ_CATEGORIES[0],
      keywords: Array.isArray(item.keywords) ? item.keywords.join(", ") : "",
      sortOrder: Number(item.sortOrder || 0),
      published: item.published === true,
    });
    setSaveError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveFaq = async (event) => {
    event.preventDefault();
    setSaveError("");
    const question = form.question.trim();
    const answer = form.answer.trim();
    if (question.length < 8 || question.length > 200) {
      setSaveError("Question must be between 8 and 200 characters.");
      return;
    }
    if (answer.length < 10 || answer.length > 8000) {
      setSaveError("Answer must be between 10 and 8,000 characters.");
      return;
    }
    if (!FAQ_CATEGORIES.includes(form.category)) {
      setSaveError("Choose a valid FAQ category.");
      return;
    }

    const keywords = form.keywords.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 16);
    const payload = {
      question,
      answer,
      category: form.category,
      keywords,
      sortOrder: Math.max(0, Math.min(10000, Number.parseInt(form.sortOrder, 10) || 0)),
      published: form.published === true,
      updatedAt: serverTimestamp(),
      updatedBy: adminUser.uid,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "faqs", editingId), payload);
        showNotice?.("FAQ updated successfully.");
      } else {
        await addDoc(collection(db, "faqs"), {
          ...payload,
          createdAt: serverTimestamp(),
          createdBy: adminUser.uid,
        });
        showNotice?.("FAQ added successfully.");
      }
      resetForm();
    } catch (error) {
      console.error("FAQ save error", error);
      setSaveError(error.message || "Unable to save this FAQ. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (item) => {
    try {
      await updateDoc(doc(db, "faqs", item.id), {
        published: item.published !== true,
        updatedAt: serverTimestamp(),
        updatedBy: adminUser.uid,
      });
      showNotice?.(item.published ? "FAQ unpublished." : "FAQ published on the website.");
    } catch (error) {
      console.error("FAQ publish toggle error", error);
      setLoadError(error.message || "Unable to update FAQ publishing status.");
    }
  };

  const removeFaq = async (item) => {
    const confirmed = window.confirm(`Delete this FAQ?\n\n${item.question}\n\nThis cannot be undone.`);
    if (!confirmed) return;
    try {
      await deleteDoc(doc(db, "faqs", item.id));
      if (editingId === item.id) resetForm();
      showNotice?.("FAQ deleted.");
    } catch (error) {
      console.error("FAQ delete error", error);
      setLoadError(error.message || "Unable to delete this FAQ.");
    }
  };

  const importStarterFaqs = async () => {
    if (faqs.length) return;
    setSeeding(true);
    setLoadError("");
    try {
      const batch = writeBatch(db);
      DEFAULT_FAQS.forEach((item) => {
        const ref = doc(db, "faqs", item.id);
        batch.set(ref, {
          question: item.question,
          answer: item.answer,
          category: item.category,
          keywords: item.keywords,
          sortOrder: item.sortOrder,
          published: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: adminUser.uid,
          updatedBy: adminUser.uid,
        });
      });
      await batch.commit();
      showNotice?.("Starter FAQ library published. You can edit, unpublish, or delete each answer.");
    } catch (error) {
      console.error("FAQ starter import error", error);
      setLoadError(error.message || "Unable to import the starter FAQ library.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="admin-faq-manager">
      <div className="admin-page-heading">
        <div><p className="admin-eyebrow">WEBSITE CONTENT</p><h1>FAQ & Knowledge</h1><p>Manage the public answers customers see on the MDS Knowledge Center.</p></div>
        <a className="admin-outline-button admin-faq-preview-link" href="/faq" target="_blank" rel="noreferrer">Preview public FAQ ↗</a>
      </div>

      {loadError && <div className="admin-alert admin-alert-error">{loadError}</div>}

      {!loading && faqs.length === 0 && (
        <div className="admin-faq-seed-card">
          <div><span className="admin-eyebrow">STARTER CONTENT</span><h2>Publish the MDS starter FAQ library</h2><p>Load the prepared questions about services, pricing, project process, revisions, payments, and support. You can edit or unpublish every answer after importing.</p></div>
          <button type="button" className="admin-primary-button" onClick={importStarterFaqs} disabled={seeding}>{seeding ? "Publishing starter FAQs…" : `Import ${DEFAULT_FAQS.length} starter FAQs`}</button>
        </div>
      )}

      <div className="admin-faq-manager-grid">
        <section className="admin-content-panel admin-faq-form-panel">
          <div className="admin-panel-heading"><div><h2>{editingId ? "Edit FAQ" : "Add a knowledge article"}</h2><p>Questions and answers appear on the public FAQ page when published.</p></div>{editingId && <button type="button" className="admin-text-button" onClick={resetForm}>Cancel edit</button>}</div>
          <form className="admin-faq-form" onSubmit={saveFaq}>
            <label>Question<input value={form.question} onChange={(event) => updateForm("question", event.target.value)} maxLength={200} minLength={8} required placeholder="e.g. How do I request a project estimate?" /></label>
            <label>Answer<textarea value={form.answer} onChange={(event) => updateForm("answer", event.target.value)} minLength={10} maxLength={8000} rows={7} required placeholder="Write a clear answer for customers…" /></label>
            <div className="admin-faq-form-row">
              <label>Category<select value={form.category} onChange={(event) => updateForm("category", event.target.value)}>{FAQ_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label>Display order<input type="number" min="0" max="10000" value={form.sortOrder} onChange={(event) => updateForm("sortOrder", event.target.value)} /></label>
            </div>
            <label>Search keywords <span className="admin-faq-label-hint">(comma-separated, optional)</span><input value={form.keywords} onChange={(event) => updateForm("keywords", event.target.value)} placeholder="pricing, estimate, package" /></label>
            <label className="admin-faq-publish-toggle"><input type="checkbox" checked={form.published} onChange={(event) => updateForm("published", event.target.checked)} /><span><strong>Publish on public website</strong><small>Unpublished FAQs remain visible in this admin manager only.</small></span></label>
            {saveError && <div className="admin-alert admin-alert-error">{saveError}</div>}
            <div className="admin-faq-form-actions"><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add FAQ"}</button><button type="button" className="admin-outline-button" onClick={resetForm} disabled={saving}>Clear form</button></div>
          </form>
        </section>

        <section className="admin-content-panel admin-faq-list-panel">
          <div className="admin-panel-heading"><div><h2>FAQ content library</h2><p>{faqs.filter((item) => item.published).length} published · {faqs.length - faqs.filter((item) => item.published).length} unpublished</p></div></div>
          <div className="admin-faq-toolbar">
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search FAQ content…" aria-label="Search FAQ content" />
            <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter FAQ by category"><option>All topics</option>{FAQ_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select>
          </div>
          {loading ? <div className="admin-table-empty">Loading FAQ content…</div> : filteredFaqs.length ? (
            <div className="admin-faq-record-list">
              {filteredFaqs.map((item) => (
                <article className={`admin-faq-record ${editingId === item.id ? "editing" : ""}`} key={item.id}>
                  <div className="admin-faq-record-top"><span>{item.category}</span><em className={item.published ? "published" : "unpublished"}>{item.published ? "PUBLISHED" : "DRAFT"}</em></div>
                  <h3>{item.question}</h3>
                  <p>{item.answer}</p>
                  <div className="admin-faq-record-actions"><button type="button" onClick={() => editFaq(item)}>Edit</button><button type="button" onClick={() => togglePublished(item)}>{item.published ? "Unpublish" : "Publish"}</button><button type="button" className="danger" onClick={() => removeFaq(item)}>Delete</button></div>
                </article>
              ))}
            </div>
          ) : <div className="admin-table-empty">No FAQs match this search or category.</div>}
        </section>
      </div>
    </div>
  );
}

export default AdminFaqManager;
