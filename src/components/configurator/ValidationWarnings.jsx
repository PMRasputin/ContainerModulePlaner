import React from "react";
import { AlertTriangle, XCircle, Wrench, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export default function ValidationWarnings({ conflicts, onFix, onFixAll }) {
  const [expanded, setExpanded] = useState(true);
  if (!conflicts || conflicts.length === 0) return null;

  const errors = conflicts.filter((c) => c.severity === "error");
  const warnings = conflicts.filter((c) => c.severity === "warning");

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-amber-500/10 transition-colors"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-sm font-semibold text-amber-300">
            {errors.length > 0 && `${errors.length} Fehler`}
            {errors.length > 0 && warnings.length > 0 && " · "}
            {warnings.length > 0 && `${warnings.length} Hinweis${warnings.length > 1 ? "e" : ""}`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {conflicts.length > 1 && expanded && (
            <button
              onClick={(e) => { e.stopPropagation(); onFixAll(); }}
              className="text-[10px] font-semibold bg-amber-500 hover:bg-amber-400 text-slate-900 px-2 py-1 rounded-md transition-colors"
            >
              Alle beheben
            </button>
          )}
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
        </div>
      </button>

      {/* Items */}
      {expanded && (
        <div className="divide-y divide-slate-800/60">
          {conflicts.map((conflict) => (
            <div key={conflict.id} className="flex items-start gap-3 px-4 py-2.5">
              {conflict.severity === "error"
                ? <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                : <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              }
              <div className="flex-1 min-w-0">
                <p className={`text-xs leading-relaxed ${conflict.severity === "error" ? "text-red-200" : "text-amber-200"}`}>
                  {conflict.message}
                </p>
              </div>
              {conflict.fix && (
                <button
                  onClick={() => onFix(conflict)}
                  className="shrink-0 flex items-center gap-1 text-[10px] font-semibold bg-slate-700 hover:bg-slate-600 text-slate-200 px-2 py-1 rounded-md transition-colors whitespace-nowrap"
                >
                  <Wrench className="w-2.5 h-2.5" />
                  {conflict.fix.label}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}