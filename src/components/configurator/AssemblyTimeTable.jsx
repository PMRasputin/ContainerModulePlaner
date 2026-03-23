/**
 * AssemblyTimeTable — Shows the deterministic assembly time breakdown
 * per module, stacking seams, and overall totals.
 */
import React, { useState } from "react";
import { Clock, Layers, ChevronDown, ChevronRight, AlertTriangle, Users, Calendar, Cpu } from "lucide-react";
import { calculateAssemblyTime } from "@/utils/assemblyTimeCalculator";

const LEVEL_COLORS = ["text-amber-400", "text-indigo-400", "text-emerald-400"];
const LEVEL_BG     = ["bg-amber-500/10 border-amber-500/30", "bg-indigo-500/10 border-indigo-500/30", "bg-emerald-500/10 border-emerald-500/30"];
const LEVEL_LABELS = ["EG", "1. OG", "2. OG"];

function SummaryCard({ icon: Icon, label, value, sub, color = "text-amber-400" }) {
  return (
    <div className="bg-slate-800/50 border border-slate-700/40 rounded-xl p-3 text-center">
      <Icon className={`w-4 h-4 mx-auto mb-1 ${color}`} />
      <p className={`text-base font-bold font-mono ${color}`}>{value}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
      {sub && <p className="text-[9px] text-slate-600 mt-0.5">{sub}</p>}
    </div>
  );
}

function ModuleRow({ row, idx }) {
  const [open, setOpen] = useState(false);
  const lvColor = LEVEL_COLORS[row.levelNum] ?? "text-slate-400";
  const lvBg    = LEVEL_BG[row.levelNum]    ?? "bg-slate-500/10 border-slate-500/30";

  return (
    <>
      <tr
        className="border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors cursor-pointer"
        onClick={() => setOpen(v => !v)}
      >
        <td className="px-3 py-2.5 text-[11px] text-slate-400 font-mono">{idx + 1}</td>
        <td className="px-3 py-2.5">
          <span className="text-xs font-semibold text-slate-200">{row.type}</span>
          {row.isCustom && (
            <span className="ml-1.5 text-[9px] bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30 rounded px-1.5 py-0.5">CUSTOM</span>
          )}
        </td>
        <td className="px-3 py-2.5">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${lvBg} ${lvColor}`}>
            {row.level}
          </span>
        </td>
        <td className="px-3 py-2.5 text-right">
          <span className="text-[10px] font-mono text-slate-400">×{row.levelMultiplier.toFixed(2)}</span>
        </td>
        <td className="px-3 py-2.5 text-right">
          <span className="text-xs font-bold font-mono text-amber-400">{row.hours} h</span>
        </td>
        <td className="px-3 py-2.5 text-right">
          <span className="text-[11px] font-mono text-slate-300">{row.workers} MA</span>
        </td>
        <td className="px-3 py-2.5 text-right">
          <span className="text-[11px] font-mono text-slate-300">{row.days} T</span>
        </td>
        <td className="px-3 py-2.5 text-center text-slate-600">
          {open ? <ChevronDown className="w-3 h-3 inline" /> : <ChevronRight className="w-3 h-3 inline" />}
        </td>
      </tr>
      {open && (
        <tr className="bg-slate-900/60">
          <td colSpan={8} className="px-6 py-3">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Aufschlüsselung</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
              {row.breakdown.map((b, i) => (
                <div key={i} className="flex items-center justify-between bg-slate-800/50 rounded px-2 py-1.5 gap-2">
                  <span className="text-[10px] text-slate-400 truncate">{b.task}</span>
                  <span className="text-[10px] font-mono text-amber-300 shrink-0">{Math.round(b.h * 10) / 10} h</span>
                </div>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function AssemblyTimeTable({ modules, config }) {
  const result = calculateAssemblyTime(modules, config);
  const { rows, seams, totals, complexity, complexityScore } = result;

  if (!modules || modules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10 text-slate-500">
        <Layers className="w-8 h-8 opacity-30" />
        <p className="text-sm">Keine Module vorhanden</p>
        <p className="text-xs text-center max-w-xs">Füge Module im Grundriss-Editor hinzu, um die Montagezeit zu berechnen.</p>
      </div>
    );
  }

  const levels = [...new Set(modules.map(m => m.level ?? 0))].sort();
  const isMultiStorey = levels.length > 1;

  return (
    <div className="space-y-4">

      {/* Complexity banner */}
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${complexity.bg}`}>
        <Cpu className={`w-4 h-4 shrink-0 ${complexity.color}`} />
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold ${complexity.color}`}>
            Strukturkomplexität: {complexity.label}
            <span className="ml-2 font-mono text-[10px] opacity-60">(Score {complexityScore}/100)</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {isMultiStorey
              ? `${levels.length} Geschosse · Stapelungszuschläge aktiv`
              : "Eingeschossig · Basisaufwand"}
            {modules.some(m => m.type === "custom") && " · Sondermaße inkl."}
          </p>
        </div>
        {isMultiStorey && (
          <div className="flex items-center gap-1 shrink-0">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[10px] text-amber-400 font-medium">Stapelung erhöht Montagezeit</span>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <SummaryCard icon={Clock}    label="Gesamtaufwand"  value={`${totals.totalHours} h`}     sub="inkl. Verbindungen"          color="text-amber-400" />
        <SummaryCard icon={Calendar} label="Arbeitstage"    value={`${totals.totalDays} AT`}      sub={`~${totals.calendarDays} KT mit Puffer`} color="text-blue-400"  />
        <SummaryCard icon={Users}    label="Max. MA"        value={`${totals.peakWorkers} Pers.`} sub="Spitzenauslastung"            color="text-indigo-400"/>
        <SummaryCard icon={Layers}   label="Nahtaufwand"    value={`${seams.totalHours} h`}       sub={`${seams.stacking}× Stapel · ${seams.horizontal}× seitl.`} color="text-emerald-400" />
      </div>

      {/* Stacking impact — only when multi-storey */}
      {isMultiStorey && (
        <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-xl p-3 space-y-2">
          <p className="text-[10px] font-semibold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" /> Einfluss der Stapelung
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {levels.map(lv => {
              const lvMods = rows.filter(r => r.levelNum === lv);
              const lvHours = lvMods.reduce((s, r) => s + r.hours, 0);
              const mul = [1.0, 1.35, 1.70][lv] ?? 1.8;
              const baseHours = lvHours / mul;
              const surchargeH = lvHours - baseHours;
              return (
                <div key={lv} className={`rounded-lg border p-2.5 ${LEVEL_BG[lv] ?? ""}`}>
                  <p className={`text-[10px] font-bold mb-1 ${LEVEL_COLORS[lv] ?? ""}`}>{LEVEL_LABELS[lv] ?? `Level ${lv}`}</p>
                  <div className="space-y-0.5 text-[10px] text-slate-400">
                    <div className="flex justify-between"><span>Basisaufwand</span><span className="font-mono">{Math.round(baseHours * 10) / 10} h</span></div>
                    <div className="flex justify-between"><span>Stockwerk-Zuschlag ×{mul.toFixed(2)}</span><span className="font-mono text-amber-300">+{Math.round(surchargeH * 10) / 10} h</span></div>
                    <div className="flex justify-between border-t border-slate-700/50 pt-0.5 mt-0.5 font-semibold text-slate-200">
                      <span>Gesamt</span><span className="font-mono">{Math.round(lvHours * 10) / 10} h</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[9px] text-slate-600">
            Stapelung erhöht den Aufwand durch Kranarbeit, erhöhte Sicherheitsanforderungen und erschwerter Ausrichtung auf höheren Ebenen.
          </p>
        </div>
      )}

      {/* Seam details */}
      {(seams.horizontal > 0 || seams.stacking > 0) && (
        <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-3">
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Verbindungsaufwand</p>
          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <div className="space-y-1">
              <p className="text-slate-500">Seitliche Verbindungen</p>
              <p className="font-mono text-slate-200">{seams.horizontal}× à 1.2 h = <span className="text-amber-400 font-bold">{seams.hoursHorizontal} h</span></p>
            </div>
            <div className="space-y-1">
              <p className="text-slate-500">Stapelanschlüsse</p>
              <p className="font-mono text-slate-200">{seams.stacking}× à 3.5 h = <span className="text-indigo-400 font-bold">{seams.hoursStacking} h</span></p>
            </div>
          </div>
        </div>
      )}

      {/* Per-module table */}
      <div className="overflow-x-auto rounded-xl border border-slate-700/50">
        <table className="w-full text-left" style={{ minWidth: "640px" }}>
          <thead>
            <tr className="bg-slate-800/80 border-b border-slate-700/60">
              {["#", "Modultyp", "Ebene", "Faktor", "Aufwand", "Mitarb.", "Tage", ""].map((h, i) => (
                <th key={i} className={`px-3 py-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider ${i >= 3 ? "text-right" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <ModuleRow key={row.moduleId} row={row} idx={idx} />
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-800/60 border-t-2 border-slate-600/60">
              <td colSpan={4} className="px-3 py-2.5 text-[10px] font-semibold text-slate-400 uppercase">
                Gesamt ({modules.length} Module + {seams.horizontal + seams.stacking} Nähte)
              </td>
              <td className="px-3 py-2.5 text-right">
                <span className="text-sm font-bold font-mono text-amber-400">{totals.totalHours} h</span>
              </td>
              <td className="px-3 py-2.5 text-right">
                <span className="text-[11px] font-mono text-slate-300">{totals.peakWorkers} MA</span>
              </td>
              <td className="px-3 py-2.5 text-right">
                <span className="text-[11px] font-mono text-slate-300">{totals.totalDays} AT</span>
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Footnote */}
      <p className="text-[9px] text-slate-600 px-1">
        AT = Arbeitstage (8h/Tag). KT = Kalendertage inkl. 25 % Puffer für Wetter, Logistik und Koordination.
        Werte sind Schätzwerte und ersetzen keine detaillierte Planung durch einen Bauleiter.
      </p>
    </div>
  );
}