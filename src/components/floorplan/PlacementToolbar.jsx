import React from "react";
import { WINDOW_TYPES, DOOR_TYPES } from "@/components/configurator/windowDoorTypes";
import { X, MousePointer } from "lucide-react";

export default function PlacementToolbar({ mode, onStart, onCancel }) {
  return (
    <div className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Fenster &amp; Türen platzieren</span>
        {mode && (
          <button
            onClick={onCancel}
            className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 border border-rose-500/30 rounded px-2 py-0.5 transition-colors"
          >
            <X className="w-3 h-3" /> Abbrechen
          </button>
        )}
      </div>

      {mode && (
        <div className="mb-3 flex items-center gap-2 bg-amber-400/10 border border-amber-500/30 rounded-lg px-3 py-2">
          <MousePointer className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-xs text-amber-300">
            Klicken Sie auf eine Wand, um <strong>{mode.kind === "window" ? "Fenster" : "Tür"}</strong> zu platzieren
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {/* Fenster */}
        <div>
          <p className="text-[10px] font-medium text-sky-400 uppercase tracking-wider mb-1.5">Fenster</p>
          <div className="space-y-1">
            {WINDOW_TYPES.map((wt) => {
              const active = mode?.kind === "window" && mode?.type === wt.key;
              return (
                <button
                  key={wt.key}
                  onClick={() => active ? onCancel() : onStart("window", wt.key)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                    active
                      ? "bg-sky-500/20 border-sky-500/50 text-sky-200"
                      : "border-slate-700/50 text-slate-400 hover:border-sky-500/40 hover:text-sky-300 hover:bg-sky-500/10"
                  }`}
                >
                  <div className="font-medium">{wt.label}</div>
                  <div className="text-[10px] opacity-60">{wt.width_mm} mm</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Türen */}
        <div>
          <p className="text-[10px] font-medium text-amber-400 uppercase tracking-wider mb-1.5">Türen</p>
          <div className="space-y-1">
            {DOOR_TYPES.map((dt) => {
              const active = mode?.kind === "door" && mode?.type === dt.key;
              return (
                <button
                  key={dt.key}
                  onClick={() => active ? onCancel() : onStart("door", dt.key)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                    active
                      ? "bg-amber-500/20 border-amber-500/50 text-amber-200"
                      : "border-slate-700/50 text-slate-400 hover:border-amber-500/40 hover:text-amber-300 hover:bg-amber-500/10"
                  }`}
                >
                  <div className="font-medium">{dt.label}</div>
                  <div className="text-[10px] opacity-60">{dt.width_mm} mm</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}