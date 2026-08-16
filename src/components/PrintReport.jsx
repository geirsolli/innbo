import React from "react";
import { formatKr } from "../lib/helpers";

export default function PrintReport({ rooms, grandTotal, totalItems }) {
  return (
    <div className="hidden print:block bg-white text-black">
      <style>{`
        @media print {
          @page { margin: 16mm 12mm; }
          .print-room { break-inside: avoid; }
          .print-room + .print-room { break-before: page; }
        }
      `}</style>

      <div className="mb-8 border-b-2 border-slate-900 pb-4">
        <div className="text-xs font-mono tracking-widest uppercase text-slate-500 mb-1">Forsikringsdokumentasjon</div>
        <h1 className="font-serif text-3xl text-slate-900">Innboliste</h1>
        <div className="mt-2 flex justify-between items-end">
          <span className="text-sm text-slate-600">
            Generert {new Date().toLocaleDateString("nb-NO")} · {totalItems} gjenstander i {rooms.length} rom
          </span>
          <span className="font-mono text-xl text-slate-900">{formatKr(grandTotal)}</span>
        </div>
      </div>

      {rooms.map((r) => {
        const items = r.photos.flatMap((p) => (p.status === "done" ? p.items : []));
        const subtotal = items.reduce((s, it) => s + it.valueUsed * it.quantity, 0);
        return (
          <div key={r.id} className="print-room mb-8">
            <div className="flex justify-between items-baseline border-b border-slate-300 mb-3 pb-1">
              <h2 className="font-serif text-xl text-slate-900">{r.name}</h2>
              <span className="font-mono text-sm text-slate-700">{formatKr(subtotal)}</span>
            </div>

            {r.photos.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {r.photos.map((p) => (
                  <img key={p.id} src={p.thumb} alt={r.name} className="w-28 h-28 object-cover rounded border border-slate-300" />
                ))}
              </div>
            )}

            {items.length > 0 ? (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-left border-b border-slate-400 text-slate-500 uppercase text-[10px]">
                    <th className="py-1 pr-2">Gjenstand</th>
                    <th className="py-1 pr-2">Merke/modell</th>
                    <th className="py-1 pr-2 text-right">Antall</th>
                    <th className="py-1 pr-2 text-right">Bruktverdi</th>
                    <th className="py-1 pr-2 text-right">Nypris</th>
                    <th className="py-1 pr-2">Serienr.</th>
                    <th className="py-1">Garanti</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id} className="border-b border-slate-200">
                      <td className="py-1 pr-2">{it.name}</td>
                      <td className="py-1 pr-2 text-slate-600">{[it.brand, it.model].filter(Boolean).join(" ") || "-"}</td>
                      <td className="py-1 pr-2 text-right font-mono">{it.quantity}</td>
                      <td className="py-1 pr-2 text-right font-mono">{formatKr(it.valueUsed * it.quantity)}</td>
                      <td className="py-1 pr-2 text-right font-mono">{formatKr(it.valueNew * it.quantity)}</td>
                      <td className="py-1 pr-2 font-mono text-[10px]">{it.serialNumber || "-"}</td>
                      <td className="py-1 text-[10px]">{it.warrantyUntil ? new Date(it.warrantyUntil).toLocaleDateString("nb-NO") : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-slate-400 italic">Ingen registrerte gjenstander.</p>
            )}
          </div>
        );
      })}

      <div className="mt-6 pt-3 border-t-2 border-slate-900 flex justify-between items-center">
        <span className="font-serif text-lg text-slate-900">Totalt estimert verdi</span>
        <span className="font-mono text-2xl text-slate-900">{formatKr(grandTotal)}</span>
      </div>
    </div>
  );
}
