import React from "react";
import { History, ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";

const FIELD_LABELS = {
  size: "Größe", doors_count: "Türen", windows_count: "Fenster",
  roof_type: "Dach", floor_material: "Boden", wall_cladding: "Wand",
  ceiling_type: "Decke", extra_inner_walls: "Trennwände",
  room_layout: "Raumaufteilung", facade_color: "Farbe",
  has_led: "LED", has_sink: "Waschbecken", has_wc: "WC",
  has_shower: "Dusche", has_kitchen: "Küche", has_bed: "Bett",
  sockets_count: "Steckdosen", desks_count: "Schreibtische",
  shelves_count: "Regale", cabinets_count: "Schränke",
};

export default function CollabHistory({ events }) {
  const changeEvents = events.filter((e) => e.type === "change").slice().reverse();

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-700/50">
        <History className="w-3.5 h-3.5 text-blue-400" />
        <span className="text-xs font-semibold text-slate-300">Änderungshistorie</span>
        <span className="ml-auto text-[10px] text-slate-500">{changeEvents.length} Einträge</span>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {changeEvents.length === 0 && (
          <p className="text-[11px] text-slate-500 text-center mt-4 px-3">
            Noch keine Änderungen protokolliert.
          </p>
        )}
        {changeEvents.map((evt) => (
          <div key={evt.id} className="px-3 py-2 border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <span className="text-[10px] font-semibold" style={{ color: evt.author_color }}>
                {evt.author}
              </span>
              <span className="text-[9px] text-slate-600">
                {evt.created_date
                  ? formatDistanceToNow(new Date(evt.created_date), { addSuffix: true, locale: de })
                  : ""}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="text-slate-400">
                {FIELD_LABELS[evt.field_key] || evt.field_key}
              </span>
              <span className="text-slate-600 bg-slate-800 px-1.5 py-0.5 rounded">
                {evt.old_value || "–"}
              </span>
              <ArrowRight className="w-2.5 h-2.5 text-slate-600" />
              <span className="text-white bg-amber-500/20 px-1.5 py-0.5 rounded font-medium">
                {evt.new_value || "–"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}