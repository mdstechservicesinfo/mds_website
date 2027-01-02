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
import { optimizeCaseStudyImage, CASE_STUDY_IMAGE_LIMITS } from "../utils/caseStudyImages";
import "./AdminCaseStudies.css";

const EMPTY_FORM = {
  title: "",
  slug: "",
  clientName: "",
  industry: "",
  projectType: "Website",
  summary: "",
  background: "",
  challenge: "",
  solution: "",
  keyFeatures: "",
  technologies: "",
  outcomes: "",
  coverImageUrl: "",
  galleryImageUrls: "",
  liveUrl: "",
  featured: false,
  published: false,
  publicationApproved: false,
  sortOrder: 100,
};

const PROJECT_TYPES = [
  "Website",
  "E-commerce",
  "Web application",
  "Business management system",
  "Mobile application",
  "Tracking / monitoring system",
  "Custom software",
  "Other",
];

const slugify = (value) => String(value || "")
  .toLocaleLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .slice(0, 140);

const splitLines = (value, limit = 12) => String(value || "")
  .split(/\r?\n/)
  .map((item) => item.trim())
  .filter(Boolean)
  .slice(0, limit);

const isHttpsUrl = (value) => {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch (error) {
    return false;
  }
};

const isValidImageSource = (value) => {
  if (!value) return true;
  if (value.startsWith("data:image/webp;base64,")) {
    return value.length <= CASE_STUDY_IMAGE_LIMITS.maxDataUrlLength;
  }
  return isHttpsUrl(value) && value.length <= 1200;
};

function AdminCaseStudies({ adminUser, showNotice }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All case studies");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState("");
  const [imageNotice, setImageNotice] = useState("");

  useEffect(() => {
    if (!adminUser) return undefined;
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, "case_studies"),
      (snapshot) => {
        const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        rows.sort((a, b) => {
          if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
          return Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
            || String(a.title || "").localeCompare(String(b.title || ""));
        });
        setItems(rows);
        setLoading(false);
        setLoadError("");
      },
      (error) => {
        console.error("Case study admin listener error", error);
        setLoadError("Could not load case studies. Publish the updated Case Studies Firestore rules and try again.");
        setLoading(false);
      },
    );
    return unsubscribe;
  }, [adminUser]);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const matchesFilter = filter === "All case studies"
        || (filter === "Published" && item.published === true)
        || (filter === "Drafts" && item.published !== true)
        || (filter === "Featured" && item.featured === true);
      const haystack = [
        item.title, item.slug, item.clientName, item.industry, item.projectType,
        item.summary, item.challenge, item.solution,
        ...(Array.isArray(item.technologies) ? item.technologies : []),
      ].join(" ").toLocaleLowerCase();
      return matchesFilter && (!term || haystack.includes(term));
    });
  }, [items, search, filter]);

  const updateForm = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const resetForm = () => {
    setEditingId("");
    setForm({ ...EMPTY_FORM, sortOrder: (items.length + 1) * 10 });
    setSaveError("");
    setSlugManuallyEdited(false);
    setImageError("");
    setImageNotice("");
  };

  const editItem = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || "",
      slug: item.slug || "",
      clientName: item.clientName || "",
      industry: item.industry || "",
      projectType: item.projectType || "Website",
      summary: item.summary || "",
      background: item.background || "",
      challenge: item.challenge || "",
      solution: item.solution || "",
      keyFeatures: Array.isArray(item.keyFeatures) ? item.keyFeatures.join("\n") : "",
      technologies: Array.isArray(item.technologies) ? item.technologies.join("\n") : "",
      outcomes: item.outcomes || "",
      coverImageUrl: item.coverImageUrl || "",
      galleryImageUrls: Array.isArray(item.galleryImageUrls) ? item.galleryImageUrls.join("\n") : "",
      liveUrl: item.liveUrl || "",
      featured: item.featured === true,
      published: item.published === true,
      publicationApproved: item.publicationApproved === true,
      sortOrder: Number(item.sortOrder || 0),
    });
    setSlugManuallyEdited(true);
    setSaveError("");
    setImageError("");
    setImageNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCoverImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImageProcessing(true);
    setImageError("");
    setImageNotice("");
    try {
      const optimized = await optimizeCaseStudyImage(file);
      updateForm("coverImageUrl", optimized.dataUrl);
      setImageNotice(`Cover image optimized to ${(optimized.sizeBytes / 1024).toFixed(0)} KB and ready to save.`);
    } catch (error) {
      setImageError(error.message || "Unable to process the cover image.");
    } finally {
      setImageProcessing(false);
    }
  };

  const handleGalleryImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    const existing = splitLines(form.galleryImageUrls, CASE_STUDY_IMAGE_LIMITS.maxGalleryImages);
    const existingUploads = existing.filter((value) => value.startsWith("data:image/webp;base64,")).length;
    if (existing.length + files.length > CASE_STUDY_IMAGE_LIMITS.maxGalleryImages) {
      setImageError(`You can keep up to ${CASE_STUDY_IMAGE_LIMITS.maxGalleryImages} gallery images. Remove an image before adding another.`);
      return;
    }
    if (existingUploads + files.length > CASE_STUDY_IMAGE_LIMITS.maxUploadedGalleryImages) {
      setImageError(`You can upload up to ${CASE_STUDY_IMAGE_LIMITS.maxUploadedGalleryImages} optimized gallery images. Existing HTTPS image links can also be kept.`);
      return;
    }
    setImageProcessing(true);
    setImageError("");
    setImageNotice("");
    try {
      const optimizedItems = [];
      for (const file of files) {
        optimizedItems.push(await optimizeCaseStudyImage(file));
      }
      const nextGallery = [...existing, ...optimizedItems.map((item) => item.dataUrl)];
      updateForm("galleryImageUrls", nextGallery.join("\n"));
      const totalKb = optimizedItems.reduce((sum, item) => sum + item.sizeBytes, 0) / 1024;
      setImageNotice(`${optimizedItems.length} screenshot${optimizedItems.length === 1 ? "" : "s"} optimized (${totalKb.toFixed(0)} KB total) and ready to save.`);
    } catch (error) {
      setImageError(error.message || "Unable to process the selected screenshots.");
    } finally {
      setImageProcessing(false);
    }
  };

  const removeGalleryImage = (index) => {
    const nextGallery = splitLines(form.galleryImageUrls, CASE_STUDY_IMAGE_LIMITS.maxGalleryImages)
      .filter((_, itemIndex) => itemIndex !== index);
    updateForm("galleryImageUrls", nextGallery.join("\n"));
    setImageNotice("Gallery image removed. Save changes to update the public case study.");
    setImageError("");
  };

  const saveCaseStudy = async (event) => {
    event.preventDefault();
    setSaveError("");

    const title = form.title.trim();
    const slug = slugify(form.slug || form.title);
    const summary = form.summary.trim();
    const background = form.background.trim();
    const challenge = form.challenge.trim();
    const solution = form.solution.trim();
    const keyFeatures = splitLines(form.keyFeatures, 16);
    const technologies = splitLines(form.technologies, 16);
    const galleryImageUrls = splitLines(form.galleryImageUrls, CASE_STUDY_IMAGE_LIMITS.maxGalleryImages);

    if (title.length < 5 || title.length > 120) return setSaveError("Project title must be between 5 and 120 characters.");
    if (slug.length < 3 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return setSaveError("Use a valid URL slug with lowercase letters, numbers, and hyphens.");
    if (items.some((item) => item.slug === slug && item.id !== editingId)) return setSaveError("That URL slug is already used by another case study.");
    if (summary.length < 35 || summary.length > 420) return setSaveError("Project summary must be between 35 and 420 characters.");
    if (background.length < 20 || background.length > 5000) return setSaveError("Project background must be between 20 and 5,000 characters.");
    if (challenge.length < 20 || challenge.length > 5000) return setSaveError("Challenge must be between 20 and 5,000 characters.");
    if (solution.length < 20 || solution.length > 5000) return setSaveError("Solution must be between 20 and 5,000 characters.");
    if (!keyFeatures.length) return setSaveError("Add at least one key feature, one per line.");
    if (!technologies.length) return setSaveError("Add at least one technology, one per line.");
    if (![form.coverImageUrl, ...galleryImageUrls].every(isValidImageSource)) return setSaveError("Use optimized uploaded WebP images or valid HTTPS image URLs.");
    if (!isHttpsUrl(form.liveUrl)) return setSaveError("The live project link must use HTTPS.");
    if (imageProcessing) return setSaveError("Wait for image processing to finish before saving.");
    if (form.published && !form.publicationApproved) return setSaveError("Confirm that MDS owns the content or has permission to publish the project details and images.");

    const payload = {
      title,
      slug,
      clientName: form.clientName.trim().slice(0, 150),
      industry: form.industry.trim().slice(0, 120),
      projectType: form.projectType,
      summary,
      background,
      challenge,
      solution,
      keyFeatures,
      technologies,
      outcomes: form.outcomes.trim().slice(0, 3000),
      coverImageUrl: form.coverImageUrl.trim(),
      galleryImageUrls,
      liveUrl: form.liveUrl.trim(),
      featured: form.featured === true,
      published: form.published === true,
      publicationApproved: form.publicationApproved === true,
      sortOrder: Math.max(0, Math.min(10000, Number.parseInt(form.sortOrder, 10) || 0)),
      updatedAt: serverTimestamp(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "case_studies", editingId), payload);
        showNotice?.("Case study updated successfully.");
      } else {
        await addDoc(collection(db, "case_studies"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        showNotice?.("Case study saved successfully.");
      }
      resetForm();
    } catch (error) {
      console.error("Case study save error", error);
      setSaveError(error.message || "Unable to save this case study. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (item) => {
    const nextValue = item.published !== true;
    if (nextValue && item.publicationApproved !== true) {
      setLoadError("This case study cannot be published until MDS confirms ownership or permission for the project details and images. Edit the record first.");
      return;
    }
    try {
      await updateDoc(doc(db, "case_studies", item.id), {
        published: nextValue,
        updatedAt: serverTimestamp(),
      });
      showNotice?.(nextValue ? "Case study published." : "Case study unpublished.");
    } catch (error) {
      console.error("Case study publish toggle error", error);
      setLoadError(error.message || "Unable to update publishing status.");
    }
  };

  const toggleFeatured = async (item) => {
    if (item.published !== true) {
      setLoadError("Publish the case study before featuring it.");
      return;
    }
    try {
      await updateDoc(doc(db, "case_studies", item.id), {
        featured: item.featured !== true,
        updatedAt: serverTimestamp(),
      });
      showNotice?.(item.featured ? "Homepage feature removed." : "Case study marked as featured.");
    } catch (error) {
      console.error("Case study feature toggle error", error);
      setLoadError(error.message || "Unable to update homepage feature.");
    }
  };

  const removeItem = async (item) => {
    const confirmed = window.confirm(`Delete this case study?\n\n${item.title}\n\nThis cannot be undone.`);
    if (!confirmed) return;
    try {
      await deleteDoc(doc(db, "case_studies", item.id));
      if (editingId === item.id) resetForm();
      showNotice?.("Case study deleted.");
    } catch (error) {
      console.error("Case study delete error", error);
      setLoadError(error.message || "Unable to delete this case study.");
    }
  };

  return (
    <div className="admin-case-manager">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">WEBSITE CONTENT</p>
          <h1>Portfolio Case Studies</h1>
          <p>Turn selected projects into detailed stories about the client's context, challenge, solution, and delivered work.</p>
        </div>
        <a className="admin-outline-button admin-case-preview-link" href="/projects" target="_blank" rel="noreferrer">Preview portfolio ↗</a>
      </div>

      <div className="admin-case-policy-note">
        <strong>Publish only approved project information</strong>
        <span>Use accurate project details and genuine screenshots. Confirm that MDS owns the material or has permission to display the client name, project details, and images. Do not publish confidential data, credentials, or private customer information.</span>
      </div>

      {loadError && <div className="admin-alert admin-alert-error">{loadError}</div>}

      <div className="admin-case-manager-grid">
        <section className="admin-content-panel">
          <div className="admin-panel-heading">
            <div><h2>{editingId ? "Edit case study" : "Add portfolio case study"}</h2><p>Write a detailed, factual project story. Save it as a draft until it is ready.</p></div>
            {editingId && <button type="button" className="admin-text-button" onClick={resetForm}>Cancel edit</button>}
          </div>

          <form className="admin-case-form" onSubmit={saveCaseStudy}>
            <label>Case study title<input value={form.title} onChange={(event) => { const value = event.target.value; updateForm("title", value); if (!slugManuallyEdited) updateForm("slug", slugify(value)); }} minLength={5} maxLength={120} required placeholder="e.g. E-commerce platform for a retail business" /></label>
            <div className="admin-case-form-row">
              <label>URL slug<input value={form.slug} onChange={(event) => { setSlugManuallyEdited(true); updateForm("slug", slugify(event.target.value)); }} maxLength={140} required placeholder="project-case-study" /><small>Public URL: /projects/{slugify(form.slug || "your-project")}</small></label>
              <label>Project type<select value={form.projectType} onChange={(event) => updateForm("projectType", event.target.value)}>{PROJECT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
            </div>
            <div className="admin-case-form-row">
              <label>Client / project name <span>(optional)</span><input value={form.clientName} onChange={(event) => updateForm("clientName", event.target.value)} maxLength={150} placeholder="Client name or approved anonymous label" /></label>
              <label>Industry <span>(optional)</span><input value={form.industry} onChange={(event) => updateForm("industry", event.target.value)} maxLength={120} placeholder="e.g. Retail, Travel, Education" /></label>
            </div>
            <label>Short summary<textarea value={form.summary} onChange={(event) => updateForm("summary", event.target.value)} minLength={35} maxLength={420} rows={3} required placeholder="A concise overview shown on the portfolio card." /></label>
            <label>Project background<textarea value={form.background} onChange={(event) => updateForm("background", event.target.value)} minLength={20} maxLength={5000} rows={4} required placeholder="Describe the client's context and what the project needed to achieve." /></label>
            <label>Challenge<textarea value={form.challenge} onChange={(event) => updateForm("challenge", event.target.value)} minLength={20} maxLength={5000} rows={4} required placeholder="Describe the problem, constraints, or operational need." /></label>
            <label>Solution delivered<textarea value={form.solution} onChange={(event) => updateForm("solution", event.target.value)} minLength={20} maxLength={5000} rows={4} required placeholder="Explain the approach and what MDS delivered." /></label>
            <label>Key features <span>(one per line; up to 16)</span><textarea value={form.keyFeatures} onChange={(event) => updateForm("keyFeatures", event.target.value)} rows={5} required placeholder={"Responsive interface\nAdmin dashboard\nOrder tracking"} /></label>
            <label>Technologies used <span>(one per line; up to 16)</span><textarea value={form.technologies} onChange={(event) => updateForm("technologies", event.target.value)} rows={4} required placeholder={"React\nFirebase\nNode.js"} /></label>
            <label>Outcomes / delivered results <span>(optional; use verifiable details only)</span><textarea value={form.outcomes} onChange={(event) => updateForm("outcomes", event.target.value)} rows={4} maxLength={3000} placeholder="Describe confirmed deliverables or measurable results. Avoid unsupported claims." /></label>
            <div className="admin-case-image-upload-section">
              <div className="admin-case-image-upload-heading">
                <strong>Cover image</strong>
                <span>Upload a JPG, PNG, or WEBP image. It will be resized and compressed automatically.</span>
              </div>
              <input className="admin-case-file-input" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={handleCoverImageUpload} disabled={imageProcessing} />
              {form.coverImageUrl && (
                <div className="admin-case-image-preview">
                  <img src={form.coverImageUrl} alt="Case study cover preview" />
                  <div><span>Current cover image</span><button type="button" className="admin-text-button" onClick={() => updateForm("coverImageUrl", "")}>Remove cover</button></div>
                </div>
              )}
            </div>
            <div className="admin-case-image-upload-section">
              <div className="admin-case-image-upload-heading">
                <strong>Additional screenshots</strong>
                <span>Keep up to {CASE_STUDY_IMAGE_LIMITS.maxGalleryImages} gallery images. You can upload up to {CASE_STUDY_IMAGE_LIMITS.maxUploadedGalleryImages} files directly; existing HTTPS image links remain supported.</span>
              </div>
              <input className="admin-case-file-input" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple onChange={handleGalleryImageUpload} disabled={imageProcessing || splitLines(form.galleryImageUrls, CASE_STUDY_IMAGE_LIMITS.maxGalleryImages).length >= CASE_STUDY_IMAGE_LIMITS.maxGalleryImages || splitLines(form.galleryImageUrls, CASE_STUDY_IMAGE_LIMITS.maxGalleryImages).filter((value) => value.startsWith("data:image/webp;base64,")).length >= CASE_STUDY_IMAGE_LIMITS.maxUploadedGalleryImages} />
              {splitLines(form.galleryImageUrls, CASE_STUDY_IMAGE_LIMITS.maxGalleryImages).length > 0 && (
                <div className="admin-case-gallery-previews">
                  {splitLines(form.galleryImageUrls, CASE_STUDY_IMAGE_LIMITS.maxGalleryImages).map((imageUrl, index) => (
                    <div className="admin-case-gallery-preview" key={`${index}-${imageUrl.slice(0, 40)}`}>
                      <img src={imageUrl} alt={`Case study screenshot ${index + 1}`} />
                      <button type="button" onClick={() => removeGalleryImage(index)} disabled={imageProcessing}>Remove image {index + 1}</button>
                    </div>
                  ))}
                </div>
              )}
              <small className="admin-case-image-limit-note">Images are optimized to WEBP and stored in the case-study record. Maximum 115 KB each, with one cover and up to three gallery uploads. Existing HTTPS image links are preserved. No Firebase Storage or external image-hosting account is needed.</small>
            </div>
            {imageProcessing && <div className="admin-case-image-message">Optimizing images…</div>}
            {imageError && <div className="admin-alert admin-alert-error">{imageError}</div>}
            {imageNotice && !imageError && <div className="admin-case-image-message success">{imageNotice}</div>}
            <label>Live project URL <span>(optional)</span><input type="url" value={form.liveUrl} onChange={(event) => updateForm("liveUrl", event.target.value)} placeholder="https://client-project.example" /></label>
            <div className="admin-case-form-row">
              <label>Display order<input type="number" min="0" max="10000" step="1" value={form.sortOrder} onChange={(event) => updateForm("sortOrder", event.target.value)} /></label>
              <label className="admin-case-toggle"><input type="checkbox" checked={form.featured} onChange={(event) => updateForm("featured", event.target.checked)} /><span><strong>Feature on portfolio</strong><small>Places this case study earlier in the Projects page.</small></span></label>
            </div>
            <label className="admin-case-toggle"><input type="checkbox" checked={form.publicationApproved} onChange={(event) => updateForm("publicationApproved", event.target.checked)} /><span><strong>Publication rights confirmed</strong><small>MDS owns or has permission to publish the project details, client identity, and supplied images.</small></span></label>
            <label className="admin-case-toggle"><input type="checkbox" checked={form.published} onChange={(event) => updateForm("published", event.target.checked)} /><span><strong>Publish on the public portfolio</strong><small>Only publish after checking all content and confirming publication rights.</small></span></label>

            {saveError && <div className="admin-alert admin-alert-error">{saveError}</div>}
            <div className="admin-case-form-actions">
              <button className="admin-primary-button" type="submit" disabled={saving || imageProcessing}>{saving ? "Saving…" : imageProcessing ? "Optimizing images…" : editingId ? "Save changes" : "Save case study"}</button>
              <button className="admin-outline-button" type="button" onClick={resetForm} disabled={saving}>Clear form</button>
            </div>
          </form>
        </section>

        <section className="admin-content-panel">
          <div className="admin-panel-heading"><div><h2>Portfolio records <span className="admin-count-pill">{items.length}</span></h2><p>Drafts stay private. Published case studies appear on the public Projects page.</p></div></div>
          <div className="admin-case-toolbar">
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, client, technology…" aria-label="Search case studies" />
            <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter case studies"><option>All case studies</option><option>Published</option><option>Drafts</option><option>Featured</option></select>
          </div>

          {loading ? <div className="admin-table-empty">Loading portfolio records…</div>
            : visibleItems.length ? <div className="admin-case-record-list">{visibleItems.map((item) => (
              <article className={`admin-case-record ${editingId === item.id ? "editing" : ""}`} key={item.id}>
                <div className="admin-case-record-top"><span>{item.projectType || "Project"}{item.industry ? ` · ${item.industry}` : ""}</span><em className={item.published ? "published" : "draft"}>{item.published ? "Published" : "Draft"}</em></div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div className="admin-case-record-meta"><span>{item.clientName || "Client not specified"}</span><span>{(item.technologies || []).slice(0, 3).join(" · ")}</span>{item.featured && <span>Featured</span>}</div>
                <div className="admin-case-record-actions">
                  <button type="button" onClick={() => editItem(item)}>Edit</button>
                  <button type="button" onClick={() => togglePublished(item)}>{item.published ? "Unpublish" : "Publish"}</button>
                  <button type="button" onClick={() => toggleFeatured(item)} disabled={!item.published}>{item.featured ? "Unfeature" : "Feature"}</button>
                  <button type="button" className="danger" onClick={() => removeItem(item)}>Delete</button>
                  {item.published && <a href={`/projects/${item.slug}`} target="_blank" rel="noreferrer">View Case Study ↗</a>}
                </div>
              </article>
            ))}</div>
              : <div className="admin-table-empty">{items.length ? "No case studies match your search or filter." : "No case studies yet. Add a verified project story to build your detailed portfolio."}</div>}
        </section>
      </div>
    </div>
  );
}

export default AdminCaseStudies;
