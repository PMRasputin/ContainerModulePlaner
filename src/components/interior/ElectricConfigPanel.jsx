import React from "react";
import { Zap, Lightbulb, ShieldCheck, Wifi } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

function SliderRow({ icon: Icon, label, value, min, max, onChange }) {
  return (
    <div className="space-y-2 py-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-amber-400" />
          <Label className="text-sm text-slate-300">{label}</Label>
        </div>
        <span className="text-sm font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
          {value}
        </span>
      </div>
      <Slider value={[value]} onValueChange={(v) => onChange(v[0])} min={min} max={max} step={1}
        className="[&_[role=slider]]:bg-amber-400 [&_[role=slider]]:border-amber-500" />
    </div>
  );
}

function SwitchRow({ icon: Icon, label, checked, onChange, price }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-amber-400" />
        <Label className="text-sm text-slate-300">{label}</Label>
        {price > 0 && <span className="text-xs text-slate-500 ml-auto">+{price.toLocaleString("de-DE")} €</span>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange}
        className="data-[state=checked]:bg-amber-500" />
    </div>
  );
}

export default function ElectricConfigPanel({ config, onChange }) {
  const u = (k, v) => onChange({ ...config, [k]: v });

  return (
    <div className="space-y-4 p-4">
      <div>
        <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-4">
          Elektrik & Beleuchtung
        </h3>

        <SliderRow icon={Zap} label="Steckdosen (Standard)" value={config.sockets_count || 0}
          min={0} max={20} onChange={(v) => u("sockets_count", v)} />

        <SliderRow icon={Lightbulb} label="Lichtschalter" value={config.switches_count || 0}
          min={0} max={10} onChange={(v) => u("switches_count", v)} />

        <SliderRow icon={Lightbulb} label="LED-Leuchten / Punkte" value={config.led_points_count || 0}
          min={0} max={12} onChange={(v) => u("led_points_count", v)} />

        <SliderRow icon={Wifi} label="Netzwerk / LAN Anschlüsse" value={config.network_sockets || 0}
          min={0} max={8} onChange={(v) => u("network_sockets", v)} />

        <SwitchRow icon={ShieldCheck} label="Sicherungskasten" checked={config.has_fuse_box || false}
          price={650} onChange={(v) => u("has_fuse_box", v)} />
      </div>

      <div className="border-t border-slate-700/30 pt-4">
        <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-4">
          Klimatechnik (optional)
        </h3>
        <SwitchRow icon={Zap} label="Klimaanlage / Wärmepumpe" checked={config.has_climate || false}
          price={3500} onChange={(v) => u("has_climate", v)} />
      </div>

      {/* Cost summary */}
      <div className="border-t border-slate-700/30 pt-4 bg-slate-800/50 rounded-lg p-3">
        <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Elektro-Kosten</p>
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Steckdosen</span>
            <span className="text-amber-400 font-mono">{((config.sockets_count || 0) * 85).toLocaleString("de-DE")} €</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Schalter</span>
            <span className="text-amber-400 font-mono">{((config.switches_count || 0) * 45).toLocaleString("de-DE")} €</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">LED-Leuchten</span>
            <span className="text-amber-400 font-mono">{((config.led_points_count || 0) * 120).toLocaleString("de-DE")} €</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Netzwerk</span>
            <span className="text-amber-400 font-mono">{((config.network_sockets || 0) * 95).toLocaleString("de-DE")} €</span>
          </div>
          {config.has_fuse_box && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Sicherungskasten</span>
              <span className="text-amber-400 font-mono">650 €</span>
            </div>
          )}
          {config.has_climate && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Klimaanlage</span>
              <span className="text-amber-400 font-mono">3.500 €</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}