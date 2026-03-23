import React from "react";
import { Layers, Wrench, Package, Zap, Droplets, Sofa, Minus, Clock, CreditCard } from "lucide-react";

const fmt = (n) =>
  typeof n === "number"
    ? n.toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })
    : "—";

function CostRow({ icon: Icon, label, value, sub, color = "bg-slate-700/30 text-slate-400", dim = false }) {
  if (!value && value !== 0) return null;
  return (
    <div className={`flex items-center justify-between py-2 border-b border-slate-700/25 last:border-0 ${dim ? "opacity-40" : ""}`}>
      <div className="flex items-center gap-2.5">
        <div className={`w-6 h-6 rounded-md flex items-center justify-center ${color}`}>
          <Icon className="w-3 h-3" />
        </div>
        <div>
          <p className="text-sm text-slate-300">{label}</p>
          {sub && <p className="text-xs text-slate-500">{sub}</p>}
        </div>
      </div>
      <span className={`text-sm font-mono font-semibold ${value === 0 ? "text-slate-600" : "text-slate-200"}`}>
        {fmt(value)}
      </span>
    </div>
  );
}

export default function InteriorCostBreakdown({ costs, hourlyRate = 55 }) {
  if (!costs) return null;

  return (
    <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-5 backdrop-blur-sm">
      <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-4">
        Innenausbau — Kosten
      </h2>

      <div className="space-y-0">
        <CostRow icon={Layers}   label="Boden"             value={costs.floor_cost}       color="bg-emerald-500/20 text-emerald-400" sub={costs.floorArea ? `${costs.floorArea} m²` : undefined} />
        <CostRow icon={Layers}   label="Wandaufbau"        value={costs.wall_cost}         color="bg-blue-500/20 text-blue-400" sub={costs.wallCladdingArea ? `${costs.wallCladdingArea} m²` : undefined} />
        {costs.wall_material_cost > 0 && (
          <div className="pl-8 space-y-0 border-l border-slate-700/30 ml-3 mb-1">
            <CostRow icon={Package}  label="↳ Material"       value={costs.wall_material_cost}  color="bg-slate-700/30 text-slate-400" />
            <CostRow icon={Wrench}   label="↳ Befestigung"    value={costs.wall_fastening_cost} color="bg-slate-700/30 text-slate-400" />
            <CostRow icon={Wrench}   label="↳ Montage"        value={costs.wall_install_cost}   color="bg-slate-700/30 text-slate-400" />
          </div>
        )}
        <CostRow icon={Minus}    label="Innenwände"        value={costs.inner_walls_cost}  color="bg-slate-500/20 text-slate-400" dim={costs.inner_walls_cost === 0} />
        <CostRow icon={Package}  label="Decke"             value={costs.ceiling_cost}      color="bg-violet-500/20 text-violet-400" />
        <CostRow icon={Zap}      label="Elektrik"          value={costs.electric_cost}     color="bg-amber-500/20 text-amber-400" dim={costs.electric_cost === 0} />
        <CostRow icon={Droplets} label="Sanitär"           value={costs.sanitary_cost}     color="bg-cyan-500/20 text-cyan-400"   dim={costs.sanitary_cost === 0} />
        <CostRow icon={Sofa}     label="Möbel"             value={costs.furniture_cost}    color="bg-pink-500/20 text-pink-400"   dim={costs.furniture_cost === 0} />
      </div>

      <div className="mt-4 pt-3 border-t border-slate-700/40 space-y-0">
        <CostRow icon={Package} label="Materialkosten" value={costs.material_cost} color="bg-slate-700/40 text-slate-300" />
        <CostRow icon={Wrench}  label="Arbeitskosten"
          sub={costs.totalHours ? `${costs.totalHours} Std. × ${hourlyRate} €/h` : undefined}
          value={costs.labor_cost} color="bg-blue-500/20 text-blue-400" />
      </div>

      {/* Total */}
      <div className="mt-4 pt-3 border-t border-slate-600/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <CreditCard className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Gesamtkosten Innenausbau</p>
              {costs.totalHours > 0 && (
                <div className="flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span className="text-xs text-slate-500">{costs.totalHours} Std. Montage</span>
                </div>
              )}
            </div>
          </div>
          <span className="text-xl font-bold font-mono text-amber-400">{fmt(costs.total)}</span>
        </div>
      </div>
    </div>
  );
}