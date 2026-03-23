import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, LayoutGrid, Eye, Box, Zap, Droplet, Palette, TrendingUp } from "lucide-react";

const TOOLBAR_TABS = [
  { id: "overview", label: "Übersicht", icon: LayoutGrid, description: "Kombinationsdaten" },
  { id: "floorplan", label: "Grundriss", icon: LayoutGrid, description: "Interaktiv bearbeiten" },
  { id: "2d", label: "2D-Vorschau", icon: Eye, description: "Draufsicht" },
  { id: "3d", label: "3D-Vorschau", icon: Box, description: "Räumliche Ansicht" },
  { id: "modules", label: "Module & Struktur", icon: Box, description: "Konfigurieren" },
  { id: "openings", label: "Fenster & Türen", icon: Zap, description: "Öffnungen platzieren" },
  { id: "interior", label: "Innenausbau", icon: Droplet, description: "Ausstattung" },
  { id: "materials", label: "Materialien", icon: Palette, description: "Farben & Stoffe" },
  { id: "costs", label: "Kostenanalyse", icon: TrendingUp, description: "Finanzübersicht" },
];

export default function ModuleCombinationToolbar({
  combination,
  projectId,
  activeTab = "overview",
  onTabChange,
  onClose,
}) {
  if (!combination) return null;

  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 border-b border-slate-700/50 sticky top-0 z-40">
      {/* ── Header mit Kombinationsinfo ────────────────────────────────── */}
      <div className="px-4 sm:px-6 py-3 border-b border-slate-700/30">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white truncate">
                  {combination.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Projekt-ID: <span className="text-amber-400 font-mono">{projectId || "neu"}</span>
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">
                  {combination.module_count}× Module
                </Badge>
                <Badge className="bg-sky-500/20 text-sky-300 border-sky-500/30">
                  {combination.floor_area} m²
                </Badge>
              </div>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="shrink-0 text-slate-400 hover:text-white hover:bg-slate-700/50"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* ── Tab Navigation ────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 px-4 sm:px-6 py-2 overflow-x-auto scrollbar-hide">
        {TOOLBAR_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all ${
                isActive
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/40 border border-transparent"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

      {/* ── Quick Stats (unter Tabs) ──────────────────────────────── */}
      <div className="px-4 sm:px-6 py-2 bg-slate-900/50 border-t border-slate-700/20 flex items-center gap-4 overflow-x-auto text-xs">
        <StatItem label="Türen" value={combination.doors_windows?.doors || "—"} />
        <StatItem label="Fenster" value={combination.doors_windows?.windows || "—"} />
        <StatItem label="Ebenen" value={combination.levels || "1"} />
        <StatItem label="Typ" value={combination.space_distribution?.layout?.split(" ")[0] || "—"} />
      </div>
    </div>
  );
}

function StatItem({ label, value }) {
  return (
    <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-slate-800/50 border border-slate-700/30">
      <span className="text-slate-500">{label}:</span>
      <span className="font-semibold text-amber-400">{value}</span>
    </div>
  );
}