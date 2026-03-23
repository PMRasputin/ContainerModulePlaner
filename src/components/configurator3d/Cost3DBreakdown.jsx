import React from "react";
import { Box, Layers, Wrench, Truck, Zap, Droplets, Sofa, Minus, CreditCard, Clock, Package } from "lucide-react";

const fmt = n => n?.toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }) ?? "—";

function Row({ icon: Icon, label, value, sub, color, dim }) {
  if (!color) color = "bg-slate-700/30 text-slate-400";
  return (
    <div className={`flex items-center justify-between py-1.5 border-b border-slate-700/20 last:border-0 ${dim ? "opacity-30" : ""}`}>
      <div className="flex items-center gap-2">
        <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${color}`}>
          <Icon className="w-2.5 h-2.5" />
        </div>
        <div>
          <p className="text-xs text-slate-300">{label}</p>
          {sub && <p className="text-[10px] text-slate-500">{sub}</p>}
        </div>
      </div>
      <span className={`text-xs font-mono font-semibold shrink-0 ml-2 ${!value ? "text-slate-600" : "text-slate-200"}`}>
        {fmt(value)}
      </span>
    </div>
  );
}

export default function Cost3DBreakdown({ costs }) {
  if (!costs) return null;
  return (
    <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-4 backdrop-blur-sm">
      <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-3">Kostenübersicht</h2>

      <Row icon={Box}     label="Containerstruktur" value={costs.container_cost}   color="bg-amber-500/20 text-amber-400" />
      <Row icon={Package} label="Fenster & Türen"   value={costs.openings_cost}    color="bg-sky-500/20 text-sky-400"      dim={!costs.openings_cost} />
      <Row icon={Layers}  label="Dach"              value={costs.roof_cost}        color="bg-slate-500/20 text-slate-300"  dim={!costs.roof_cost} />
      <Row icon={Layers}  label="Boden"             value={costs.floor_cost}       color="bg-emerald-500/20 text-emerald-400" sub={costs.floorArea ? `${costs.floorArea} m²` : undefined} />
      <Row icon={Layers}  label="Wandverkleidung"   value={costs.walls_cost}       color="bg-violet-500/20 text-violet-400"   dim={!costs.walls_cost} />
      <Row icon={Minus}   label="Innenwände"        value={costs.inner_walls_cost} color="bg-slate-500/20 text-slate-300"     dim={!costs.inner_walls_cost} />
      <Row icon={Layers}  label="Decke"             value={costs.ceiling_cost}     color="bg-cyan-500/20 text-cyan-400" />
      <Row icon={Zap}     label="Elektrik"          value={costs.electric_cost}    color="bg-yellow-500/20 text-yellow-400"   dim={!costs.electric_cost} />
      <Row icon={Droplets}label="Sanitär"           value={costs.sanitary_cost}    color="bg-blue-500/20 text-blue-400"       dim={!costs.sanitary_cost} />
      <Row icon={Sofa}    label="Möbel"             value={costs.furniture_cost}   color="bg-pink-500/20 text-pink-400"       dim={!costs.furniture_cost} />

      <div className="mt-3 pt-2 border-t border-slate-700/40">
        <Row icon={Package} label="Materialkosten" value={costs.material_cost}  color="bg-slate-600/40 text-slate-300" />
        <Row icon={Wrench}  label="Arbeitskosten"  value={costs.labor_cost}     color="bg-blue-500/20 text-blue-400"
          sub={costs.totalHours ? `${costs.totalHours} Std.` : undefined} />
        <Row icon={Truck}   label="Transport"      value={costs.transport_cost} color="bg-orange-500/20 text-orange-400" />
      </div>

      <div className="mt-3 pt-3 border-t border-slate-600/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <CreditCard className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Gesamtpreis</p>
              {costs.totalHours > 0 && (
                <div className="flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5 text-slate-500" />
                  <span className="text-[10px] text-slate-500">{costs.totalHours} Std. Montage</span>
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