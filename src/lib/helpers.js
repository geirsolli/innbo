export function formatKr(n) {
  const v = Math.round(Number(n) || 0);
  return v.toLocaleString("nb-NO") + " kr";
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function slug(text) {
  return (
    (text || "rom")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "rom"
  );
}

export function resizeImage(file, maxWidth, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Kunne ikke lese bildet"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Kunne ikke laste bildet"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function analyzeRoomPhoto(dataUrl) {
  const base64Data = dataUrl.split(",")[1];
  const response = await fetch("/api/analyze-photo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageBase64: base64Data }),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || `API-kall feilet (${response.status})`);
  }

  const items = Array.isArray(result.items) ? result.items : [];
  return items.map((it) => ({
    id: uid(),
    name: it.name || "Ukjent gjenstand",
    brand: it.brand || "",
    model: it.model || "",
    category: it.category || "Annet",
    quantity: Number(it.quantity) > 0 ? Number(it.quantity) : 1,
    valueUsed: Number(it.estimated_used_value_nok) || 0,
    valueNew: Number(it.estimated_new_price_nok) || 0,
    condition: it.condition || "god",
    serialNumber: "",
    warrantyUntil: "",
    receiptImage: null,
  }));
}

// Normalizes rooms loaded from storage so older saved data still displays correctly.
export function migrateRooms(rooms) {
  if (!Array.isArray(rooms)) return [];
  return rooms.map((r) => ({
    ...r,
    photos: Array.isArray(r.photos)
      ? r.photos.map((p) => ({
          ...p,
          items: Array.isArray(p.items)
            ? p.items.map((it) => ({
                id: it.id || uid(),
                name: it.name || "Ukjent gjenstand",
                brand: it.brand || "",
                model: it.model || "",
                category: it.category || "Annet",
                quantity: it.quantity || 1,
                valueUsed: it.valueUsed != null ? it.valueUsed : it.value != null ? it.value : 0,
                valueNew: it.valueNew != null ? it.valueNew : 0,
                condition: it.condition || "god",
                serialNumber: it.serialNumber || "",
                warrantyUntil: it.warrantyUntil || "",
                receiptImage: it.receiptImage || null,
              }))
            : [],
        }))
      : [],
  }));
}
