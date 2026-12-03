// Switch API_BASE to your Cloudflare Quick Tunnel URL when running on separate laptops/phones
const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");

export async function predictCropDisease(fileList, crop = "") {
  const formData = new FormData();

  // Supports both a single File and an array/FileList ("Add another photo")
  const filesArray = (Array.isArray(fileList) ? fileList : Array.from(fileList || [])).filter(Boolean);
  if (filesArray.length === 0) {
    throw new Error("At least one leaf image is required.");
  }

  filesArray.forEach((file) => {
    formData.append("files", file);
  });

  if (crop && crop.trim()) {
    formData.append("crop", crop.trim());
  }

  const res = await fetch(`${API_BASE}/api/predict`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.detail || `Prediction failed (${res.status})`);
  }

  return await res.json();
}