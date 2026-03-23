import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { WALL_CONSTRUCTIONS } from "./interiorCalculator";

const GROUP_LABELS = {
  spanplatte: "Spanplatten weiß beschichtet",
  gipskarton: "Gipskarton",
  kombi:      "Kombi-Aufbau",
};

const GROUP_COLORS = {
  spanplatte: "amber",
  gipskarton: "blue",
  kombi:      "violet",
};

const colorMap = {
  amber:  { border: "border-amber-500/60",  bg: "bg-amber-500/10",  text: "text-amber-300",  badge: "bg-amber-500/20 text-amber-400"  },
  blue:   { border: "border-blue-500/60",   bg: "bg-blue-500/10",   text: "text-blue-300",   badge: "bg-blue-500/20 text-blue-400"    },
  violet: { border: "border-violet-500/60", bg: "bg-violet-500/10", text: "text-violet-300", badge: "bg-violet-500/20 text-violet-400" },
};

export default function WallConstructionPanel({ value, onChange }) {
  const [openGroups, setOpenGroups] = useState({ spanplatte: true, gipskarton: false, kombi: false });

  const groups = {};
  for (const [key, wc] of Object.entries(WALL_CONSTRUCTIONS)) {
    if (!groups[wc.group]) groups[wc.group] = [];
    groups[wc.group].push({ key, ...wc });
  }

  const selectedWc = WALL_CONSTRUCTIONS[value];

  return (
    <div className="space-y-2">
      {/* Selected summary */}
      {selectedWc && (
        <div className="bg-slate-800/60 border border-slate-600/40 rounded-lg px-3 py-2 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-200">{selectedWc.label}</p>
            <p className="text-[10px] text-slate-500">{selectedWc.thickness_mm} mm · {selectedWc.totalPriceM2} €/m²</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-500">Material + Befestigung + Montage</p>
            <p className="text-[10px] font-mono text-amber-400">
              {selectedWc.materialM2}+{selectedWc.fasteningM2}+{selectedWc.installM2} €/m²
            </p>
          </div>
        </div>
      )}

      {/* Groups */}
      {Object.entries(groups).map(([groupKey, items]) => {
        const color = colorMap[GROUP_COLORS[groupKey]] || colorMap.amber;
        const isOpen = openGroups[groupKey];
        return (
          <div key={groupKey} className="border border-slate-700/40 rounded-lg overflow-hidden">
            <button
              onClick={() => setOpenGroups(g => ({ ...g, [groupKey]: !isOpen }))}
              className="w-full flex items-center justify-between px-3 py-2 bg-slate-800/40 hover:bg-slate-800/60 transition-colors"
            >
              <span className="text-xs font-semibold text-slate-300">{GROUP_LABELS[groupKey]}</span>
              {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            {isOpen && (
              <div className="p-2 space-y-1.5 bg-slate-900/30">
                {items.map((wc) => {
                  const selected = value === wc.key;
                  return (
                    <button
                      key={wc.key}
                      onClick={() => onChange(wc.key)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg border transition-all ${
                        selected
                          ? `${color.border} ${color.bg} ${color.text}`
                          : "border-slate-700/40 bg-slate-800/30 text-slate-400 hover:text-slate-200 hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium">{wc.label}</p>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${selected ? color.badge : "bg-slate-700/40 text-slate-500"}`}>
                          {wc.totalPriceM2} €/m²
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mb-1.5">{wc.description}</p>
                      {/* Cost breakdown row */}
                      <div className="flex gap-2 flex-wrap">
                        <span className="text-[10px] bg-slate-700/40 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          Mat. {wc.materialM2} €
                        </span>
                        <span className="text-[10px] bg-slate-700/40 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          Befest. {wc.fasteningM2} €
                        </span>
                        <span className="text-[10px] bg-slate-700/40 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          Mont. {wc.installM2} €
                        </span>
                        <span className="text-[10px] bg-slate-700/40 text-slate-400 px-1.5 py-0.5 rounded">
                          {wc.thickness_mm} mm
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}