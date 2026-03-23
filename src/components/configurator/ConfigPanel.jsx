import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import {
  Box, DoorOpen, Grid2x2, Layers, Thermometer, Zap, Wind,
  Droplets, ShieldAlert, Briefcase, BellRing, Sun, ChevronRight
} from "lucide-react";
import { WINDOW_TYPES, DOOR_TYPES, getWindowType, getDoorType } from "./windowDoorTypes";
import ExteriorColorPicker from "./ExteriorColorPicker";
import MaterialSelector from "./MaterialSelector";

function SectionTitle({ children }) {
  return (
    <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-3 mt-6 first:mt-0">
      {children}
    </h3>
  );
}

function SliderField({ icon: Icon, label, value, min, max, onChange }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-slate-400" />
          <Label className="text-sm text-slate-300">{label}</Label>
        </div>
        <span className="text-sm font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
          {value}
        </span>
      </div>
      <Slider
        value={[value]}
        onValueChange={(v) => onChange(v[0])}
        min={min}
        max={max}
        step={1}
        className="[&_[role=slider]]:bg-amber-400 [&_[role=slider]]:border-amber-500"
      />
    </div>
  );
}

function SelectField({ icon: Icon, label, value, options, onChange }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" />
        <Label className="text-sm text-slate-300">{label}</Label>
      </div>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 focus:ring-amber-400/30 h-10">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-slate-800 border-slate-600">
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="text-slate-200 focus:bg-amber-400/20 focus:text-amber-100">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SwitchField({ icon: Icon, label, checked, onChange, price }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" />
        <Label className="text-sm text-slate-300">{label}</Label>
        {price && <span className="text-xs text-slate-500">+{price.toLocaleString("de-DE")} €</span>}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        className="data-[state=checked]:bg-amber-500"
      />
    </div>
  );
}

export default function ConfigPanel({ config, onChange }) {
  const update = (key, val) => onChange({ ...config, [key]: val });

  return (
    <div className="space-y-1">

      <SectionTitle>Projekt & Nutzung</SectionTitle>

      <SelectField
        icon={Briefcase}
        label="Nutzungstyp"
        value={config.usage_type || "buero"}
        onChange={(v) => update("usage_type", v)}
        options={[
          { value: "buero", label: "🏢 Bürocontainer" },
          { value: "lager", label: "📦 Lagercontainer" },
          { value: "wohnen", label: "🏠 Wohncontainer" },
          { value: "sanitaer", label: "🚿 Sanitärmodul" },
          { value: "technik", label: "⚙️ Technikmodul" },
        ]}
      />

      <SectionTitle>Container</SectionTitle>

      <SelectField
        icon={Box}
        label="Containergröße"
        value={config.container_size}
        onChange={(v) => update("container_size", v)}
        options={[
          { value: "10ft", label: "10ft — 2.99m × 2.44m" },
          { value: "20ft", label: "20ft — 6.06m × 2.44m" },
          { value: "40ft", label: "40ft — 12.19m × 2.44m" },
          { value: "sonder", label: "⚙️ Sondergröße" },
        ]}
      />

      {config.container_size === "sonder" && (
        <div className="grid grid-cols-2 gap-2 mt-2">
          <div className="space-y-1">
            <Label className="text-xs text-slate-400">Länge (m)</Label>
            <Input
              type="number"
              min={2}
              max={30}
              value={config.custom_length || ""}
              onChange={(e) => update("custom_length", parseFloat(e.target.value) || null)}
              className="bg-slate-800 border-slate-600 text-white h-9 text-sm"
              placeholder="z.B. 8"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-slate-400">Breite (m)</Label>
            <Input
              type="number"
              min={2}
              max={10}
              value={config.custom_width || ""}
              onChange={(e) => update("custom_width", parseFloat(e.target.value) || null)}
              className="bg-slate-800 border-slate-600 text-white h-9 text-sm"
              placeholder="z.B. 3"
            />
          </div>
        </div>
      )}

      <SectionTitle>Ausstattung</SectionTitle>

      <SliderField icon={DoorOpen} label="Türen" value={config.doors_count} min={0} max={6} onChange={(v) => update("doors_count", v)} />

      {config.doors_count > 0 && (() => {
        const doorType = getDoorType(config.door_type);
        return (
          <div className="ml-6 mb-2 space-y-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Türtyp</Label>
              <Select value={config.door_type || "standard"} onValueChange={(v) => {
                const dt = getDoorType(v);
                update("door_type", v);
              }}>
                <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  {DOOR_TYPES.map((dt) => (
                    <SelectItem key={dt.key} value={dt.key} className="text-slate-200 focus:bg-amber-400/20">
                      <span>{dt.label}</span>
                      <span className="text-slate-500 text-xs ml-1">({dt.width_mm}×{dt.height_mm} mm)</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3 text-xs text-slate-500 bg-slate-800/50 rounded px-2 py-1.5">
              <span>B: <span className="text-amber-400 font-mono">{doorType.width_mm} mm</span></span>
              <span>H: <span className="text-amber-400 font-mono">{doorType.height_mm} mm</span></span>
              <span className="text-slate-600">+{doorType.price.toLocaleString("de-DE")} €</span>
            </div>
          </div>
        );
      })()}

      <SliderField icon={Grid2x2} label="Fenster" value={config.windows_count} min={0} max={10} onChange={(v) => update("windows_count", v)} />

      {config.windows_count > 0 && (() => {
        const windowType = getWindowType(config.window_type);
        return (
          <div className="ml-6 mb-2 space-y-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-400">Fenstertyp</Label>
              <Select value={config.window_type || "standard"} onValueChange={(v) => update("window_type", v)}>
                <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  {WINDOW_TYPES.map((wt) => (
                    <SelectItem key={wt.key} value={wt.key} className="text-slate-200 focus:bg-amber-400/20">
                      <span>{wt.label}</span>
                      <span className="text-slate-500 text-xs ml-1">({wt.width_mm}×{wt.height_mm} mm)</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3 text-xs text-slate-500 bg-slate-800/50 rounded px-2 py-1.5">
              <span>B: <span className="text-sky-400 font-mono">{windowType.width_mm} mm</span></span>
              <span>H: <span className="text-sky-400 font-mono">{windowType.height_mm} mm</span></span>
              <span className="text-slate-600">+{windowType.price.toLocaleString("de-DE")} €</span>
            </div>
          </div>
        );
      })()}

      <SliderField icon={Layers} label="Innenwände" value={config.inner_walls_count} min={0} max={6} onChange={(v) => update("inner_walls_count", v)} />

      <SectionTitle>Materialien & Design</SectionTitle>

      <MaterialSelector config={config} onChange={onChange} />

      <SelectField
        icon={Thermometer}
        label="Dämmung"
        value={config.insulation}
        onChange={(v) => update("insulation", v)}
        options={[
          { value: "keine", label: "Keine Dämmung" },
          { value: "standard_mineralwolle", label: "Standard Mineralwolle (+800 €)" },
          { value: "premium_pu_schaum", label: "Premium PU-Schaum (+1.600 €)" },
          { value: "oeko_hanf", label: "Öko Hanfdämmung (+2.200 €)" },
        ]}
      />

      <SelectField
        icon={ChevronRight}
        label="Dach"
        value={config.roof_type || "standard_flachdach"}
        onChange={(v) => update("roof_type", v)}
        options={[
          { value: "standard_flachdach", label: "Standard Flachdach" },
          { value: "pultdach", label: "Pultdach (+800 €)" },
          { value: "satteldach", label: "Satteldach (+1.400 €)" },
          { value: "begruenung", label: "Dachbegrünung (+2.200 €)" },
        ]}
      />

      <SectionTitle>Zusatzoptionen</SectionTitle>

      <SwitchField icon={Zap} label="Elektrik-Installation" price={2200} checked={config.has_electrics} onChange={(v) => update("has_electrics", v)} />
      <SwitchField icon={Wind} label="Klimaanlage" price={3500} checked={config.has_climate} onChange={(v) => update("has_climate", v)} />
      <SwitchField icon={Droplets} label="Sanitär-Installation" price={2800} checked={config.has_plumbing} onChange={(v) => update("has_plumbing", v)} />
      <SwitchField icon={ShieldAlert} label="Brandschutz" price={1500} checked={config.has_fire_protection} onChange={(v) => update("has_fire_protection", v)} />
      <SwitchField icon={BellRing} label="Alarmanlage" price={1100} checked={config.has_alarm} onChange={(v) => update("has_alarm", v)} />
      <SwitchField icon={Sun} label="Solaranlage" price={4200} checked={config.has_solar} onChange={(v) => update("has_solar", v)} />
    </div>
  );
}