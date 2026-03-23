import React from "react";
import { Minus, Zap, Droplets, Sofa, MousePointer } from "lucide-react";
import { INTERIOR_ELEMENTS } from "./InteriorFloorplanWorkspace";

const GROUPS = [
  {
    id: "wall",
    label: "Innenwände",
    icon: Minus,
    color: "text-slate-400",
    tools: ["inner_wall"],
  },
  {
    id: "electric",
    label: "Elektro",
    icon: Zap,
    color: "text-amber-400",
    tools: ["socket", "switch", "led_point", "network"],
  },
  {
    id: "sanitary",
    label: "Sanitär",
    icon: Droplets,
    color: "text-sky-400",
    tools: ["wc", "sink", "shower"],
  },
  {
    id: "furniture",
    label: "Möbel",
    icon: Sofa,
    color: "text-violet-400",
    tools: ["desk", "shelf", "cabinet"],
  },
];

export default function InteriorToolPalette({ activeTool, onSelect }) {
  return (
    <div className="space-y-3">
      {/* Cursor / select mode */}
      <button
        onClick={() => onSelect(null)}
        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
          !activeTool
            ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
            : "border-slate-700/40 text-slate-400 hover:text-slate-200 hover:border-slate-600"
        }`}>
        <MousePointer className="w-3.5 h-3.5" />
        Auswählen / Verschieben
      </button>

      {/* Tool groups */}
      {GROUPS.map(({ id, label, icon: GroupIcon, color, tools }) => (
        <div key={id}>
          <div className={`flex items-center gap-1.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider ${color}`}>
            <GroupIcon className="w-3 h-3" />
            {label}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {tools.map((key) => {
              const def = INTERIOR_ELEMENTS[key];
              if (!def) return null;
              const isActive = activeTool === key;
              return (
                <button
                  key={key}
                  onClick={() => onSelect(isActive ? null : key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all text-left ${
                    isActive
                      ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                      : "border-slate-700/40 bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:border-slate-600"
                  }`}>
                  <span className="text-sm leading-none">{def.icon || "•"}</span>
                  <div>
                    <p className="leading-tight">{def.label}</p>
                    <p className="text-[9px] text-slate-500 leading-tight">€{def.cost}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}