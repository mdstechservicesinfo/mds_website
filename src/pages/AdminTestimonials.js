import React, { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import "./AdminTestimonials.css";

const EMPTY_FORM = {
  clientName: "",
  role: "",
  company: "",
  project: "",
  quote: "",
  rating: "",
  featured: false,
  sortOrder: 100,
  published: false,
  consentConfirmed: false,
};

function AdminTestimonials({ adminUser, showNotice }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All testimonials");

  useEffect(() => {
    if (!adminUser) return undefined;
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, "testimonials"),
      (snapshot) => {
        const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        rows.sort((a, b) => {
          if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
          return Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
            || String(a.clientName || "").localeCompare(String(b.clientName || ""));
        });
        setItems(rows);
        setLoading(false);
        setLoadError("");
      },
      (error) => {
        console.error("Testimonial admin listener error", error);
        setLoadError("Could not load testimonials. Confirm that the updated Testimonials Firestore rules are published.");
        setLoading(false);
      },
    );
    return unsubscribe;
  }, [adminUser]);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const statusMatch = filter === "All testimonials"
        || (filter === "Published" ? item.published === true : item.published !== true);
      const haystack = [item.clientName, item.role, item.company, item.project, item.quote].join(" ").toLocaleLowerCase();
      return statusMatch && (!term || haystack.includes(term));
    });
  }, [items, search, filter]);

  const updateForm = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const resetForm = () => {
    setEditingId("");
    setForm({ ...EMPTY_FORM, sortOrder: (items.length + 1) * 10 });
    setSaveError("");
  };

  const editItem = (item) => {
    setEditingId(item.id);
    setForm({
      clientName: item.clientName || "",
      role: item.role || "",
      company: item.company || "",
      project: item.project || "",
      quote: item.quote || "",
      rating: Number(item.rating || 0) > 0 ? String(item.rating) : "",
      featured: item.featured === true,
      sortOrder: Number(item.sortOrder || 0),
      published: item.published === true,
      consentConfirmed: item.consentConfirmed === true,
    });
    setSaveError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveTestimonial = async (event) => {
    event.preventDefault();
    setSaveError("");
    const clientName = form.clientName.trim();
    const quote = form.quote.trim();
    if (clientName.length < 2 || clientName.length > 100) {
      setSaveError("Client name must be between 2 and 100 characters.");
      return;
    }
    if (quote.length < 20 || quote.length > 2000) {
      setSaveError("Testimonial must be between 20 and 2,000 characters.");
      return;
    }
    if (form.published && !form.consentConfirmed) {
      setSaveError("Confirm that the client has given permission before publishing this testimonial.");
      return;
    }

    const payload = {
      clientName,
      role: form.role.trim().slice(0, 100),
      company: form.company.trim().slice(0, 150),
      project: form.project.trim().slice(0, 150),
      quote,
      rating: form.rating ? Number.parseInt(form.rating, 10) : 0,
      featured: form.featured === true,
      sortOrder: Math.max(0, Math.min(10000, Number.parseInt(form.sortOrder, 10) || 0)),
      published: form.published === true,
      consentConfirmed: form.consentConfirmed === true,
      updatedAt: serverTimestamp(),
      updatedBy: adminUser.uid,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "testimonials", editingId), payload);
        showNotice?.("Testimonial updated successfully.");
      } else {
        await addDoc(collection(db, "testimonials"), {
          ...payload,
          createdAt: serverTimestamp(),
          createdBy: adminUser.uid,
        });
        showNotice?.("Testimonial saved successfully.");
      }
      resetForm();
    } catch (error) {
      console.error("Testimonial save error", error);
      setSaveError(error.message || "Unable to save this testimonial. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (item) => {
    const nextValue = item.published !== true;
    if (nextValue && item.consentConfirmed !== true) {
      setLoadError("This testimonial cannot be published until client permission is confirmed. Edit the record and confirm permission first.");
      return;
    }
    try {
      await updateDoc(doc(db, "testimonials", item.id), {
        published: nextValue,
        updatedAt: serverTimestamp(),
        updatedBy: adminUser.uid,
      });
      showNotice?.(nextValue ? "Testimonial published on the website." : "Testimonial unpublished.");
    } catch (error) {
      console.error("Testimonial publish toggle error", error);
      setLoadError(error.message || "Unable to update testimonial publishing status.");
    }
  };

  const toggleFeatured = async (item) => {
    if (item.published !== true) {
      setLoadError("Publish the testimonial before featuring it on the homepage.");
      return;
    }
    try {
      await updateDoc(doc(db, "testimonials", item.id), {
        featured: item.featured !== true,
        updatedAt: serverTimestamp(),
        updatedBy: adminUser.uid,
      });
      showNotice?.(item.featured ? "Homepage feature removed." : "Testimonial featured on the homepage.");
    } catch (error) {
      console.error("Testimonial feature toggle error", error);
      setLoadError(error.message || "Unable to update homepage feature.");
    }
  };

  const removeTestimonial = async (item) => {
    const confirmed = window.confirm(`Delete this testimonial?\n\n${item.clientName}\n\nThis cannot be undone.`);
    if (!confirmed) return;
    try {
      await deleteDoc(doc(db, "testimonials", item.id));
      if (editingId === item.id) resetForm();
      showNotice?.("Testimonial deleted.");
    } catch (error) {
      console.error("Testimonial delete error", error);
      setLoadError(error.message || "Unable to delete this testimonial.");
    }
  };

  return (
    <div className="admin-testimonials-manager">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">WEBSITE CONTENT</p>
          <h1>Client Testimonials</h1>
          <p>Manage genuine client feedback. Only approved testimonials with confirmed permission can appear publicly.</p>
        </div>
        <a className="admin-outline-button admin-testimonial-preview-link" href="/testimonials" target="_blank" rel="noreferrer">Preview testimonials ↗</a>
      </div>

      <div className="admin-testimonial-policy-note">
        <strong>Publish responsibly</strong>
        <span>Only publish feedback provided by a real client and only after receiving their permission to display their name, company, project reference, and statement.</span>
      </div>

      {loadError && <div className="admin-alert admin-alert-error">{loadError}</div>}

      <div className="admin-testimonials-grid">
        <section className="admin-content-panel">
          <div className="admin-panel-heading">
            <div><h2>{editingId ? "Edit testimonial" : "Add client testimonial"}</h2><p>Save unpublished drafts while waiting for client approval.</p></div>
            {editingId && <button type="button" className="admin-text-button" onClick={resetForm}>Cancel edit</button>}
          </div>
          <form className="admin-testimonial-form" onSubmit={saveTestimonial}>
            <label>Client name<input value={form.clientName} onChange={(event) => updateForm("clientName", event.target.value)} minLength={2} maxLength={100} required placeholder="Client's approved display name" /></label>
            <div className="admin-testimonial-form-row">
              <label>Position / role <span>(optional)</span><input value={form.role} onChange={(event) => updateForm("role", event.target.value)} maxLength={100} placeholder="e.g. Business Owner" /></label>
              <label>Company / organization <span>(optional)</span><input value={form.company} onChange={(event) => updateForm("company", event.target.value)} maxLength={150} placeholder="Company name" /></label>
            </div>
            <label>Project / service <span>(optional)</span><input value={form.project} onChange={(event) => updateForm("project", event.target.value)} maxLength={150} placeholder="e.g. Business website development" /></label>
            <label>Client feedback<textarea value={form.quote} onChange={(event) => updateForm("quote", event.target.value)} minLength={20} maxLength={2000} rows={6} required placeholder="Paste the client's actual feedback. Do not write a testimonial on the client's behalf." /></label>
            <div className="admin-testimonial-form-row">
              <label>Client-provided rating <span>(optional)</span><select value={form.rating} onChange={(event) => updateForm("rating", event.target.value)}><option value="">No rating provided</option><option value="5">5 — Excellent</option><option value="4">4 — Very good</option><option value="3">3 — Good</option><option value="2">2 — Fair</option><option value="1">1 — Poor</option></select></label>
              <label>Display order<input type="number" min="0" max="10000" value={form.sortOrder} onChange={(event) => updateForm("sortOrder", event.target.value)} /></label>
            </div>
            <label className="admin-testimonial-check"><input type="checkbox" checked={form.consentConfirmed} onChange={(event) => updateForm("consentConfirmed", event.target.checked)} /><span><strong>Client permission confirmed</strong><small>I confirm that MDS has permission to publish this feedback and the identifying details included above.</small></span></label>
            <label className="admin-testimonial-check"><input type="checkbox" checked={form.published} onChange={(event) => updateForm("published", event.target.checked)} /><span><strong>Publish on public website</strong><small>Publishing is blocked until client permission is confirmed.</small></span></label>
            <label className="admin-testimonial-check"><input type="checkbox" checked={form.featured} onChange={(event) => updateForm("featured", event.target.checked)} /><span><strong>Feature on homepage</strong><small>Featured testimonials appear in the homepage preview when published.</small></span></label>
            {saveError && <div className="admin-alert admin-alert-error">{saveError}</div>}
            <div className="admin-testimonial-actions"><button className="admin-primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Save testimonial"}</button><button className="admin-outline-button" type="button" onClick={resetForm} disabled={saving}>Clear form</button></div>
          </form>
        </section>

        <section className="admin-content-panel">
          <div className="admin-panel-heading"><div><h2>Testimonials <span className="admin-count-pill">{items.length}</span></h2><p>{items.filter((item) => item.published === true).length} published · {items.filter((item) => item.published !== true).length} drafts</p></div></div>
          <div className="admin-testimonial-toolbar">
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search client, company, project…" aria-label="Search testimonials" />
            <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter testimonials"><option>All testimonials</option><option>Published</option><option>Drafts</option></select>
          </div>
          {loading ? <div className="admin-table-empty">Loading testimonials…</div> : visibleItems.length === 0 ? <div className="admin-table-empty">{items.length ? "No testimonials match your search or filter." : "No testimonials yet. Add genuine client feedback on the left. Drafts remain private until you confirm permission and publish them."}</div> : (
            <div className="admin-testimonial-record-list">
              {visibleItems.map((item) => (
                <article className="admin-testimonial-record" key={item.id}>
                  <div className="admin-testimonial-record-head">
                    <div><strong>{item.clientName}</strong><small>{[item.role, item.company, item.project].filter(Boolean).join(" · ") || "No additional client details"}</small></div>
                    <span className={`admin-testimonial-status ${item.published ? "published" : "draft"}`}>{item.published ? "Published" : "Draft"}</span>
                  </div>
                  <p className="admin-testimonial-record-quote">“{item.quote}”</p>
                  <div className="admin-testimonial-record-meta">
                    <span>{item.rating ? `${item.rating}/5 client rating` : "No rating"}</span>
                    <span>{item.consentConfirmed ? "Permission confirmed" : "Permission not confirmed"}</span>
                    {item.featured && <span>Homepage feature</span>}
                  </div>
                  <div className="admin-testimonial-record-actions">
                    <button type="button" className="admin-outline-button" onClick={() => editItem(item)}>Edit</button>
                    <button type="button" className="admin-outline-button" onClick={() => togglePublished(item)}>{item.published ? "Unpublish" : "Publish"}</button>
                    <button type="button" className="admin-outline-button" onClick={() => toggleFeatured(item)} disabled={!item.published}>{item.featured ? "Remove from homepage" : "Feature on homepage"}</button>
                    <button type="button" className="admin-danger-button" onClick={() => removeTestimonial(item)}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminTestimonials;
