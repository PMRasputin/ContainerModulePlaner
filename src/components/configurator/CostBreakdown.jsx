import React from "react";
import { Wallet, Wrench, Truck, ShieldCheck, Clock, Calendar, TrendingUp } from "lucide-react";

function CostRow({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-700/50 last:border-0">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <span className="text-sm text-slate-300">{label}</span>
          {sub && <p className="text-xs text-slate-500">{sub}</p>}
        </div>
      </div>
      <span className="text-sm font-mono font-semibold text-slate-100">
        {value.toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
      </span>
    </div>
  );
}

export default function CostBreakdown({ costs, settings }) {
  const reservePct = settings?.reserve_pct || 10;
  return (
    <div className="bg-slate-900/50 rounded-2xl border border-slate-700/50 p-5 backdrop-blur-sm">
      <h3 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-4">
        Kostenschätzung
      </h3>

      <CostRow icon={Wallet} label="Materialkosten" value={costs.material} color="bg-amber-500/20 text-amber-400" />
      <CostRow
        icon={Wrench}
        label="Arbeitskosten"
        sub={costs.assemblyHours ? `${costs.assemblyHours} Std. × ${settings?.hourly_rate || 55} €/h` : undefined}
        value={costs.labor}
        color="bg-blue-500/20 text-blue-400"
      />
      <CostRow icon={Truck} label="Transportkosten" value={costs.transport} color="bg-emerald-500/20 text-emerald-400" />
      <CostRow icon={ShieldCheck} label={`Reserve (${reservePct} %)`} value={costs.reserve} color="bg-purple-500/20 text-purple-400" />

      {(costs.assemblyHours > 0 || costs.floorArea > 0) && (
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-700/30">
          {costs.assemblyHours > 0 && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-xs text-slate-500">{costs.assemblyHours} Std. Montage</span>
            </div>
          )}
          {costs.floorArea > 0 && (
            <span className="text-xs text-slate-500">{costs.floorArea} m² Grundfläche</span>
          )}
        </div>
      )}

      {/* Lieferzeit-Schätzung */}
      {costs.deliveryWeeks !== undefined && (
        <div className="mt-4 pt-4 border-t border-slate-700/30">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-300">Geschätzte Lieferzeit</span>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-amber-400">
                {costs.deliveryWeeks > 0 && `${costs.deliveryWeeks} ${costs.deliveryWeeks === 1 ? "Woche" : "Wochen"}`}
                {costs.deliveryDays > 0 && ` ${costs.deliveryDays} ${costs.deliveryDays === 1 ? "Tag" : "Tage"}`}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">ab Bestelleingang</div>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2 p-2 rounded-lg bg-slate-800/50">
            <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs text-slate-400">
              Produktionsauslastung: <span className={`font-semibold ${costs.productionLoad > 80 ? "text-orange-400" : costs.productionLoad > 65 ? "text-yellow-400" : "text-green-400"}`}>{costs.productionLoad}%</span>
            </span>
          </div>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-amber-500/30">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-200">Gesamtkosten</span>
          <span className="text-2xl font-bold text-amber-400 font-mono">
            {costs.total.toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
          </span>
        </div>
      </div>
    </div>
  );
}