import React from "react";
import { formatCurrency } from "./buildingCalculator";
import { Euro, Clock, Wrench } from "lucide-react";

export default function BuildingCostSummary({ costs }) {
  if (!costs || costs.module_count === 0) {
    return (
      <div className="text-center py-8 text-slate-500 text-sm">
        Keine Module hinzugefügt
      </div>
    );
  }

  return (
    <div className="bg-slate-900/70 rounded-xl border border-slate-700/50 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
        Kostenschätzung
      </h3>

      {/* Kostenzeilen */}
      <div className="space-y-2">
        <CostRow
          icon={Euro}
          label="Materialkosten"
          value={formatCurrency(costs.material_cost)}
          subtitle={`${costs.module_count} Module`}
        />
        {costs.connection_cost > 0 && (
          <CostRow
            icon={Wrench}
            label="Verbindungen & Montage"
            value={formatCurrency(costs.connection_cost)}
            highlight
          />
        )}
        <CostRow
          icon={Clock}
          label="Arbeitskosten"
          value={formatCurrency(costs.labor_cost)}
          subtitle={`${costs.labor_hours}h @ ${formatCurrency(costs.hourly_rate)}/h`}
        />
      </div>

      {/* Gesamtbetrag */}
      <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-500/30 rounded-lg p-3">
        <p className="text-xs text-slate-400 mb-1">Gesamtschätzung</p>
        <p className="text-2xl font-bold text-amber-400">
          {formatCurrency(costs.total_cost)}
        </p>
      </div>

      {/* Details */}
      <div className="grid grid-cols-2 gap-2 pt-2">
        <div className="bg-slate-800/50 rounded p-2 text-center">
          <p className="text-[10px] text-slate-500 mb-0.5">Module</p>
          <p className="font-semibold text-slate-200">{costs.module_count}</p>
        </div>
        <div className="bg-slate-800/50 rounded p-2 text-center">
          <p className="text-[10px] text-slate-500 mb-0.5">Montagezeit</p>
          <p className="font-semibold text-slate-200">{costs.labor_hours}h</p>
        </div>
      </div>

      {/* Hinweis */}
      <p className="text-[10px] text-slate-500 border-t border-slate-700/30 pt-2 mt-2">
        💡 Schätzung ohne Transport, Nebenkosten & Gewährleistung
      </p>
    </div>
  );
}

function CostRow({ icon: Icon, label, value, subtitle, highlight }) {
  return (
    <div className={`flex items-center justify-between p-2 rounded-lg ${
      highlight ? "bg-amber-500/10 border border-amber-500/20" : "bg-slate-800/30"
    }`}>
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${highlight ? "text-amber-400" : "text-slate-500"}`} />
        <div>
          <p className="text-xs font-semibold text-slate-200">{label}</p>
          {subtitle && <p className="text-[10px] text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <p className={`font-semibold text-sm ${highlight ? "text-amber-400" : "text-slate-300"}`}>
        {value}
      </p>
    </div>
  );
}