const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024;
const MAX_OPTIMIZED_BYTES = 115 * 1024;
const MAX_DATA_URL_LENGTH = 160000;
const MAX_DIMENSION = 1440;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("This image could not be opened. Try a JPG, PNG, or WEBP image."));
    };
    image.src = objectUrl;
  });
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Your browser could not optimize this image."));
    }, "image/webp", quality);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("The optimized image could not be read."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Converts an uploaded JPG/PNG/WEBP image to a compact WEBP data URL.
 * The result is kept below Firestore's per-document limit so no Storage
 * bucket or public third-party image URL is needed for small portfolio media.
 */
export async function optimizeProjectImage(file) {
  if (!file) throw new Error("Choose an image first.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Use a JPG, PNG, or WEBP image. SVG and animated images are not supported.");
  }
  if (file.size > MAX_ORIGINAL_BYTES) {
    throw new Error("The selected image is larger than 15 MB. Choose a smaller image.");
  }

  const image = await loadImage(file);
  let scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  let quality = 0.84;
  let bestBlob = null;
  let bestDataUrl = "";

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Your browser could not prepare this image.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const blob = await canvasToBlob(canvas, quality);
    const dataUrl = await blobToDataUrl(blob);
    bestBlob = blob;
    bestDataUrl = dataUrl;

    if (blob.size <= MAX_OPTIMIZED_BYTES && dataUrl.length <= MAX_DATA_URL_LENGTH) {
      return {
        dataUrl,
        fileName: String(file.name || "portfolio-image.webp").replace(/\.[^.]+$/, ".webp").slice(0, 170),
        sizeBytes: blob.size,
        width,
        height,
      };
    }

    if (quality > 0.5) quality = Math.max(0.5, quality - 0.08);
    else scale *= 0.82;
  }

  if (bestBlob && bestBlob.size <= MAX_OPTIMIZED_BYTES && bestDataUrl.length <= MAX_DATA_URL_LENGTH) {
    return {
      dataUrl: bestDataUrl,
      fileName: String(file.name || "portfolio-image.webp").replace(/\.[^.]+$/, ".webp").slice(0, 170),
      sizeBytes: bestBlob.size,
      width: Math.max(1, Math.round(image.naturalWidth * scale)),
      height: Math.max(1, Math.round(image.naturalHeight * scale)),
    };
  }

  throw new Error("This image is too detailed to fit the portfolio image limit. Choose another image or reduce its dimensions.");
}

export const PROJECT_IMAGE_LIMITS = {
  maxProjectImages: 5,
  maxGalleryUploads: 4,
  maxGalleryImages: 8,
  maxUploadedGalleryImages: 4,
  maxOptimizedBytes: MAX_OPTIMIZED_BYTES,
  maxDataUrlLength: MAX_DATA_URL_LENGTH,
  maxCombinedDataUrlLength: 850000,
};
