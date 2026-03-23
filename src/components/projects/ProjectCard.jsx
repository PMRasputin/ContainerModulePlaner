import React from "react";
import { Button } from "@/components/ui/button";
import { Copy, Trash2, Briefcase, Warehouse, Home, Droplets, Cpu, Box, User } from "lucide-react";
import { format } from "date-fns";
import { de } from "date-fns/locale";

const USAGE_ICONS = { buero: Briefcase, lager: Warehouse, wohnen: Home, sanitaer: Droplets, technik: Cpu };
const USAGE_LABELS = { buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik" };
const STATUS_COLORS = {
  entwurf: "bg-slate-600/60 text-slate-300",
  angebot: "bg-blue-500/20 text-blue-300",
  bestellung: "bg-amber-500/20 text-amber-300",
  abgeschlossen: "bg-emerald-500/20 text-emerald-300",
};
const STATUS_LABELS = { entwurf: "Entwurf", angebot: "Angebot", bestellung: "Bestellung", abgeschlossen: "Abgeschlossen" };

export default function ProjectCard({ project: p, selected, onSelect, onDelete, onDuplicate }) {
  const Icon = USAGE_ICONS[p.usage_type] || Box;
  return (
    <div
      onClick={() => onSelect(p)}
      className={`rounded-xl border p-4 cursor-pointer transition-all ${
        selected
          ? "border-amber-500/60 bg-amber-400/5"
          : "border-slate-700/50 bg-slate-900/60 hover:border-slate-600 hover:bg-slate-800/50"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
            <Icon className="w-4 h-4 text-amber-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-semibold text-slate-100 truncate">{p.name}</p>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[p.status] || STATUS_COLORS.entwurf}`}>
                {STATUS_LABELS[p.status] || "Entwurf"}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <span className="text-xs text-slate-500">{p.container_size} · {USAGE_LABELS[p.usage_type] || "Büro"}</span>
              {p.customer_name && (
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <User className="w-3 h-3" />{p.customer_name}
                </span>
              )}
            </div>
            {p.created_date && (
              <p className="text-xs text-slate-600 mt-0.5">
                {format(new Date(p.created_date), "dd. MMM yyyy", { locale: de })}
              </p>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-bold font-mono text-amber-400">
            {(p.total_cost || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      <div className="flex gap-2 mt-3 justify-end" onClick={(e) => e.stopPropagation()}>
        <Button size="sm" variant="ghost" onClick={() => onDuplicate(p)} className="h-7 px-2.5 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-700">
          <Copy className="w-3 h-3 mr-1" />Kopie
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onDelete(p)} className="h-7 px-2.5 text-xs text-slate-400 hover:text-red-400 hover:bg-red-400/10">
          <Trash2 className="w-3 h-3 mr-1" />Löschen
        </Button>
      </div>
    </div>
  );
}