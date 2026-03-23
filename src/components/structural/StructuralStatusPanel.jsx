/**
 * StructuralStatusPanel — displays plausibility check results for the module layout.
 */
import React, { useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, ChevronDown, ChevronUp, Info } from "lucide-react";

const SEVERITY_CONFIG = {
  ok:      { icon: CheckCircle2,  color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30", label: "Plausibel" },
  warning: { icon: AlertTriangle, color: "text-amber-400",   bg: "bg-amber-500/10",   border: "border-amber-500/30",   label: "Prüfen"    },
  error:   { icon: XCircle,       color: "text-rose-400",    bg: "bg-rose-500/10",     border: "border-rose-500/30",     label: "Nicht zulässig" },
};

const CODE_LABELS = {
  FLOATING:           "Schwebendes Modul",
  NO_SUPPORT_LEVEL:   "Fehlende Ebene darunter",
  OVERHANG_EXCESSIVE: "Überhang unzulässig",
  OVERHANG_LARGE:     "Überhang prüfen",
  LARGE_SPAN:         "Große Spannweite",
  CUSTOM_SIZE:        "Sondermaß",
  OVERLAP:            "Kollision",
};

export function StatusBadge({ status, small = false }) {
  const cfg = SEVERITY_CONFIG[status] ?? SEVERITY_CONFIG.ok;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${cfg.color} ${cfg.bg} ${cfg.border} ${small ? "" : ""}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

export default function StructuralStatusPanel({ structuralCheck }) {
  const [expanded, setExpanded] = useState(false);
  const { issues, overallStatus } = structuralCheck;

  const cfg = SEVERITY_CONFIG[overallStatus];
  const Icon = cfg.icon;

  const errors   = issues.filter(i => i.severity === "error");
  const warnings = issues.filter(i => i.severity === "warning");

  return (
    <div className={`border rounded-xl overflow-hidden ${cfg.border}`}>
      {/* Header */}
      <button
        className={`w-full flex items-center justify-between px-3 py-2.5 ${cfg.bg} transition-colors hover:brightness-110`}
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${cfg.color}`} />
          <span className={`text-xs font-semibold ${cfg.color}`}>
            Statik-Plausibilität: {cfg.label}
          </span>
          {errors.length > 0 && (
            <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full px-1.5 py-0.5">
              {errors.length} Fehler
            </span>
          )}
          {warnings.length > 0 && (
            <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full px-1.5 py-0.5">
              {warnings.length} Hinweis{warnings.length !== 1 ? "e" : ""}
            </span>
          )}
        </div>
        {issues.length > 0 && (
          expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        )}
      </button>

      {/* Issue list */}
      {expanded && issues.length > 0 && (
        <div className="divide-y divide-slate-800/60 bg-slate-900/40">
          {issues.map((issue, idx) => {
            const iCfg = SEVERITY_CONFIG[issue.severity];
            const IIcon = iCfg.icon;
            return (
              <div key={idx} className={`flex items-start gap-2.5 px-3 py-2.5 ${iCfg.bg}`}>
                <IIcon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${iCfg.color}`} />
                <div className="min-w-0">
                  <p className={`text-[10px] font-semibold ${iCfg.color} mb-0.5`}>
                    {CODE_LABELS[issue.code] ?? issue.code}
                  </p>
                  <p className="text-[10px] text-slate-400 leading-snug">{issue.message}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* All clear */}
      {expanded && issues.length === 0 && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-emerald-500/5">
          <Info className="w-3.5 h-3.5 text-emerald-400" />
          <p className="text-[10px] text-emerald-400">
            Alle Module plausibel — kein Handlungsbedarf.
          </p>
        </div>
      )}

      {/* Disclaimer */}
      <div className="px-3 py-1.5 bg-slate-900/60 border-t border-slate-800/40">
        <p className="text-[9px] text-slate-600 leading-tight">
          ⚠ Diese Prüfung ersetzt keine prüffähige Tragwerksplanung. Für Baugenehmigungen ist ein Statiker erforderlich.
        </p>
      </div>
    </div>
  );
}