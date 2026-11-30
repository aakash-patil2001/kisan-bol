import { api } from "@/lib/api";

/**
 * Diagnosis service (frontend side). The backend picks the provider (demo now, a real vision model later),
 * so the UI never changes when the model is swapped.
 * analyzeImage resolves to: { id, image, thumb, category, question, crop, stage, created_at, diary_entry_id,
 *   result: { is_demo, status: "ok"|"unsure", issue, confidence, why[], do_now[], avoid[], diary_note }, contacts: [...] }
 */
const MIN_LOADING_MS = 2500;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function analyzeImage({ farmerId, image, thumb, category, question, language }) {
  const [res] = await Promise.all([
    api.post(`/farmers/${farmerId}/diagnoses`, { image, thumb, category, question: question || null, language }),
    wait(MIN_LOADING_MS),
  ]);
  return res.data;
}

export const listDiagnoses = (farmerId) => api.get(`/farmers/${farmerId}/diagnoses`).then((r) => r.data);
export const getDiagnosis = (farmerId, id) => api.get(`/farmers/${farmerId}/diagnoses/${id}`).then((r) => r.data);
export const saveDiagnosisToDiary = (farmerId, id) => api.post(`/farmers/${farmerId}/diagnoses/${id}/diary`).then((r) => r.data);

/** Resize a picked photo in the browser so uploads stay small on slow networks. */
export function compressImage(file, maxSide = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable_image"));
    };
    img.src = url;
  });
}

export const CATEGORIES = ["crop_leaf", "soil", "insect", "not_sure"];
