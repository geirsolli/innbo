import React, { useCallback, useRef, useState } from "react";
import { Camera, ChevronDown, ChevronUp, Loader2, Trash2 } from "lucide-react";
import { analyzeRoomPhoto, formatKr, resizeImage, uid } from "../lib/helpers";
import PhotoTile from "./PhotoTile";
import ItemRow from "./ItemRow";

export default function RoomCard({ room, onUpdateRoom, onDeleteRoom }) {
  const [open, setOpen] = useState(true);
  const fileInputRef = useRef(null);

  const allItems = room.photos.flatMap((p) => (p.status === "done" ? p.items : []));
  const subtotal = allItems.reduce((s, it) => s + it.valueUsed * it.quantity, 0);
  const anyProcessing = room.photos.some((p) => p.status === "processing");

  const runAnalysis = useCallback(
    async (photoId, dataUrl) => {
      onUpdateRoom((r) => ({
        ...r,
        photos: r.photos.map((p) => (p.id === photoId ? { ...p, status: "processing" } : p)),
      }));
      try {
        const items = await analyzeRoomPhoto(dataUrl);
        onUpdateRoom((r) => ({
          ...r,
          photos: r.photos.map((p) => (p.id === photoId ? { ...p, status: "done", items } : p)),
        }));
      } catch (err) {
        onUpdateRoom((r) => ({
          ...r,
          photos: r.photos.map((p) =>
            p.id === photoId ? { ...p, status: "error", errorMessage: err.message || String(err) } : p
          ),
        }));
      }
    },
    [onUpdateRoom]
  );

  const handleFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const [fullRes, thumb] = await Promise.all([resizeImage(file, 1024, 0.7), resizeImage(file, 480, 0.6)]);
    const photoId = uid();
    onUpdateRoom((r) => ({
      ...r,
      photos: [...r.photos, { id: photoId, thumb, status: "processing", items: [] }],
    }));
    runAnalysis(photoId, fullRes);
  };

  const retryPhoto = (photoId) => {
    onUpdateRoom((r) => ({ ...r, photos: r.photos.filter((p) => p.id !== photoId) }));
  };

  const updateItem = (photoId, updatedItem) => {
    onUpdateRoom((r) => ({
      ...r,
      photos: r.photos.map((p) =>
        p.id === photoId ? { ...p, items: p.items.map((it) => (it.id === updatedItem.id ? updatedItem : it)) } : p
      ),
    }));
  };

  const deleteItem = (photoId, itemId) => {
    onUpdateRoom((r) => ({
      ...r,
      photos: r.photos.map((p) => (p.id === photoId ? { ...p, items: p.items.filter((it) => it.id !== itemId) } : p)),
    }));
  };

  return (
    <div className="bg-stone-50 border border-stone-300 rounded-sm shadow-sm">
      <div className="flex items-center justify-between px-4 py-3 cursor-pointer select-none" onClick={() => setOpen((o) => !o)}>
        <div className="min-w-0">
          <div className="font-serif text-lg text-slate-900 truncate">{room.name}</div>
          <div className="text-xs font-mono text-slate-500">
            {allItems.length} gjenstander · {formatKr(subtotal)}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {anyProcessing && <Loader2 size={16} className="text-amber-600 animate-spin" />}
          {open ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
        </div>
      </div>

      {open && (
        <div className="px-4 pb-4">
          <div className="flex gap-2 overflow-x-auto pb-2 mb-2">
            {room.photos.map((p) => (
              <PhotoTile key={p.id} photo={p} onRetry={() => retryPhoto(p.id)} />
            ))}
            <button
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              className="shrink-0 w-20 h-20 rounded border-2 border-dashed border-slate-400 flex flex-col items-center justify-center gap-1 text-slate-500 hover:border-amber-600 hover:text-amber-700 transition-colors"
            >
              <Camera size={20} />
              <span className="text-[10px]">Ta bilde</span>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
          </div>

          {allItems.length > 0 ? (
            <div className="bg-white rounded border border-stone-200 px-3">
              {room.photos.map((p) =>
                p.status === "done"
                  ? p.items.map((it) => (
                      <ItemRow key={it.id} item={it} onChange={(updated) => updateItem(p.id, updated)} onDelete={() => deleteItem(p.id, it.id)} />
                    ))
                  : null
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic py-2">Ta et bilde av rommet, så identifiseres gjenstandene automatisk.</p>
          )}

          <button onClick={onDeleteRoom} className="mt-3 text-xs text-slate-400 hover:text-red-700 flex items-center gap-1">
            <Trash2 size={12} /> Slett rom
          </button>
        </div>
      )}
    </div>
  );
}
