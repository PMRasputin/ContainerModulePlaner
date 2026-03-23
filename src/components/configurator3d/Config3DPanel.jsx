import React from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import AIAssistant from "../configurator/AIAssistant";

export default function Config3DPanel({ config, onChange }) {
  const update = (key, value) => onChange({ ...config, [key]: value });

  return (
    <div className="space-y-4">
      {/* KI-Assistent */}
      <AIAssistant
        config={config}
        onApplyRecommendations={(recommendations) => {
          onChange({ ...config, ...recommendations });
        }}
      />

      {/* Container Basis */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Container</h3>
        
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Nutzungstyp</Label>
          <Select value={config.usage_type || "buero"} onValueChange={(v) => update("usage_type", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="buero">Büro</SelectItem>
              <SelectItem value="lager">Lager</SelectItem>
              <SelectItem value="wohnen">Wohnen</SelectItem>
              <SelectItem value="sanitaer">Sanitär</SelectItem>
              <SelectItem value="technik">Technik</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Größe</Label>
          <Select value={config.size || "20ft"} onValueChange={(v) => update("size", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10ft">10 ft (3×2.4 m)</SelectItem>
              <SelectItem value="20ft">20 ft (6×2.4 m)</SelectItem>
              <SelectItem value="40ft">40 ft (12×2.4 m)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Fassadenfarbe</Label>
          <Select value={config.facade_color || "steel_gray"} onValueChange={(v) => update("facade_color", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="steel_gray">Stahl Grau</SelectItem>
              <SelectItem value="ral_7035">RAL 7035 Lichtgrau</SelectItem>
              <SelectItem value="ral_5010">RAL 5010 Enzianblau</SelectItem>
              <SelectItem value="ral_6005">RAL 6005 Moosgrün</SelectItem>
              <SelectItem value="ral_3000">RAL 3000 Feuerrot</SelectItem>
              <SelectItem value="ral_9005">RAL 9005 Schwarz</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Materialien */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Materialien</h3>
        
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Wandmaterial</Label>
          <Select value={config.wall_material || "standard_stahl"} onValueChange={(v) => update("wall_material", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard_stahl">Standard Stahl</SelectItem>
              <SelectItem value="sandwich_panel">Sandwich-Panel</SelectItem>
              <SelectItem value="holzverkleidung">Holzverkleidung</SelectItem>
              <SelectItem value="gipskarton">Gipskarton</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Dämmung</Label>
          <Select value={config.insulation || "keine"} onValueChange={(v) => update("insulation", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="keine">Keine</SelectItem>
              <SelectItem value="standard_mineralwolle">Standard Mineralwolle</SelectItem>
              <SelectItem value="premium_pu_schaum">Premium PU-Schaum</SelectItem>
              <SelectItem value="oeko_hanf">Öko Hanf</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Bodenmaterial</Label>
          <Select value={config.floor_material || "standard_sperrholz"} onValueChange={(v) => update("floor_material", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard_sperrholz">Standard Sperrholz</SelectItem>
              <SelectItem value="vinyl">Vinyl</SelectItem>
              <SelectItem value="epoxidharz">Epoxidharz</SelectItem>
              <SelectItem value="fliesen">Fliesen</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Dachtyp</Label>
          <Select value={config.roof_type || "standard_flachdach"} onValueChange={(v) => update("roof_type", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard_flachdach">Standard Flachdach</SelectItem>
              <SelectItem value="pultdach">Pultdach</SelectItem>
              <SelectItem value="satteldach">Satteldach</SelectItem>
              <SelectItem value="begruenung">Begrünung</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Öffnungen */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Öffnungen</h3>
        
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Türen</Label>
          <Input
            type="number"
            min="0"
            max="4"
            value={config.doors_count || 1}
            onChange={(e) => update("doors_count", parseInt(e.target.value) || 0)}
            className="h-8 text-xs bg-slate-800 border-slate-700"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Fenster</Label>
          <Input
            type="number"
            min="0"
            max="8"
            value={config.windows_count || 0}
            onChange={(e) => update("windows_count", parseInt(e.target.value) || 0)}
            className="h-8 text-xs bg-slate-800 border-slate-700"
          />
        </div>
      </div>

      {/* Raumaufteilung (Interior) */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Raumaufteilung</h3>
        
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Layout</Label>
          <Select value={config.room_layout || "open"} onValueChange={(v) => update("room_layout", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Offen</SelectItem>
              <SelectItem value="two_rooms">2 Räume</SelectItem>
              <SelectItem value="three_rooms">3 Räume</SelectItem>
              <SelectItem value="office">Büro</SelectItem>
              <SelectItem value="technical">Technik</SelectItem>
              <SelectItem value="sanitary">Sanitär</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Extra Innenwände</Label>
          <Input
            type="number"
            min="0"
            max="3"
            value={config.extra_inner_walls || 0}
            onChange={(e) => update("extra_inner_walls", parseInt(e.target.value) || 0)}
            className="h-8 text-xs bg-slate-800 border-slate-700"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Wandverkleidung</Label>
          <Select value={config.wall_cladding || "gipskarton"} onValueChange={(v) => update("wall_cladding", v)}>
            <SelectTrigger className="h-8 text-xs bg-slate-800 border-slate-700">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Keine</SelectItem>
              <SelectItem value="gipskarton">Gipskarton</SelectItem>
              <SelectItem value="holzverkleidung">Holzverkleidung</SelectItem>
              <SelectItem value="stahl">Stahl</SelectItem>
              <SelectItem value="sandwich">Sandwich</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Technische Ausstattung */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Ausstattung</h3>
        
        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Elektrik</Label>
          <Switch checked={config.has_electrics || false} onCheckedChange={(v) => update("has_electrics", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Klimaanlage</Label>
          <Switch checked={config.has_climate || false} onCheckedChange={(v) => update("has_climate", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Sanitär</Label>
          <Switch checked={config.has_plumbing || false} onCheckedChange={(v) => update("has_plumbing", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Brandschutz</Label>
          <Switch checked={config.has_fire_protection || false} onCheckedChange={(v) => update("has_fire_protection", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Alarmanlage</Label>
          <Switch checked={config.has_alarm || false} onCheckedChange={(v) => update("has_alarm", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Solar</Label>
          <Switch checked={config.has_solar || false} onCheckedChange={(v) => update("has_solar", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">LED-Beleuchtung</Label>
          <Switch checked={config.has_led || false} onCheckedChange={(v) => update("has_led", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Küche</Label>
          <Switch checked={config.has_kitchen || false} onCheckedChange={(v) => update("has_kitchen", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Bett</Label>
          <Switch checked={config.has_bed || false} onCheckedChange={(v) => update("has_bed", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">WC</Label>
          <Switch checked={config.has_wc || false} onCheckedChange={(v) => update("has_wc", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Waschbecken</Label>
          <Switch checked={config.has_sink || false} onCheckedChange={(v) => update("has_sink", v)} />
        </div>

        <div className="flex items-center justify-between py-1">
          <Label className="text-xs text-slate-300">Dusche</Label>
          <Switch checked={config.has_shower || false} onCheckedChange={(v) => update("has_shower", v)} />
        </div>
      </div>

      {/* Möblierung */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Möblierung</h3>
        
        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Schreibtische</Label>
          <Input
            type="number"
            min="0"
            max="5"
            value={config.desks_count || 0}
            onChange={(e) => update("desks_count", parseInt(e.target.value) || 0)}
            className="h-8 text-xs bg-slate-800 border-slate-700"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Regale</Label>
          <Input
            type="number"
            min="0"
            max="5"
            value={config.shelves_count || 0}
            onChange={(e) => update("shelves_count", parseInt(e.target.value) || 0)}
            className="h-8 text-xs bg-slate-800 border-slate-700"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-slate-300">Schränke</Label>
          <Input
            type="number"
            min="0"
            max="4"
            value={config.cabinets_count || 0}
            onChange={(e) => update("cabinets_count", parseInt(e.target.value) || 0)}
            className="h-8 text-xs bg-slate-800 border-slate-700"
          />
        </div>
      </div>
    </div>
  );
}