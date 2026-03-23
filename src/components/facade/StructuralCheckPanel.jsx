import React, { useState, useMemo } from "react";
import { AlertTriangle, XCircle, CheckCircle2, ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import { validateStructure, getRealModules } from "@/lib/structuralValidator";

const LEVEL_STYLES = {
  error:   { icon: XCircle,       bg: "bg-red-950/60",    border: "border-red-700/50",    text: "text-red-300",    badge: "bg-red-800/60 text-red-200" },
  warning: { icon: AlertTriangle, bg: "bg-amber-950/60",  border: "border-amber-700/50",  text: "text-amber-300",  badge: "bg-amber-800/60 text-amber-200" },
  info:    { icon: CheckCircle2,  bg: "bg-emerald-950/60",border: "border-emerald-700/50",text: "text-emerald-300",badge: "bg-emerald-800/60 text-emerald-200" },
};

export default function StructuralCheckPanel({ config, modules = [] }) {
  const [expanded, setExpanded] = useState(true);
  
  const validation = useMemo(() => {
    return validateStructure(modules);
  }, [modules]);
  
  // Convert validation to result format
  const results = validation.modules
    .filter(m => !m.valid)
    .flatMap(m => m.issues.map((issue) => ({
      level: "error",
      message: `Modul "${m.id}"`,
      detail: issue
    })));

  const errors   = results.filter(r => r.level === "error").length;
  const warnings = results.filter(r => r.level === "warning").length;
  const allOk    = errors === 0 && warnings === 0;

  return (
    <div className="border border-slate-700/50 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-900/80 hover:bg-slate-800/60 transition-colors"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-300">Struktur-Validierung ({getRealModules(modules).length} Module)</span>
          <div className="flex gap-1">
            {errors > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-800/70 text-red-200 font-semibold">
                {errors} Fehler
              </span>
            )}
            {warnings > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-800/70 text-amber-200 font-semibold">
                {warnings} Warnung{warnings > 1 ? "en" : ""}
              </span>
            )}
            {allOk && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-800/70 text-emerald-200 font-semibold">
                OK
              </span>
            )}
          </div>
        </div>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
      </button>

      {/* Results list */}
      {expanded && (
        <div className="divide-y divide-slate-800/60">
          {results.map((r, i) => {
            const s = LEVEL_STYLES[r.level];
            const Icon = s.icon;
            return (
              <div key={i} className={`px-3.5 py-2.5 ${s.bg} flex gap-2.5`}>
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${s.text}`} />
                <div>
                  <div className={`text-xs font-semibold ${s.text}`}>{r.message}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{r.detail}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}