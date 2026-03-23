import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import {
  Box, LayoutGrid, Layers, Zap, Droplets, Sofa, Minus, ChevronRight,
  Lightbulb, ShieldCheck, Waves, FlameKindling, BedDouble, UtensilsCrossed,
  BookMarked, Armchair, PanelTop
} from "lucide-react";
import {
  ROOM_LAYOUTS, FLOOR_MATERIALS, WALL_CLADDINGS, CEILING_TYPES,
} from "./interiorCalculator";
import WallConstructionPanel from "./WallConstructionPanel";

function SectionTitle({ children }) {
  return (
    <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-3 mt-6 first:mt-0 flex items-center gap-2">
      {children}
    </h3>
  );
}

function SliderRow({ icon: Icon, label, value, min, max, onChange, unit = "" }) {
  return (
    <div className="space-y-2 py-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-slate-400" />
          <Label className="text-sm text-slate-300">{label}</Label>
        </div>
        <span className="text-sm font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
          {value}{unit}
        </span>
      </div>
      <Slider value={[value]} onValueChange={(v) => onChange(v[0])} min={min} max={max} step={1}
        className="[&_[role=slider]]:bg-amber-400 [&_[role=slider]]:border-amber-500" />
    </div>
  );
}

function SelectRow({ icon: Icon, label, value, options, onChange }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" />
        <Label className="text-sm text-slate-300">{label}</Label>
      </div>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 focus:ring-amber-400/30 h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-slate-800 border-slate-600">
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}
              className="text-slate-200 focus:bg-amber-400/20 focus:text-amber-100">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SwitchRow({ icon: Icon, label, checked, onChange, price }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" />
        <Label className="text-sm text-slate-300">{label}</Label>
        {price > 0 && <span className="text-xs text-slate-500">+{price.toLocaleString("de-DE")} €</span>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange}
        className="data-[state=checked]:bg-amber-500" />
    </div>
  );
}

export default function InteriorConfigPanel({ config, onChange, hideElectricSanitary = false, showOnlyFurniture = false }) {
  const u = (k, v) => onChange({ ...config, [k]: v });

  return (
    <div className="space-y-1">
      {/* Container Basis */}
      <SectionTitle><Box className="w-3.5 h-3.5" />Container</SectionTitle>
      <SelectRow icon={Box} label="Größe" value={config.container_size}
        onChange={(v) => u("container_size", v)}
        options={[
          { value: "10ft",   label: "10ft — 2.99m × 2.44m" },
          { value: "20ft",   label: "20ft — 6.06m × 2.44m" },
          { value: "40ft",   label: "40ft — 12.19m × 2.44m" },
          { value: "sonder", label: "⚙️ Sondergröße" },
        ]}
      />
      {config.container_size === "sonder" && (
        <div className="grid grid-cols-2 gap-2 mt-2">
          <div>
            <Label className="text-xs text-slate-400">Länge (m)</Label>
            <Input type="number" min={2} max={30} value={config.custom_length || ""}
              onChange={(e) => u("custom_length", parseFloat(e.target.value) || null)}
              className="bg-slate-800 border-slate-600 text-white h-9 text-sm mt-1" placeholder="z.B. 8" />
          </div>
          <div>
            <Label className="text-xs text-slate-400">Breite (m)</Label>
            <Input type="number" min={2} max={10} value={config.custom_width || ""}
              onChange={(e) => u("custom_width", parseFloat(e.target.value) || null)}
              className="bg-slate-800 border-slate-600 text-white h-9 text-sm mt-1" placeholder="z.B. 3" />
          </div>
        </div>
      )}

      {/* Raumaufteilung */}
      <SectionTitle><LayoutGrid className="w-3.5 h-3.5" />Raumaufteilung</SectionTitle>
      <div className="grid grid-cols-2 gap-1.5">
        {Object.entries(ROOM_LAYOUTS).map(([key, val]) => (
          <button key={key} onClick={() => u("room_layout", key)}
            className={`text-left px-3 py-2 rounded-lg border text-xs transition-all ${
              config.room_layout === key
                ? "border-amber-500/60 bg-amber-500/10 text-amber-300"
                : "border-slate-700/50 bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:border-slate-600"
            }`}>
            <p className="font-medium">{val.label}</p>
            <p className="text-slate-500 text-[10px] mt-0.5">{val.description}</p>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <SliderRow icon={Minus} label="Zusätzliche Innenwände" value={config.extra_inner_walls}
          min={0} max={4} onChange={(v) => u("extra_inner_walls", v)} />
      </div>

      {/* Boden */}
      <SectionTitle><Layers className="w-3.5 h-3.5" />Boden</SectionTitle>
      <div className="grid grid-cols-1 gap-1.5">
        {Object.entries(FLOOR_MATERIALS).map(([key, mat]) => (
          <button key={key} onClick={() => u("floor_material", key)}
            className={`flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-all ${
              config.floor_material === key
                ? "border-amber-500/60 bg-amber-500/10 text-amber-300"
                : "border-slate-700/50 bg-slate-800/40 text-slate-400 hover:text-slate-200"
            }`}>
            <span>{mat.label}</span>
            <span className="text-xs text-slate-500">{mat.priceM2} €/m²</span>
          </button>
        ))}
      </div>

      {/* Wandaufbau */}
      <SectionTitle><PanelTop className="w-3.5 h-3.5" />Wandaufbau</SectionTitle>
      <WallConstructionPanel
        value={config.wall_construction}
        onChange={(v) => u("wall_construction", v)}
      />

      {/* Decke */}
       {!showOnlyFurniture && (
         <>
           <SectionTitle><ChevronRight className="w-3.5 h-3.5" />Decke</SectionTitle>
           <div className="grid grid-cols-1 gap-1.5">
             {Object.entries(CEILING_TYPES).map(([key, c]) => (
               <button key={key} onClick={() => u("ceiling_type", key)}
                 className={`flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-all ${
                   config.ceiling_type === key
                     ? "border-amber-500/60 bg-amber-500/10 text-amber-300"
                     : "border-slate-700/50 bg-slate-800/40 text-slate-400 hover:text-slate-200"
                 }`}>
                 <span>{c.label}</span>
                 <span className="text-xs text-slate-500">{c.priceM2} €/m²</span>
               </button>
             ))}
           </div>
         </>
       )}

       {/* Elektrik - nur anzeigen wenn nicht hideElectricSanitary und nicht showOnlyFurniture */}
       {!hideElectricSanitary && !showOnlyFurniture && (
         <>
           <SectionTitle><Zap className="w-3.5 h-3.5" />Elektrik (Basic)</SectionTitle>
           <SliderRow icon={Zap} label="Steckdosen" value={config.sockets_count} min={0} max={20}
             onChange={(v) => u("sockets_count", v)} />
           <SliderRow icon={Lightbulb} label="Lichtschalter" value={config.switches_count} min={0} max={10}
             onChange={(v) => u("switches_count", v)} />
           <SwitchRow icon={Lightbulb} label="LED-Beleuchtung" checked={config.has_led} price={800} onChange={(v) => u("has_led", v)} />
           <SwitchRow icon={ShieldCheck} label="Sicherungskasten" checked={config.has_fuse_box} price={650} onChange={(v) => u("has_fuse_box", v)} />
           <p className="text-xs text-slate-500 italic pt-2">→ Details im Tab "Elektro"</p>
         </>
       )}

       {/* Sanitär - nur anzeigen wenn nicht hideElectricSanitary und nicht showOnlyFurniture */}
       {!hideElectricSanitary && !showOnlyFurniture && (
         <>
           <SectionTitle><Droplets className="w-3.5 h-3.5" />Sanitär (Basic)</SectionTitle>
           <SwitchRow icon={Waves} label="Waschbecken" checked={config.has_sink} price={400} onChange={(v) => u("has_sink", v)} />
           <SwitchRow icon={Droplets} label="WC" checked={config.has_wc} price={650} onChange={(v) => u("has_wc", v)} />
           <SwitchRow icon={Waves} label="Dusche" checked={config.has_shower} price={1200} onChange={(v) => u("has_shower", v)} />
           <SwitchRow icon={FlameKindling} label="Boiler" checked={config.has_boiler} price={450} onChange={(v) => u("has_boiler", v)} />
           <p className="text-xs text-slate-500 italic pt-2">→ Details im Tab "Sanitär"</p>
         </>
       )}

       {/* Möbel - nur anzeigen wenn nicht hideElectricSanitary oder wenn showOnlyFurniture */}
       {(!hideElectricSanitary || showOnlyFurniture) && (
         <>
           <SectionTitle><Sofa className="w-3.5 h-3.5" />Möbel</SectionTitle>
           <SliderRow icon={Armchair} label="Schreibtische" value={config.desks_count} min={0} max={10}
             onChange={(v) => u("desks_count", v)} />
           <SliderRow icon={BookMarked} label="Regale" value={config.shelves_count} min={0} max={8}
             onChange={(v) => u("shelves_count", v)} />
           <SliderRow icon={Layers} label="Schränke" value={config.cabinets_count} min={0} max={6}
             onChange={(v) => u("cabinets_count", v)} />
           <SwitchRow icon={UtensilsCrossed} label="Küchenzeile" checked={config.has_kitchen} price={2200} onChange={(v) => u("has_kitchen", v)} />
           <SwitchRow icon={BedDouble} label="Bett" checked={config.has_bed} price={600} onChange={(v) => u("has_bed", v)} />
         </>
       )}
       </div>
       );
       }