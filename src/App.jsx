import React, { useEffect, useState } from "react";
import { Plus, FileText, Printer, ShieldCheck, Images, LayoutGrid, PieChart } from "lucide-react";
import { formatKr, migrateRooms, slug, uid } from "./lib/helpers";
import { loadRooms, saveRooms } from "./lib/db";
import RoomCard from "./components/RoomCard";
import PrintReport from "./components/PrintReport";

export default function App() {
  const [rooms, setRooms] = useState([]);
  const [newRoomName, setNewRoomName] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState("");
  const [view, setView] = useState("rooms"); // "rooms" | "oversikt"

  useEffect(() => {
    (async () => {
      try {
        const stored = await loadRooms();
        setRooms(migrateRooms(stored));
      } catch (e) {
        // no saved data yet, that's fine
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveRooms(rooms).catch(() => {});
  }, [rooms, loaded]);

  const addRoom = () => {
    const name = newRoomName.trim() || "Nytt rom";
    setRooms((r) => [...r, { id: uid(), name, photos: [] }]);
    setNewRoomName("");
  };

  const updateRoom = (roomId, updater) => {
    setRooms((rs) => rs.map((r) => (r.id === roomId ? updater(r) : r)));
  };

  const deleteRoom = (roomId) => {
    setRooms((rs) => rs.filter((r) => r.id !== roomId));
  };

  const allItemsFlat = rooms.flatMap((r) => r.photos.flatMap((p) => (p.status === "done" ? p.items : [])));
  const grandTotal = allItemsFlat.reduce((s, it) => s + it.valueUsed * it.quantity, 0);
  const grandTotalNew = allItemsFlat.reduce((s, it) => s + it.valueNew * it.quantity, 0);
  const totalItems = allItemsFlat.length;

  const roomBreakdown = rooms
    .map((r) => {
      const items = r.photos.flatMap((p) => (p.status === "done" ? p.items : []));
      return { name: r.name, subtotal: items.reduce((s, it) => s + it.valueUsed * it.quantity, 0), count: items.length };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.subtotal - a.subtotal);

  const categoryBreakdown = Object.values(
    allItemsFlat.reduce((acc, it) => {
      const key = it.category || "Annet";
      if (!acc[key]) acc[key] = { name: key, subtotal: 0, count: 0 };
      acc[key].subtotal += it.valueUsed * it.quantity;
      acc[key].count += it.quantity;
      return acc;
    }, {})
  ).sort((a, b) => b.subtotal - a.subtotal);

  const today = new Date();
  const expiringWarranties = allItemsFlat
    .filter((it) => it.warrantyUntil)
    .map((it) => ({ ...it, daysLeft: Math.ceil((new Date(it.warrantyUntil) - today) / (1000 * 60 * 60 * 24)) }))
    .filter((it) => it.daysLeft >= 0 && it.daysLeft <= 90)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const itemsWithReceipts = allItemsFlat.filter((it) => it.receiptImage).length;

  const exportCSV = async () => {
    const rows = [
      ["Rom", "Gjenstand", "Merke", "Modell", "Kategori", "Antall", "Bruktverdi/stk (kr)", "Nypris/stk (kr)", "Sum bruktverdi (kr)", "Tilstand", "Serienummer", "Garanti til", "Bildefil"],
    ];
    const photoDownloads = [];

    rooms.forEach((r) => {
      let photoIndex = 0;
      r.photos.forEach((p) => {
        if (p.status !== "done") return;
        photoIndex += 1;
        const filename = `${slug(r.name)}-${photoIndex}.jpg`;
        photoDownloads.push({ filename, dataUrl: p.thumb });
        if (p.items.length === 0) {
          rows.push([r.name, "(ingen gjenstander funnet)", "", "", "", "", "", "", "", "", "", "", filename]);
        }
        p.items.forEach((it) => {
          rows.push([
            r.name,
            it.name,
            it.brand || "",
            it.model || "",
            it.category,
            it.quantity,
            it.valueUsed,
            it.valueNew,
            it.valueUsed * it.quantity,
            it.condition,
            it.serialNumber || "",
            it.warrantyUntil || "",
            filename,
          ]);
        });
      });
    });
    rows.push(new Array(13).fill(""));
    rows.push(["TOTALT", "", "", "", "", "", "", "", grandTotal, "", "", "", ""]);

    const csv = rows
      .map((row) => row.map((cell) => (/[",\n]/.test(String(cell)) ? `"${String(cell).replace(/"/g, '""')}"` : cell)).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `innboliste-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    for (let i = 0; i < photoDownloads.length; i++) {
      const { filename, dataUrl } = photoDownloads[i];
      await new Promise((resolve) => {
        setTimeout(() => {
          const link = document.createElement("a");
          link.href = dataUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
          resolve();
        }, 350 * (i + 1));
      });
    }

    setToast(photoDownloads.length > 0 ? "CSV og bilder lastet ned" : "CSV lastet ned");
    setTimeout(() => setToast(""), 2500);
  };

  const generatePDF = () => {
    setToast("Åpner utskrift – velg «Lagre som PDF»");
    setTimeout(() => {
      window.print();
      setToast("");
    }, 300);
  };

  const copySummary = async () => {
    let text = `INNBOLISTE – dokumentasjon for forsikring\nDato: ${new Date().toLocaleDateString("nb-NO")}\n\n`;
    rooms.forEach((r) => {
      const items = r.photos.flatMap((p) => (p.status === "done" ? p.items : []));
      if (items.length === 0) return;
      const subtotal = items.reduce((s, it) => s + it.valueUsed * it.quantity, 0);
      text += `${r.name} (${formatKr(subtotal)})\n`;
      items.forEach((it) => {
        const brandModel = [it.brand, it.model].filter(Boolean).join(" ");
        text += `  - ${it.quantity} x ${it.name}${brandModel ? ` (${brandModel})` : ""}: ${formatKr(it.valueUsed)} bruktverdi / ${formatKr(it.valueNew)} nypris, stk (${it.condition})\n`;
      });
      text += "\n";
    });
    text += `TOTAL BRUKTVERDI: ${formatKr(grandTotal)}\n`;
    text += `TOTAL NYPRIS: ${formatKr(grandTotalNew)}\n`;
    try {
      await navigator.clipboard.writeText(text);
      setToast("Sammendrag kopiert");
    } catch {
      setToast("Kunne ikke kopiere");
    }
    setTimeout(() => setToast(""), 2000);
  };

  return (
    <div className="min-h-screen bg-stone-100 font-sans">
      <div className="print:hidden pb-24">
        <div className="bg-slate-900 text-stone-50 px-5 pt-6 pb-5 rounded-b-2xl shadow-md">
          <div className="flex items-center gap-2 text-amber-500 text-xs font-mono tracking-widest uppercase mb-1">
            <ShieldCheck size={14} />
            Forsikringsdokumentasjon
          </div>
          <h1 className="font-serif text-3xl leading-tight">Innbo-katalogen</h1>
          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-2xl text-amber-400">{formatKr(grandTotal)}</span>
            <span className="text-xs text-stone-400">bruktverdi · {totalItems} gjenstander</span>
          </div>
          <div className="text-xs text-stone-400 font-mono">Nypris til sammen: {formatKr(grandTotalNew)}</div>

          <div className="mt-4 flex gap-1 bg-slate-800/60 rounded-sm p-1">
            <button
              onClick={() => setView("rooms")}
              className={`flex-1 flex items-center justify-center gap-1.5 text-xs py-1.5 rounded-sm ${view === "rooms" ? "bg-stone-50 text-slate-900" : "text-stone-300"}`}
            >
              <LayoutGrid size={13} /> Rom
            </button>
            <button
              onClick={() => setView("oversikt")}
              className={`flex-1 flex items-center justify-center gap-1.5 text-xs py-1.5 rounded-sm ${view === "oversikt" ? "bg-stone-50 text-slate-900" : "text-stone-300"}`}
            >
              <PieChart size={13} /> Oversikt
            </button>
          </div>
        </div>

        {view === "rooms" && (
          <>
            <div className="px-4 mt-4 flex gap-2">
              <input
                className="flex-1 bg-white border border-stone-300 rounded-sm px-3 py-2 text-sm outline-none focus:border-slate-800"
                placeholder="Navn på rom (f.eks. Stue)"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addRoom()}
              />
              <button onClick={addRoom} className="bg-slate-900 text-white px-4 rounded-sm flex items-center gap-1 text-sm font-medium hover:bg-slate-800">
                <Plus size={16} /> Legg til
              </button>
            </div>

            <div className="px-4 mt-4 space-y-3">
              {rooms.length === 0 && (
                <p className="text-sm text-slate-400 italic text-center py-10">
                  Legg til et rom for å komme i gang. Fotografer rommet, så identifiseres synlige gjenstander med anslått verdi automatisk.
                </p>
              )}
              {rooms.map((r) => (
                <RoomCard key={r.id} room={r} onUpdateRoom={(updater) => updateRoom(r.id, updater)} onDeleteRoom={() => deleteRoom(r.id)} />
              ))}
            </div>
          </>
        )}

        {view === "oversikt" && (
          <div className="px-4 mt-4 space-y-4">
            {totalItems === 0 ? (
              <p className="text-sm text-slate-400 italic text-center py-10">Ingen gjenstander registrert ennå. Ta bilder av rommene dine først.</p>
            ) : (
              <>
                <div className="bg-white border border-stone-300 rounded-sm p-4">
                  <div className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2">Verdi per rom</div>
                  <div className="space-y-2">
                    {roomBreakdown.map((r) => {
                      const pct = grandTotal > 0 ? Math.round((r.subtotal / grandTotal) * 100) : 0;
                      return (
                        <div key={r.name}>
                          <div className="flex justify-between text-sm text-slate-700 mb-0.5">
                            <span>{r.name}</span>
                            <span className="font-mono">{formatKr(r.subtotal)}</span>
                          </div>
                          <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-600 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-stone-300 rounded-sm p-4">
                  <div className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2">Verdi per kategori</div>
                  <div className="space-y-1.5">
                    {categoryBreakdown.map((c) => (
                      <div key={c.name} className="flex justify-between text-sm text-slate-700">
                        <span>
                          {c.name} <span className="text-slate-400 text-xs">× {c.count}</span>
                        </span>
                        <span className="font-mono">{formatKr(c.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-stone-300 rounded-sm p-4">
                  <div className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2">Bruktverdi vs. nypris</div>
                  <div className="flex justify-between text-sm text-slate-700 mb-1">
                    <span>Bruktverdi (i dag)</span>
                    <span className="font-mono">{formatKr(grandTotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-slate-700">
                    <span>Nypris (som ny)</span>
                    <span className="font-mono">{formatKr(grandTotalNew)}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-2">
                    {itemsWithReceipts} av {totalItems} gjenstander har kvittering lagret
                  </div>
                </div>

                {expiringWarranties.length > 0 && (
                  <div className="bg-amber-50 border border-amber-300 rounded-sm p-4">
                    <div className="text-xs font-mono uppercase tracking-widest text-amber-800 mb-2">Garantier som snart utløper</div>
                    <div className="space-y-1.5">
                      {expiringWarranties.map((it) => (
                        <div key={it.id} className="flex justify-between text-sm text-amber-900">
                          <span>{it.name}</span>
                          <span className="font-mono text-xs">{it.daysLeft === 0 ? "I dag" : `${it.daysLeft} dager`}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {rooms.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-stone-300 px-4 py-3 flex flex-col gap-2 shadow-[0_-2px_8px_rgba(0,0,0,0.06)]">
            <div className="flex gap-2">
              <button onClick={copySummary} className="flex-1 flex items-center justify-center gap-2 border border-slate-800 text-slate-800 rounded-sm py-2 text-sm font-medium">
                <FileText size={16} /> Sammendrag
              </button>
              <button onClick={exportCSV} className="flex-1 flex items-center justify-center gap-2 border border-slate-800 text-slate-800 rounded-sm py-2 text-sm font-medium">
                <Images size={16} /> CSV + bilder
              </button>
            </div>
            <button onClick={generatePDF} className="w-full flex items-center justify-center gap-2 bg-amber-600 text-white rounded-sm py-2 text-sm font-medium">
              <Printer size={16} /> Generer PDF-rapport
            </button>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs px-3 py-1.5 rounded-full shadow-lg z-50">
            {toast}
          </div>
        )}
      </div>

      <PrintReport rooms={rooms} grandTotal={grandTotal} totalItems={totalItems} />
    </div>
  );
}
