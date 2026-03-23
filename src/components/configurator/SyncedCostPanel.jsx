import React from "react";
import { TrendingUp, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * Synchronisierte Kosten-Übersicht
 * Aktualisiert sich in Echtzeit mit Floorplan, Modulen und Konfiguration
 */

export default function SyncedCostPanel({ costs, isDirty, lastSaved }) {
  if (!costs || !costs.summary) {
    return (
      <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl p-4 text-slate-500 text-sm">
        Keine Kostenberechnung verfügbar
      </div>
    );
  }

  const {
    structure = 0,
    materials = 0,
    labor = 0,
    transport = 0,
    contingency = 0,
    total = 0,
  } = costs.summary;

  const costBreakdown = [
    { label: "Struktur & Module", value: structure, icon: "🏗️" },
    { label: "Materialien", value: materials, icon: "📦" },
    { label: "Montage & Arbeit", value: labor, icon: "🔧" },
    { label: "Transport", value: transport, icon: "🚚" },
    { label: "Reserve (10%)", value: contingency, icon: "⚠️" },
  ];

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl p-4 space-y-4">
      {/* Header mit Status */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
          Kostenübersicht (Live)
        </h3>
        {isDirty && (
          <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30 text-xs">
            Wird gespeichert...
          </Badge>
        )}
        {!isDirty && lastSaved && (
          <Badge
            variant="outline"
            className="text-slate-400 text-xs border-slate-600/50"
          >
            Aktuell
          </Badge>
        )}
      </div>

      {/* Kostenaufschlüsselung */}
      <div className="space-y-2">
        {costBreakdown.map((item, idx) => {
          const percentage = total > 0 ? (item.value / total) * 100 : 0;

          return (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300 flex items-center gap-2">
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </span>
                <span className="font-bold text-amber-400 font-mono">
                  €{item.value.toLocaleString("de-DE")}
                </span>
              </div>
              <div className="h-1.5 bg-slate-800/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-400"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Gesamt */}
      <div className="border-t border-slate-700/30 pt-3 mt-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-200">Gesamtkosten</span>
          <div className="text-right">
            <div className="text-2xl font-bold text-amber-400 font-mono">
              €{total.toLocaleString("de-DE")}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              inklusive Reserve
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Save Info */}
      {lastSaved && (
        <div className="text-xs text-slate-500 bg-slate-800/30 rounded-lg p-2 flex items-center gap-2">
          <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full"></span>
          Gespeichert: {lastSaved.toLocaleTimeString("de-DE")}
        </div>
      )}
    </div>
  );
}