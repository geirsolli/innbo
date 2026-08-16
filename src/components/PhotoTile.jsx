import React from "react";
import { Loader2, RefreshCw } from "lucide-react";

export default function PhotoTile({ photo, onRetry }) {
  return (
    <div className="relative shrink-0 w-20 h-20 rounded border-2 border-slate-800 overflow-hidden bg-slate-800">
      <img src={photo.thumb} alt="Rombilde" className="w-full h-full object-cover opacity-90" />
      {photo.status === "processing" && (
        <div className="absolute inset-0 bg-slate-900/70 flex items-center justify-center">
          <Loader2 size={20} className="text-amber-400 animate-spin" />
        </div>
      )}
      {photo.status === "error" && (
        <button
          onClick={onRetry}
          title={photo.errorMessage || "Ukjent feil"}
          className="absolute inset-0 bg-red-900/80 flex flex-col items-center justify-center text-white text-[10px] gap-1 px-1 text-center"
        >
          <RefreshCw size={14} />
          Prøv igjen
          {photo.errorMessage && <span className="text-[8px] leading-tight opacity-80 line-clamp-2">{photo.errorMessage}</span>}
        </button>
      )}
      {photo.status === "done" && (
        <div className="absolute bottom-0 right-0 bg-amber-600 text-white text-[10px] font-mono font-bold px-1 rounded-tl">
          {photo.items.length}
        </div>
      )}
    </div>
  );
}
