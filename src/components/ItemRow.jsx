import React, { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Receipt, Trash2 } from "lucide-react";
import { resizeImage } from "../lib/helpers";

const DOT = { god: "bg-emerald-600", middels: "bg-amber-600", dårlig: "bg-red-700" };

function ConditionDot({ condition }) {
  return <span className={`inline-block w-2 h-2 mt-2 rounded-full ${DOT[condition] || "bg-slate-400"}`} title={condition} />;
}

export default function ItemRow({ item, onChange, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const receiptInputRef = useRef(null);

  const handleReceiptUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const dataUrl = await resizeImage(file, 900, 0.6);
    onChange({ ...item, receiptImage: dataUrl });
  };

  const warrantyStatus = () => {
    if (!item.warrantyUntil) return null;
    const days = Math.ceil((new Date(item.warrantyUntil) - new Date()) / (1000 * 60 * 60 * 24));
    if (days < 0) return { text: "Garanti utløpt", cls: "text-slate-400" };
    if (days <= 60) return { text: `Garanti utløper om ${days} dager`, cls: "text-amber-700" };
    return { text: `Garanti til ${new Date(item.warrantyUntil).toLocaleDateString("nb-NO")}`, cls: "text-emerald-700" };
  };
  const warranty = warrantyStatus();

  return (
    <div className="border-b border-stone-200 last:border-b-0">
      <div className="flex items-start gap-2 py-2">
        <ConditionDot condition={item.condition} />
        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setExpanded((e) => !e)}>
          <input
            className="w-full bg-transparent text-sm font-medium text-slate-800 outline-none focus:border-b focus:border-amber-600"
            value={item.name}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onChange({ ...item, name: e.target.value })}
          />
          <div className="text-[11px] text-slate-500 flex items-center gap-1 flex-wrap">
            <span>{item.category}</span>
            {(item.brand || item.model) && (
              <span className="text-slate-400">· {[item.brand, item.model].filter(Boolean).join(" ")}</span>
            )}
            {item.receiptImage && <Receipt size={10} className="text-emerald-600" />}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <input
            type="number"
            min="1"
            className="w-10 text-right text-xs font-mono bg-stone-100 rounded px-1 py-0.5 outline-none"
            value={item.quantity}
            onChange={(e) => onChange({ ...item, quantity: Math.max(1, Number(e.target.value) || 1) })}
          />
          <span className="text-[11px] text-slate-400">x</span>
          <input
            type="number"
            min="0"
            className="w-16 text-right text-xs font-mono bg-stone-100 rounded px-1 py-0.5 outline-none"
            value={item.valueUsed}
            onChange={(e) => onChange({ ...item, valueUsed: Math.max(0, Number(e.target.value) || 0) })}
          />
        </div>
        <button onClick={() => setExpanded((e) => !e)} className="shrink-0 text-slate-300 p-1">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <button onClick={onDelete} className="shrink-0 text-slate-300 hover:text-red-700 transition-colors p-1" aria-label="Slett gjenstand">
          <Trash2 size={14} />
        </button>
      </div>

      {expanded && (
        <div className="pb-3 pl-4 pr-2 space-y-2 bg-stone-50 rounded-sm">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] text-slate-500">
              Merke
              <input
                className="mt-0.5 w-full border border-stone-300 rounded-sm px-2 py-1 text-xs outline-none focus:border-slate-800"
                value={item.brand}
                placeholder="Ukjent"
                onChange={(e) => onChange({ ...item, brand: e.target.value })}
              />
            </label>
            <label className="text-[11px] text-slate-500">
              Modell
              <input
                className="mt-0.5 w-full border border-stone-300 rounded-sm px-2 py-1 text-xs outline-none focus:border-slate-800"
                value={item.model}
                placeholder="Ukjent"
                onChange={(e) => onChange({ ...item, model: e.target.value })}
              />
            </label>
          </div>

          <label className="block text-[11px] text-slate-500">
            Nypris (kr)
            <input
              type="number"
              min="0"
              className="mt-0.5 w-full border border-stone-300 rounded-sm px-2 py-1 text-xs outline-none focus:border-slate-800"
              value={item.valueNew}
              onChange={(e) => onChange({ ...item, valueNew: Math.max(0, Number(e.target.value) || 0) })}
            />
          </label>

          <label className="block text-[11px] text-slate-500">
            Serienummer
            <input
              className="mt-0.5 w-full border border-stone-300 rounded-sm px-2 py-1 text-xs outline-none focus:border-slate-800 font-mono"
              value={item.serialNumber}
              placeholder="Ikke registrert"
              onChange={(e) => onChange({ ...item, serialNumber: e.target.value })}
            />
          </label>

          <label className="block text-[11px] text-slate-500">
            Garanti gyldig til
            <input
              type="date"
              className="mt-0.5 w-full border border-stone-300 rounded-sm px-2 py-1 text-xs outline-none focus:border-slate-800"
              value={item.warrantyUntil}
              onChange={(e) => onChange({ ...item, warrantyUntil: e.target.value })}
            />
            {warranty && <span className={`block mt-0.5 text-[10px] ${warranty.cls}`}>{warranty.text}</span>}
          </label>

          <div>
            <span className="block text-[11px] text-slate-500 mb-1">Kvittering</span>
            {item.receiptImage ? (
              <div className="flex items-center gap-2">
                <img src={item.receiptImage} alt="Kvittering" className="w-14 h-14 object-cover rounded border border-stone-300" />
                <button onClick={() => receiptInputRef.current && receiptInputRef.current.click()} className="text-[11px] text-slate-600 underline">
                  Bytt bilde
                </button>
                <button onClick={() => onChange({ ...item, receiptImage: null })} className="text-[11px] text-red-700 underline">
                  Fjern
                </button>
              </div>
            ) : (
              <button
                onClick={() => receiptInputRef.current && receiptInputRef.current.click()}
                className="flex items-center gap-1 text-[11px] text-slate-600 border border-dashed border-stone-400 rounded-sm px-2 py-1.5 hover:border-amber-600 hover:text-amber-700"
              >
                <Receipt size={12} /> Legg til kvitteringsbilde
              </button>
            )}
            <input ref={receiptInputRef} type="file" accept="image/*" className="hidden" onChange={handleReceiptUpload} />
          </div>
        </div>
      )}
    </div>
  );
}
