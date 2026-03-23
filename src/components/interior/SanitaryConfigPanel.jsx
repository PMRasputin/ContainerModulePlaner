import React from "react";
import { Droplets, Waves, ShowerHead, Flame } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

function SliderRow({ icon: Icon, label, value, min, max, onChange }) {
  return (
    <div className="space-y-2 py-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-sky-400" />
          <Label className="text-sm text-slate-300">{label}</Label>
        </div>
        <span className="text-sm font-mono font-bold text-sky-400 bg-sky-400/10 px-2 py-0.5 rounded">
          {value}
        </span>
      </div>
      <Slider value={[value]} onValueChange={(v) => onChange(v[0])} min={min} max={max} step={1}
        className="[&_[role=slider]]:bg-sky-400 [&_[role=slider]]:border-sky-500" />
    </div>
  );
}

function SwitchRow({ icon: Icon, label, checked, onChange, price }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-sky-400" />
        <Label className="text-sm text-slate-300">{label}</Label>
        {price > 0 && <span className="text-xs text-slate-500 ml-auto">+{price.toLocaleString("de-DE")} €</span>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange}
        className="data-[state=checked]:bg-sky-500" />
    </div>
  );
}

export default function SanitaryConfigPanel({ config, onChange }) {
  const u = (k, v) => onChange({ ...config, [k]: v });

  return (
    <div className="space-y-4 p-4">
      <div>
        <h3 className="text-xs font-semibold text-sky-400 uppercase tracking-widest mb-4">
          Sanitäreinrichtungen
        </h3>

        <SliderRow icon={Waves} label="Waschbecken" value={config.sinks_count || 0}
          min={0} max={4} onChange={(v) => u("sinks_count", v)} />

        <SliderRow icon={Droplets} label="WC / Toiletten" value={config.wc_count || 0}
          min={0} max={4} onChange={(v) => u("wc_count", v)} />

        <SliderRow icon={ShowerHead} label="Duschen" value={config.showers_count || 0}
          min={0} max={2} onChange={(v) => u("showers_count", v)} />

        <SliderRow icon={Droplets} label="Urinale (optional)" value={config.urinals_count || 0}
          min={0} max={2} onChange={(v) => u("urinals_count", v)} />
      </div>

      <div className="border-t border-slate-700/30 pt-4">
        <h3 className="text-xs font-semibold text-sky-400 uppercase tracking-widest mb-4">
          Wasser & Abwasser
        </h3>

        <SwitchRow icon={Flame} label="Boiler / Warmwasserbereiter" checked={config.has_boiler || false}
          price={450} onChange={(v) => u("has_boiler", v)} />

        <SliderRow icon={Waves} label="Wasseranschlüsse (Hähne)" value={config.water_outlets || 0}
          min={0} max={6} onChange={(v) => u("water_outlets", v)} />

        <SliderRow icon={Droplets} label="Abwasseranschlüsse" value={config.drainage_points || 0}
          min={0} max={6} onChange={(v) => u("drainage_points", v)} />
      </div>

      {/* Cost summary */}
      <div className="border-t border-slate-700/30 pt-4 bg-slate-800/50 rounded-lg p-3">
        <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Sanitär-Kosten</p>
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Waschbecken</span>
            <span className="text-sky-400 font-mono">{((config.sinks_count || 0) * 400).toLocaleString("de-DE")} €</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">WC</span>
            <span className="text-sky-400 font-mono">{((config.wc_count || 0) * 650).toLocaleString("de-DE")} €</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Duschen</span>
            <span className="text-sky-400 font-mono">{((config.showers_count || 0) * 1200).toLocaleString("de-DE")} €</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Urinale</span>
            <span className="text-sky-400 font-mono">{((config.urinals_count || 0) * 280).toLocaleString("de-DE")} €</span>
          </div>
          {config.has_boiler && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Boiler</span>
              <span className="text-sky-400 font-mono">450 €</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Wasser & Abwasser (Anschlüsse)</span>
            <span className="text-sky-400 font-mono">{(((config.water_outlets || 0) + (config.drainage_points || 0)) * 120).toLocaleString("de-DE")} €</span>
          </div>
        </div>
      </div>
    </div>
  );
}