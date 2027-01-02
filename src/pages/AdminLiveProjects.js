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
import { optimizeProjectImage, PROJECT_IMAGE_LIMITS } from "../utils/projectImages";
import ImageLightbox from "../components/ImageLightbox";
import "./AdminLiveProjects.css";

const EMPTY_FORM = {
  title: "",
  slug: "",
  projectType: "Website",
  projectKind: "Client Project",
  summary: "",
  liveUrl: "",
  features: "",
  technologies: "",
  coverImageUrl: "",
  galleryImageUrls: [],
  caseStudySlug: "",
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

const PROJECT_KINDS = ["Client Project", "Personal Project", "Internal Project", "Demo / Template Project"];

const EXISTING_PROJECTS = [
  {
    title: "Romance Travel Group",
    slug: "romance-travel-group",
    projectType: "Website",
    projectKind: "Client Project",
    summary: "A travel business website enhanced for Romance Travel Group to redesign and improve its blog pages for a better desktop and mobile experience.",
    liveUrl: "https://www.romancetravelgroup.com/",
    features: ["Professional layout design", "Desktop and mobile friendly", "SEO-friendly structure", "Improved blog pages"],
    technologies: [],
    featured: true,
    sortOrder: 10,
    caseStudyAliases: ["romance-travel-group", "romance-travel"],
  },
  {
    title: "ARM Solution Enterprises",
    slug: "arm-solution-enterprises",
    projectType: "Website",
    projectKind: "Client Project",
    summary: "A corporate business website developed to establish an online presence and showcase services, company profile, and contact information.",
    liveUrl: "https://armsolutionenterprises.com/",
    features: ["Corporate design", "Company profile", "Service showcase", "Contact forms", "SEO-friendly structure"],
    technologies: [],
    featured: false,
    sortOrder: 20,
    caseStudyAliases: ["arm-solution-enterprises", "arm-solution"],
  },
  {
    title: "3DR Prototyping",
    slug: "3dr-prototyping",
    projectType: "E-commerce",
    projectKind: "Personal Project",
    summary: "An online store for 3D-printed products, with guest checkout and order tracking.",
    liveUrl: "https://www.3drprototyping.com/",
    features: ["Guest checkout", "Order tracking with status history", "Email order updates", "Admin order management", "Mobile-friendly design"],
    technologies: [],
    featured: false,
    sortOrder: 30,
    caseStudyAliases: ["3dr-prototyping", "3drprototyping"],
  },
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
  try {
    return new URL(value).protocol === "https:";
  } catch (error) {
    return false;
  }
};

const normalize = (value) => String(value || "").toLocaleLowerCase().replace(/[^a-z0-9]/g, "");

function AdminLiveProjects({ adminUser, showNotice }) {
  const [items, setItems] = useState([]);
  const [caseStudies, setCaseStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All live projects");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [imageProcessing, setImageProcessing] = useState(false);
  const [imageError, setImageError] = useState("");
  const [imageNotice, setImageNotice] = useState("");
  const [imageViewerIndex, setImageViewerIndex] = useState(-1);

  useEffect(() => {
    if (!adminUser) return undefined;
    setLoading(true);
    const unsubscribeProjects = onSnapshot(collection(db, "live_projects"), (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      rows.sort((a, b) => {
        if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
        return Number(a.sortOrder || 0) - Number(b.sortOrder || 0)
          || String(a.title || "").localeCompare(String(b.title || ""));
      });
      setItems(rows);
      setLoading(false);
      setLoadError("");
    }, (error) => {
      console.error("Live project listener error", error);
      setLoadError("Could not load live projects. Publish the updated Live Projects Firestore rules and try again.");
      setLoading(false);
    });
    const unsubscribeCaseStudies = onSnapshot(collection(db, "case_studies"), (snapshot) => {
      setCaseStudies(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    }, (error) => {
      console.warn("Published case studies could not be loaded for project linking.", error);
    });
    return () => {
      unsubscribeProjects();
      unsubscribeCaseStudies();
    };
  }, [adminUser]);

  const publishedCaseStudies = useMemo(
    () => caseStudies.filter((item) => item.published === true).sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""))),
    [caseStudies],
  );

  const visibleItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const matchesFilter = filter === "All live projects"
        || (filter === "Published" && item.published === true)
        || (filter === "Drafts" && item.published !== true)
        || (filter === "Featured" && item.featured === true);
      const haystack = [item.title, item.slug, item.projectType, item.projectKind, item.summary, item.liveUrl,
        ...(Array.isArray(item.features) ? item.features : []),
        ...(Array.isArray(item.technologies) ? item.technologies : [])].join(" ").toLocaleLowerCase();
      return matchesFilter && (!term || haystack.includes(term));
    });
  }, [items, search, filter]);

  const adminPreviewImages = [form.coverImageUrl, ...(Array.isArray(form.galleryImageUrls) ? form.galleryImageUrls : [])].filter(Boolean);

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
      projectType: item.projectType || "Website",
      projectKind: item.projectKind || "Client Project",
      summary: item.summary || "",
      liveUrl: item.liveUrl || "",
      features: Array.isArray(item.features) ? item.features.join("\n") : "",
      technologies: Array.isArray(item.technologies) ? item.technologies.join("\n") : "",
      coverImageUrl: item.coverImageUrl || "",
      galleryImageUrls: Array.isArray(item.galleryImageUrls) ? item.galleryImageUrls : [],
      caseStudySlug: item.caseStudySlug || "",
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
      const optimized = await optimizeProjectImage(file);
      updateForm("coverImageUrl", optimized.dataUrl);
      setImageNotice(`Cover image optimized to ${(optimized.sizeBytes / 1024).toFixed(0)} KB. The full screenshot is preserved without cropping.`);
    } catch (error) {
      setImageError(error.message || "Unable to process the project image.");
    } finally {
      setImageProcessing(false);
    }
  };

  const handleGalleryImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const currentGallery = Array.isArray(form.galleryImageUrls) ? form.galleryImageUrls : [];
    const totalCurrent = (form.coverImageUrl ? 1 : 0) + currentGallery.length;
    const remaining = Math.max(0, Math.min(
      PROJECT_IMAGE_LIMITS.maxProjectImages - totalCurrent,
      PROJECT_IMAGE_LIMITS.maxGalleryUploads - currentGallery.length,
    ));
    if (files.length > remaining) {
      setImageError(`You can upload up to ${PROJECT_IMAGE_LIMITS.maxProjectImages} images per project, including the cover. You can add ${remaining} more.`);
      return;
    }

    setImageProcessing(true);
    setImageError("");
    setImageNotice("");
    try {
      const optimizedImages = [];
      for (const file of files) optimizedImages.push(await optimizeProjectImage(file));
      setForm((previous) => ({
        ...previous,
        galleryImageUrls: [
          ...(Array.isArray(previous.galleryImageUrls) ? previous.galleryImageUrls : []),
          ...optimizedImages.map((image) => image.dataUrl),
        ],
      }));
      const totalKb = optimizedImages.reduce((sum, image) => sum + image.sizeBytes, 0) / 1024;
      setImageNotice(`${optimizedImages.length} image${optimizedImages.length === 1 ? "" : "s"} added (${totalKb.toFixed(0)} KB combined). Full screenshots, including the website navigation, are preserved.`);
    } catch (error) {
      setImageError(error.message || "Unable to process the selected images.");
    } finally {
      setImageProcessing(false);
    }
  };

  const removeGalleryImage = (index) => {
    setForm((previous) => ({
      ...previous,
      galleryImageUrls: (Array.isArray(previous.galleryImageUrls) ? previous.galleryImageUrls : [])
        .filter((_, imageIndex) => imageIndex !== index),
    }));
    setImageNotice("Image removed. Save the project to apply the change to the public listing.");
    setImageError("");
  };

  const removeCoverImage = () => {
    updateForm("coverImageUrl", "");
    setImageNotice("Cover image removed. Save the project to apply the change to the public listing.");
    setImageError("");
  };

  const saveProject = async (event) => {
    event.preventDefault();
    setSaveError("");
    const title = form.title.trim();
    const slug = slugify(form.slug || form.title);
    const summary = form.summary.trim();
    const features = splitLines(form.features, 12);
    const technologies = splitLines(form.technologies, 12);
    const galleryImageUrls = Array.isArray(form.galleryImageUrls) ? form.galleryImageUrls : [];
    const liveUrl = form.liveUrl.trim();

    if (title.length < 3 || title.length > 120) return setSaveError("Project name must be between 3 and 120 characters.");
    if (slug.length < 3 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return setSaveError("Use a valid URL slug with lowercase letters, numbers, and hyphens.");
    if (items.some((item) => item.slug === slug && item.id !== editingId)) return setSaveError("That project URL slug is already in use.");
    if (summary.length < 25 || summary.length > 420) return setSaveError("Project description must be between 25 and 420 characters.");
    if (!isHttpsUrl(liveUrl)) return setSaveError("Enter a valid HTTPS URL for the deployed project.");
    if (!features.length) return setSaveError("Add at least one project feature, one per line.");
    if (technologies.length > 12) return setSaveError("You can add up to 12 technologies.");
    if (form.coverImageUrl && !form.coverImageUrl.startsWith("data:image/webp;base64,") && !isHttpsUrl(form.coverImageUrl)) return setSaveError("Use an optimized uploaded image or a valid HTTPS image URL.");
    if (form.coverImageUrl.startsWith("data:image/webp;base64,") && form.coverImageUrl.length > PROJECT_IMAGE_LIMITS.maxDataUrlLength) return setSaveError("The optimized cover image is too large. Choose another image.");
    if (galleryImageUrls.length > PROJECT_IMAGE_LIMITS.maxGalleryUploads) return setSaveError(`You can save up to ${PROJECT_IMAGE_LIMITS.maxGalleryUploads} additional screenshots.`);
    if (galleryImageUrls.some((image) => typeof image !== "string" || (!image.startsWith("data:image/webp;base64,") && !isHttpsUrl(image)) || image.length > PROJECT_IMAGE_LIMITS.maxDataUrlLength)) return setSaveError("One of the gallery images is invalid or too large. Remove it and upload it again.");
    const totalImageCharacters = (form.coverImageUrl || "").length + galleryImageUrls.reduce((sum, image) => sum + image.length, 0);
    if (totalImageCharacters > PROJECT_IMAGE_LIMITS.maxCombinedDataUrlLength) return setSaveError("The combined project images are too large for one Firestore record. Remove an image or upload smaller screenshots.");
    if (imageProcessing) return setSaveError("Wait for image processing to finish before saving.");
    if (form.published && !form.publicationApproved) return setSaveError("Confirm that MDS has permission to display this project and its preview image before publishing.");
    if (form.caseStudySlug && !publishedCaseStudies.some((item) => item.slug === form.caseStudySlug)) return setSaveError("Choose a published case study, or clear the case study link.");

    const payload = {
      title,
      slug,
      projectType: form.projectType,
      projectKind: form.projectKind,
      summary,
      liveUrl,
      features,
      technologies,
      coverImageUrl: form.coverImageUrl.trim(),
      galleryImageUrls,
      caseStudySlug: form.caseStudySlug,
      featured: form.featured === true,
      published: form.published === true,
      publicationApproved: form.publicationApproved === true,
      sortOrder: Math.max(0, Math.min(10000, Number.parseInt(form.sortOrder, 10) || 0)),
      updatedAt: serverTimestamp(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, "live_projects", editingId), payload);
        showNotice?.("Live project updated successfully.");
      } else {
        await addDoc(collection(db, "live_projects"), { ...payload, createdAt: serverTimestamp() });
        showNotice?.("Live project saved successfully.");
      }
      resetForm();
    } catch (error) {
      console.error("Live project save error", error);
      setSaveError(error.message || "Unable to save this live project. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const importExistingProjects = async () => {
    const existingSlugs = new Set(items.map((item) => item.slug));
    const missing = EXISTING_PROJECTS.filter((item) => !existingSlugs.has(item.slug));
    if (!missing.length) {
      showNotice?.("All current website projects are already in Live Project Management.");
      return;
    }
    const confirmed = window.confirm(`Import ${missing.length} existing project${missing.length === 1 ? "" : "s"} from the current public Projects page into Live Project Management?\n\nExisting listings will remain public. You can edit them here after import.`);
    if (!confirmed) return;
    setImporting(true);
    setLoadError("");
    try {
      for (const item of missing) {
        const matchingCaseStudy = publishedCaseStudies.find((caseStudy) => {
          const values = [caseStudy.slug, caseStudy.title, caseStudy.clientName].map(normalize);
          return item.caseStudyAliases.some((alias) => values.includes(normalize(alias)));
        });
        await addDoc(collection(db, "live_projects"), {
          title: item.title,
          slug: item.slug,
          projectType: item.projectType,
          projectKind: item.projectKind,
          summary: item.summary,
          liveUrl: item.liveUrl,
          features: item.features,
          technologies: item.technologies,
          coverImageUrl: "",
          galleryImageUrls: [],
          caseStudySlug: matchingCaseStudy?.slug || "",
          featured: item.featured,
          published: true,
          publicationApproved: true,
          sortOrder: item.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      showNotice?.(`${missing.length} existing project${missing.length === 1 ? "" : "s"} imported. You can now manage them here.`);
    } catch (error) {
      console.error("Existing live project import failed", error);
      setLoadError(error.message || "Unable to import the existing project listings.");
    } finally {
      setImporting(false);
    }
  };

  const togglePublished = async (item) => {
    const nextValue = item.published !== true;
    if (nextValue && item.publicationApproved !== true) {
      setLoadError("Confirm permission to display this project before publishing it. Edit the record first.");
      return;
    }
    try {
      await updateDoc(doc(db, "live_projects", item.id), { published: nextValue, updatedAt: serverTimestamp() });
      showNotice?.(nextValue ? "Live project published." : "Live project unpublished.");
    } catch (error) {
      console.error("Live project publish toggle error", error);
      setLoadError(error.message || "Unable to update publishing status.");
    }
  };

  const toggleFeatured = async (item) => {
    if (item.published !== true) {
      setLoadError("Publish the project before featuring it.");
      return;
    }
    try {
      await updateDoc(doc(db, "live_projects", item.id), { featured: item.featured !== true, updatedAt: serverTimestamp() });
      showNotice?.(item.featured ? "Project removed from featured listings." : "Live project marked as featured.");
    } catch (error) {
      console.error("Live project feature toggle error", error);
      setLoadError(error.message || "Unable to update featured status.");
    }
  };

  const deleteProject = async (item) => {
    const confirmed = window.confirm(`Remove this live project from the managed portfolio?\n\n${item.title}\n\nThis does not delete or affect the actual deployed website.`);
    if (!confirmed) return;
    try {
      await deleteDoc(doc(db, "live_projects", item.id));
      if (editingId === item.id) resetForm();
      showNotice?.("Live project listing removed. The external website is unaffected.");
    } catch (error) {
      console.error("Live project delete error", error);
      setLoadError(error.message || "Unable to remove this project listing.");
    }
  };

  return (
    <div className="admin-live-manager">
      {imageViewerIndex >= 0 && adminPreviewImages[imageViewerIndex] && (
        <ImageLightbox
          images={adminPreviewImages}
          title={form.title || "Project images"}
          initialIndex={imageViewerIndex}
          onClose={() => setImageViewerIndex(-1)}
        />
      )}
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">WEBSITE CONTENT</p>
          <h1>Live Project Management</h1>
          <p>Manage the actual websites and applications MDS has deployed. This controls the public project listing, not the hosting or deployment of the external project.</p>
        </div>
        <div className="admin-live-heading-actions">
          <a className="admin-outline-button" href="/projects" target="_blank" rel="noreferrer">Preview Projects ↗</a>
          <button className="admin-outline-button" type="button" onClick={importExistingProjects} disabled={importing || loading}>{importing ? "Importing…" : loading ? "Loading projects…" : "Import current website projects"}</button>
        </div>
      </div>

      <div className="admin-live-info-note">
        <strong>Live project listing vs. deployed application</strong>
        <span>Add the name, preview image, description, and public URL of a finished project. Publishing it makes the listing visible on the MDS Projects page. It does not upload application source code or deploy the external website.</span>
      </div>

      {loadError && <div className="admin-alert admin-alert-error">{loadError}</div>}

      <div className="admin-live-manager-grid">
        <section className="admin-content-panel">
          <div className="admin-panel-heading">
            <div><h2>{editingId ? "Edit live project" : "Add finished project"}</h2><p>Enter the deployed project details and save as a draft before publishing.</p></div>
            {editingId && <button type="button" className="admin-text-button" onClick={resetForm}>Cancel edit</button>}
          </div>
          <form className="admin-live-form" onSubmit={saveProject}>
            <div className="admin-live-form-row">
              <label>Project name<input value={form.title} onChange={(event) => { const value = event.target.value; updateForm("title", value); if (!slugManuallyEdited) updateForm("slug", slugify(value)); }} maxLength={120} required placeholder="e.g. 3DR Prototyping" /></label>
              <label>Project category<select value={form.projectKind} onChange={(event) => updateForm("projectKind", event.target.value)}>{PROJECT_KINDS.map((item) => <option key={item}>{item}</option>)}</select></label>
            </div>
            <div className="admin-live-form-row">
              <label>Project type<select value={form.projectType} onChange={(event) => updateForm("projectType", event.target.value)}>{PROJECT_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>URL slug<input value={form.slug} onChange={(event) => { setSlugManuallyEdited(true); updateForm("slug", slugify(event.target.value)); }} maxLength={140} required placeholder="project-name" /></label>
            </div>
            <label>Short description<textarea value={form.summary} onChange={(event) => updateForm("summary", event.target.value)} minLength={25} maxLength={420} rows={3} required placeholder="Describe the finished project in a few sentences." /></label>
            <label>Live website / application URL<input type="url" value={form.liveUrl} onChange={(event) => updateForm("liveUrl", event.target.value)} required placeholder="https://example.com" /></label>
            <label>Key features <span>(one per line; up to 12)</span><textarea value={form.features} onChange={(event) => updateForm("features", event.target.value)} rows={5} required placeholder={"Responsive interface\nCustomer dashboard\nOnline ordering"} /></label>
            <label>Technologies used <span>(optional; one per line; up to 12)</span><textarea value={form.technologies} onChange={(event) => updateForm("technologies", event.target.value)} rows={3} placeholder={"React\nFirebase\nNode.js"} /></label>
            <div className="admin-project-image-upload-section">
              <div className="admin-project-image-upload-heading">
                <strong>Project images</strong>
                <span>Upload full website screenshots. Images are optimized without cropping, keeping the top navigation and header visible. JPG, PNG, and WEBP are supported.</span>
              </div>

              <div className="admin-project-image-group">
                <div className="admin-project-image-label-row">
                  <strong>Cover image</strong>
                  <span>{form.coverImageUrl ? "1 cover image selected" : "No cover image selected"}</span>
                </div>
                <input className="admin-project-file-input" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={handleCoverImageUpload} disabled={imageProcessing} />
                {form.coverImageUrl ? (
                  <div className="admin-project-image-preview">
                    <button className="admin-project-image-open" type="button" onClick={() => setImageViewerIndex(0)} aria-label="View cover image full size">
                      <img src={form.coverImageUrl} alt="Cover screenshot preview" />
                      <span>Click image to view full size</span>
                    </button>
                    <div>
                      <span>Cover preview · full image, no crop</span>
                      <button className="admin-image-remove-button" type="button" onClick={removeCoverImage} disabled={imageProcessing}>Remove cover image</button>
                    </div>
                  </div>
                ) : (
                  <div className="admin-project-image-empty">No cover image selected.</div>
                )}
              </div>

              <div className="admin-project-image-group">
                <div className="admin-project-image-label-row">
                  <strong>Additional project screenshots</strong>
                  <span>{(form.galleryImageUrls || []).length}/{PROJECT_IMAGE_LIMITS.maxGalleryUploads} images</span>
                </div>
                <input className="admin-project-file-input" type="file" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={handleGalleryImageUpload} disabled={imageProcessing || (form.galleryImageUrls || []).length >= PROJECT_IMAGE_LIMITS.maxGalleryUploads || ((form.coverImageUrl ? 1 : 0) + (form.galleryImageUrls || []).length) >= PROJECT_IMAGE_LIMITS.maxProjectImages} />
                <span className="admin-project-image-hint">Select multiple screenshots at once. Up to {PROJECT_IMAGE_LIMITS.maxGalleryUploads} additional images, with a maximum of {PROJECT_IMAGE_LIMITS.maxProjectImages} images including the cover.</span>
                {(form.galleryImageUrls || []).length > 0 && (
                  <div className="admin-project-gallery-preview-grid">
                    {form.galleryImageUrls.map((imageUrl, index) => (
                      <div className="admin-project-gallery-preview" key={`gallery-${index}`}>
                        <button className="admin-project-image-open gallery" type="button" onClick={() => setImageViewerIndex((form.coverImageUrl ? 1 : 0) + index)} aria-label={`View screenshot ${index + 1} full size`}>
                          <img src={imageUrl} alt={`Additional project screenshot ${index + 1}`} />
                          <span>Click image to view full size</span>
                        </button>
                        <div className="admin-project-gallery-preview-actions">
                          <span>Screenshot {index + 1}</span>
                          <button className="admin-image-remove-button" type="button" onClick={() => removeGalleryImage(index)} disabled={imageProcessing}>Remove image</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {imageProcessing && <div className="admin-project-image-message">Optimizing image(s)…</div>}
              {imageError && <div className="admin-alert admin-alert-error">{imageError}</div>}
              {imageNotice && !imageError && <div className="admin-project-image-message success">{imageNotice}</div>}
              <div className="admin-project-image-hint">Project images are stored in the live-project Firestore record and displayed publicly only when the listing is published. Firebase Storage is not used.</div>
            </div>
            <label>Link to published case study <span>(optional)</span><select value={form.caseStudySlug} onChange={(event) => updateForm("caseStudySlug", event.target.value)}><option value="">No case study linked</option>{publishedCaseStudies.map((item) => <option key={item.id} value={item.slug}>{item.title}</option>)}</select></label>
            <div className="admin-live-form-row">
              <label>Display order<input type="number" min="0" max="10000" step="1" value={form.sortOrder} onChange={(event) => updateForm("sortOrder", event.target.value)} /></label>
              <label className="admin-case-toggle"><input type="checkbox" checked={form.featured} onChange={(event) => updateForm("featured", event.target.checked)} /><span><strong>Feature this project</strong><small>Places it earlier in the public project list.</small></span></label>
            </div>
            <label className="admin-case-toggle"><input type="checkbox" checked={form.publicationApproved} onChange={(event) => updateForm("publicationApproved", event.target.checked)} /><span><strong>Publication permission confirmed</strong><small>MDS owns or has permission to display the project name, details, public URL, and preview image.</small></span></label>
            <label className="admin-case-toggle"><input type="checkbox" checked={form.published} onChange={(event) => updateForm("published", event.target.checked)} /><span><strong>Publish on the public Projects page</strong><small>Only publish after checking the listing and confirming permission.</small></span></label>
            {saveError && <div className="admin-alert admin-alert-error">{saveError}</div>}
            <div className="admin-case-form-actions">
              <button className="admin-primary-button" type="submit" disabled={saving || imageProcessing}>{saving ? "Saving…" : imageProcessing ? "Optimizing image…" : editingId ? "Save changes" : "Save live project"}</button>
              <button className="admin-outline-button" type="button" onClick={resetForm} disabled={saving}>Clear form</button>
            </div>
          </form>
        </section>

        <section className="admin-content-panel">
          <div className="admin-panel-heading"><div><h2>Live project listings <span className="admin-count-pill">{items.length}</span></h2><p>Published entries appear on the public Projects page. Drafts remain private.</p></div></div>
          <div className="admin-case-toolbar">
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search project, category, feature…" aria-label="Search live projects" />
            <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter live projects"><option>All live projects</option><option>Published</option><option>Drafts</option><option>Featured</option></select>
          </div>
          {loading ? <div className="admin-table-empty">Loading live projects…</div>
            : visibleItems.length ? <div className="admin-case-record-list">{visibleItems.map((item) => (
              <article className={`admin-case-record ${editingId === item.id ? "editing" : ""}`} key={item.id}>
                <div className="admin-case-record-top"><span>{item.projectKind || "Project"} · {item.projectType || "Website"}</span><em className={item.published ? "published" : "draft"}>{item.published ? "Published" : "Draft"}</em></div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div className="admin-case-record-meta"><span>{item.liveUrl}</span><span>{(item.technologies || []).slice(0, 3).join(" · ") || "Technologies not listed"}</span>{item.featured && <span>Featured</span>}</div>
                <div className="admin-case-record-actions">
                  <button type="button" onClick={() => editItem(item)}>Edit</button>
                  <button type="button" onClick={() => togglePublished(item)}>{item.published ? "Unpublish" : "Publish"}</button>
                  <button type="button" onClick={() => toggleFeatured(item)} disabled={!item.published}>{item.featured ? "Unfeature" : "Feature"}</button>
                  <button type="button" className="danger" onClick={() => deleteProject(item)}>Remove listing</button>
                  {item.published && <a href={item.liveUrl} target="_blank" rel="noreferrer">Visit Live Site ↗</a>}
                </div>
              </article>
            ))}</div>
              : <div className="admin-table-empty">{items.length ? "No live projects match your search or filter." : "No managed live projects yet. Import the existing website listings or add your first finished project."}</div>}
        </section>
      </div>
    </div>
  );
}

export default AdminLiveProjects;
