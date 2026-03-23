import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save, Plus, Trash2, Settings, Package, Euro, Warehouse, Palette, Zap } from "lucide-react";
import InventoryTab from "@/components/admin/InventoryTab";
import { toast } from "sonner";
import { DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";
import { Textarea } from "@/components/ui/textarea";

const SETTING_DEFS = [
  { key: "hourly_rate",       label: "Stundensatz Montage",       unit: "€/h",  description: "Lohnkosten pro Arbeitsstunde" },
  { key: "reserve_pct",       label: "Reserve / Zuschlag",        unit: "%",    description: "Prozentsatz auf Gesamtkosten" },
  { key: "transport_10ft",    label: "Transportkosten 10ft",      unit: "€",    description: "Pauschal pro Lieferung" },
  { key: "transport_20ft",    label: "Transportkosten 20ft",      unit: "€",    description: "Pauschal pro Lieferung" },
  { key: "transport_40ft",    label: "Transportkosten 40ft",      unit: "€",    description: "Pauschal pro Lieferung" },
  { key: "transport_sonder",  label: "Transportkosten Sonder",    unit: "€",    description: "Pauschal pro Lieferung" },
];

const CAT_LABELS = {
  wand: "Wand", boden: "Boden", daemmung: "Dämmung", dach: "Dach",
  tuer: "Tür", fenster: "Fenster", elektrik: "Elektrik", sanitaer: "Sanitär", sonstiges: "Sonstiges"
};
const QUALITY_LABELS = { standard: "Standard", mittel: "Mittel", premium: "Premium" };
const UNIT_LABELS = { m2: "m²", stueck: "Stück", lfm: "lfm", pauschal: "Pauschal" };

function SettingRow({ def, value, onSave }) {
  const [val, setVal] = useState(value ?? DEFAULT_SETTINGS[def.key] ?? 0);
  const [dirty, setDirty] = useState(false);

  return (
    <div className="flex items-center gap-4 py-3 border-b border-slate-700/40 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-200">{def.label}</p>
        <p className="text-xs text-slate-500">{def.description}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Input
          type="number"
          value={val}
          onChange={(e) => { setVal(parseFloat(e.target.value) || 0); setDirty(true); }}
          className="w-28 bg-slate-800 border-slate-600 text-white text-sm h-8"
        />
        <span className="text-xs text-slate-500 w-8">{def.unit}</span>
        <Button
          size="sm"
          disabled={!dirty}
          onClick={() => { onSave(def.key, val, def.label); setDirty(false); }}
          className="h-8 px-3 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold disabled:opacity-30"
        >
          <Save className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

export default function Admin() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("settings");
  const [newMat, setNewMat] = useState({
    name: "", category: "wand", price_per_unit: "", unit: "m2",
    weight_per_unit: "", quality_level: "standard", assembly_hours: "", description: ""
  });
  const [newColor, setNewColor] = useState({
    ral_code: "", ral_name: "", hex_color: "#475569", rgb_color: "rgb(71,85,105)", 
    color_group: "neutral", price_surcharge: 0, production_time_surcharge: 0, description: ""
  });
  const [newSpec, setNewSpec] = useState({
    spec_key: "", spec_name: "", spec_category: "dimensions", value: 0, unit: "", description: ""
  });
  const [newPreset, setNewPreset] = useState({
    preset_name: "", wall_material: "standard_stahl", insulation: "keine", floor_material: "standard_sperrholz",
    roof_type: "standard_flachdach", exterior_color: "7001", description: ""
  });

  const { data: settings = [], isLoading: loadingSettings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => base44.entities.AdminSettings.list(),
  });

  const { data: materials = [], isLoading: loadingMaterials } = useQuery({
    queryKey: ["materials"],
    queryFn: () => base44.entities.Material.list("-created_date"),
  });

  const { data: colors = [], isLoading: loadingColors } = useQuery({
    queryKey: ["colors"],
    queryFn: () => base44.entities.ColorOption.list("-created_date"),
  });

  const { data: specs = [], isLoading: loadingSpecs } = useQuery({
    queryKey: ["specs"],
    queryFn: () => base44.entities.TechnicalSpec.list("-created_date"),
  });

  const { data: presets = [], isLoading: loadingPresets } = useQuery({
    queryKey: ["presets"],
    queryFn: () => base44.entities.MaterialPreset.list("-created_date"),
  });

  const saveSetting = useMutation({
    mutationFn: async ({ key, value, label }) => {
      const existing = settings.find((s) => s.key === key);
      if (existing) return base44.entities.AdminSettings.update(existing.id, { value });
      return base44.entities.AdminSettings.create({ key, value, label });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-settings"] }); toast.success("Einstellung gespeichert"); },
  });

  const createMaterial = useMutation({
    mutationFn: () => base44.entities.Material.create({
      ...newMat,
      price_per_unit: parseFloat(newMat.price_per_unit) || 0,
      weight_per_unit: parseFloat(newMat.weight_per_unit) || 0,
      assembly_hours: parseFloat(newMat.assembly_hours) || 0,
      is_active: true,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["materials"] });
      toast.success("Material hinzugefügt");
      setNewMat({ name: "", category: "wand", price_per_unit: "", unit: "m2", weight_per_unit: "", quality_level: "standard", assembly_hours: "", description: "" });
    },
  });

  const deleteMaterial = useMutation({
    mutationFn: (id) => base44.entities.Material.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["materials"] }); toast.success("Material gelöscht"); },
  });

  const createColor = useMutation({
    mutationFn: () => base44.entities.ColorOption.create({
      ...newColor,
      price_surcharge: parseFloat(newColor.price_surcharge) || 0,
      production_time_surcharge: parseFloat(newColor.production_time_surcharge) || 0,
      is_active: true,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colors"] });
      toast.success("Farbe hinzugefügt");
      setNewColor({ ral_code: "", ral_name: "", hex_color: "#475569", rgb_color: "rgb(71,85,105)", color_group: "neutral", price_surcharge: 0, production_time_surcharge: 0, description: "" });
    },
  });

  const deleteColor = useMutation({
    mutationFn: (id) => base44.entities.ColorOption.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["colors"] }); toast.success("Farbe gelöscht"); },
  });

  const createSpec = useMutation({
    mutationFn: () => base44.entities.TechnicalSpec.create({
      ...newSpec,
      value: parseFloat(newSpec.value) || 0,
      is_active: true,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["specs"] });
      toast.success("Technische Spezifikation hinzugefügt");
      setNewSpec({ spec_key: "", spec_name: "", spec_category: "dimensions", value: 0, unit: "", description: "" });
    },
  });

  const deleteSpec = useMutation({
    mutationFn: (id) => base44.entities.TechnicalSpec.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["specs"] }); toast.success("Spezifikation gelöscht"); },
  });

  const createPreset = useMutation({
    mutationFn: () => base44.entities.MaterialPreset.create({
      ...newPreset,
      is_active: true,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["presets"] });
      toast.success("Material-Preset hinzugefügt");
      setNewPreset({ preset_name: "", wall_material: "standard_stahl", insulation: "keine", floor_material: "standard_sperrholz", roof_type: "standard_flachdach", exterior_color: "7001", description: "" });
    },
  });

  const deletePreset = useMutation({
    mutationFn: (id) => base44.entities.MaterialPreset.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["presets"] }); toast.success("Preset gelöscht"); },
  });

  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Admin <span className="text-amber-400">Bereich</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">Preise, Materialien und Einstellungen verwalten</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-slate-900/60 rounded-xl p-1 border border-slate-700/50 w-fit overflow-x-auto">
          {[
            { id: "settings",   label: "Einstellungen",   icon: Settings  },
            { id: "materials",  label: "Materialien",     icon: Package   },
            { id: "colors",     label: "Farben",          icon: Palette   },
            { id: "specs",      label: "Spezifikationen", icon: Zap       },
            { id: "presets",    label: "Presets",         icon: Package   },
            { id: "inventory",  label: "Bestand",         icon: Warehouse },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                activeTab === id ? "bg-amber-500/20 text-amber-400" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "settings" && (
          <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-6">
            <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Euro className="w-4 h-4" /> Kalkulations-Parameter
            </h2>
            {loadingSettings ? (
              <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-amber-400" /></div>
            ) : (
              SETTING_DEFS.map((def) => (
                <SettingRow
                  key={def.key}
                  def={def}
                  value={settingsMap[def.key]}
                  onSave={(key, value, label) => saveSetting.mutate({ key, value, label })}
                />
              ))
            )}
          </div>
        )}

        {activeTab === "colors" && (
          <div className="space-y-6">
            {/* Add new color */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-6">
              <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4" /> Neue Farbe
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <p className="text-xs text-slate-400 mb-1">RAL-Code *</p>
                  <Input value={newColor.ral_code} onChange={(e) => setNewColor({ ...newColor, ral_code: e.target.value })} placeholder="z.B. 7001" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">RAL-Name *</p>
                  <Input value={newColor.ral_name} onChange={(e) => setNewColor({ ...newColor, ral_name: e.target.value })} placeholder="z.B. Silbergrau" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Hex-Farbe</p>
                  <div className="flex items-center gap-2">
                    <Input type="color" value={newColor.hex_color} onChange={(e) => setNewColor({ ...newColor, hex_color: e.target.value })} className="bg-slate-800 border-slate-600 h-9 flex-1" />
                    <Input value={newColor.hex_color} onChange={(e) => setNewColor({ ...newColor, hex_color: e.target.value })} className="bg-slate-800 border-slate-600 text-white h-9 flex-1 text-xs" />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Farbgruppe</p>
                  <Select value={newColor.color_group} onValueChange={(v) => setNewColor({ ...newColor, color_group: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {["neutral", "blue", "green", "red", "brown", "yellow", "orange"].map(v => <SelectItem key={v} value={v} className="text-slate-200">{v.charAt(0).toUpperCase() + v.slice(1)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Preisaufschlag (€)</p>
                  <Input type="number" value={newColor.price_surcharge} onChange={(e) => setNewColor({ ...newColor, price_surcharge: e.target.value })} placeholder="0" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Produktionszeit (Tage)</p>
                  <Input type="number" value={newColor.production_time_surcharge} onChange={(e) => setNewColor({ ...newColor, production_time_surcharge: e.target.value })} placeholder="0" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-400 mb-1">Beschreibung</p>
                  <Input value={newColor.description} onChange={(e) => setNewColor({ ...newColor, description: e.target.value })} placeholder="Optional" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
              </div>
              <Button onClick={() => createColor.mutate()} disabled={!newColor.ral_code || !newColor.ral_name || createColor.isPending} className="mt-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold">
                <Plus className="w-4 h-4 mr-1.5" />
                Farbe hinzufügen
              </Button>
            </div>

            {/* Colors list */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-700/50">
                <h2 className="text-sm font-semibold text-slate-300">Verfügbare Farben ({colors.length})</h2>
              </div>
              {loadingColors ? (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-amber-400" /></div>
              ) : colors.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-sm">Noch keine Farben angelegt</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
                  {colors.map((c) => (
                    <div key={c.id} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/30">
                      <div className="w-10 h-10 rounded border-2 border-slate-600" style={{ backgroundColor: c.hex_color }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-200">{c.ral_name}</p>
                        <p className="text-xs text-slate-500">RAL {c.ral_code}</p>
                        {(c.price_surcharge > 0 || c.production_time_surcharge > 0) && (
                          <p className="text-xs text-amber-400 mt-1">
                            {c.price_surcharge > 0 && `+${c.price_surcharge}€ `}
                            {c.production_time_surcharge > 0 && `+${c.production_time_surcharge}d`}
                          </p>
                        )}
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => deleteColor.mutate(c.id)} className="h-7 w-7 p-0 text-slate-600 hover:text-red-400 hover:bg-red-400/10">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "specs" && (
          <div className="space-y-6">
            {/* Add new spec */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-6">
              <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4" /> Neue Spezifikation
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <p className="text-xs text-slate-400 mb-1">Schlüssel *</p>
                  <Input value={newSpec.spec_key} onChange={(e) => setNewSpec({ ...newSpec, spec_key: e.target.value })} placeholder="z.B. min_window_size" className="bg-slate-800 border-slate-600 text-white h-9 text-xs" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Name *</p>
                  <Input value={newSpec.spec_name} onChange={(e) => setNewSpec({ ...newSpec, spec_name: e.target.value })} placeholder="Minimum Fenstergröße" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Kategorie</p>
                  <Select value={newSpec.spec_category} onValueChange={(v) => setNewSpec({ ...newSpec, spec_category: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {["dimensions", "windows", "doors", "structure", "electrics", "climate", "materials"].map(v => <SelectItem key={v} value={v} className="text-slate-200">{v.charAt(0).toUpperCase() + v.slice(1)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Wert</p>
                  <Input type="number" value={newSpec.value} onChange={(e) => setNewSpec({ ...newSpec, value: e.target.value })} placeholder="0" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Einheit</p>
                  <Input value={newSpec.unit} onChange={(e) => setNewSpec({ ...newSpec, unit: e.target.value })} placeholder="mm, m, W/m², etc." className="bg-slate-800 border-slate-600 text-white h-9 text-xs" />
                </div>
                <div className="sm:col-span-3">
                  <p className="text-xs text-slate-400 mb-1">Beschreibung</p>
                  <Input value={newSpec.description} onChange={(e) => setNewSpec({ ...newSpec, description: e.target.value })} placeholder="Optional" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
              </div>
              <Button onClick={() => createSpec.mutate()} disabled={!newSpec.spec_key || !newSpec.spec_name || createSpec.isPending} className="mt-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold">
                <Plus className="w-4 h-4 mr-1.5" />
                Spezifikation hinzufügen
              </Button>
            </div>

            {/* Specs list */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-700/50">
                <h2 className="text-sm font-semibold text-slate-300">Technische Spezifikationen ({specs.length})</h2>
              </div>
              {loadingSpecs ? (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-amber-400" /></div>
              ) : specs.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-sm">Noch keine Spezifikationen angelegt</div>
              ) : (
                <div className="divide-y divide-slate-700/30">
                  {specs.map((s) => (
                    <div key={s.id} className="flex items-center gap-4 px-5 py-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-200">{s.spec_name}</p>
                        <p className="text-xs text-slate-500">{s.spec_key} · {s.spec_category}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-mono font-semibold text-amber-400">{s.value} {s.unit}</p>
                        {s.description && <p className="text-xs text-slate-500">{s.description}</p>}
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => deleteSpec.mutate(s.id)} className="h-7 w-7 p-0 text-slate-600 hover:text-red-400 hover:bg-red-400/10">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "presets" && (
          <div className="space-y-6">
            {/* Add new preset */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-6">
              <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4" /> Neues Material-Preset
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <p className="text-xs text-slate-400 mb-1">Preset-Name *</p>
                  <Input value={newPreset.preset_name} onChange={(e) => setNewPreset({ ...newPreset, preset_name: e.target.value })} placeholder="z.B. Standard Büro" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Wandmaterial</p>
                  <Select value={newPreset.wall_material} onValueChange={(v) => setNewPreset({ ...newPreset, wall_material: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {["standard_stahl", "sandwich_panel", "holzverkleidung", "gipskarton"].map(v => <SelectItem key={v} value={v} className="text-slate-200">{v.replace(/_/g, " ")}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Dämmung</p>
                  <Select value={newPreset.insulation} onValueChange={(v) => setNewPreset({ ...newPreset, insulation: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {["keine", "standard_mineralwolle", "premium_pu_schaum", "oeko_hanf"].map(v => <SelectItem key={v} value={v} className="text-slate-200">{v.replace(/_/g, " ")}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Bodenbelag</p>
                  <Select value={newPreset.floor_material} onValueChange={(v) => setNewPreset({ ...newPreset, floor_material: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {["standard_sperrholz", "vinyl", "epoxidharz", "fliesen"].map(v => <SelectItem key={v} value={v} className="text-slate-200">{v.replace(/_/g, " ")}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Dachart</p>
                  <Select value={newPreset.roof_type} onValueChange={(v) => setNewPreset({ ...newPreset, roof_type: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {["standard_flachdach", "pultdach", "satteldach", "begruenung"].map(v => <SelectItem key={v} value={v} className="text-slate-200">{v.replace(/_/g, " ")}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-400 mb-1">Beschreibung</p>
                  <Input value={newPreset.description} onChange={(e) => setNewPreset({ ...newPreset, description: e.target.value })} placeholder="Optional" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
              </div>
              <Button onClick={() => createPreset.mutate()} disabled={!newPreset.preset_name || createPreset.isPending} className="mt-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold">
                <Plus className="w-4 h-4 mr-1.5" />
                Preset hinzufügen
              </Button>
            </div>

            {/* Presets list */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-700/50">
                <h2 className="text-sm font-semibold text-slate-300">Material-Presets ({presets.length})</h2>
              </div>
              {loadingPresets ? (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-amber-400" /></div>
              ) : presets.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-sm">Noch keine Presets angelegt</div>
              ) : (
                <div className="divide-y divide-slate-700/30">
                  {presets.map((p) => (
                    <div key={p.id} className="flex items-center gap-4 px-5 py-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-200">{p.preset_name}</p>
                        <p className="text-xs text-slate-500 mt-1">Wand: {p.wall_material} · Boden: {p.floor_material} · Dach: {p.roof_type}</p>
                        {p.description && <p className="text-xs text-slate-400 mt-1">{p.description}</p>}
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => deletePreset.mutate(p.id)} className="h-7 w-7 p-0 text-slate-600 hover:text-red-400 hover:bg-red-400/10">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "inventory" && <InventoryTab />}

        {activeTab === "materials" && (
          <div className="space-y-6">
            {/* Add new material */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-6">
              <h2 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4" /> Neues Material
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <p className="text-xs text-slate-400 mb-1">Name *</p>
                  <Input value={newMat.name} onChange={(e) => setNewMat({ ...newMat, name: e.target.value })} placeholder="Materialname" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Kategorie</p>
                  <Select value={newMat.category} onValueChange={(v) => setNewMat({ ...newMat, category: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {Object.entries(CAT_LABELS).map(([v, l]) => <SelectItem key={v} value={v} className="text-slate-200 focus:bg-amber-400/20">{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Preis pro Einheit (€)</p>
                  <Input type="number" value={newMat.price_per_unit} onChange={(e) => setNewMat({ ...newMat, price_per_unit: e.target.value })} placeholder="0.00" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Einheit</p>
                  <Select value={newMat.unit} onValueChange={(v) => setNewMat({ ...newMat, unit: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {Object.entries(UNIT_LABELS).map(([v, l]) => <SelectItem key={v} value={v} className="text-slate-200 focus:bg-amber-400/20">{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Gewicht/Einheit (kg)</p>
                  <Input type="number" value={newMat.weight_per_unit} onChange={(e) => setNewMat({ ...newMat, weight_per_unit: e.target.value })} placeholder="0" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Montagezeit (h/Einheit)</p>
                  <Input type="number" value={newMat.assembly_hours} onChange={(e) => setNewMat({ ...newMat, assembly_hours: e.target.value })} placeholder="0" className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Qualitätsstufe</p>
                  <Select value={newMat.quality_level} onValueChange={(v) => setNewMat({ ...newMat, quality_level: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {Object.entries(QUALITY_LABELS).map(([v, l]) => <SelectItem key={v} value={v} className="text-slate-200 focus:bg-amber-400/20">{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-400 mb-1">Beschreibung</p>
                  <Input value={newMat.description} onChange={(e) => setNewMat({ ...newMat, description: e.target.value })} placeholder="Kurze Beschreibung..." className="bg-slate-800 border-slate-600 text-white h-9" />
                </div>
              </div>
              <Button
                onClick={() => createMaterial.mutate()}
                disabled={!newMat.name || createMaterial.isPending}
                className="mt-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Material hinzufügen
              </Button>
            </div>

            {/* Materials list */}
            <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-700/50">
                <h2 className="text-sm font-semibold text-slate-300">
                  Materialien ({materials.length})
                </h2>
              </div>
              {loadingMaterials ? (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-amber-400" /></div>
              ) : materials.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-sm">Noch keine Materialien angelegt</div>
              ) : (
                <div className="divide-y divide-slate-700/30">
                  {materials.map((m) => (
                    <div key={m.id} className="flex items-center gap-4 px-5 py-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-slate-200">{m.name}</p>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-400">{CAT_LABELS[m.category]}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${
                            m.quality_level === "premium" ? "bg-amber-500/20 text-amber-300" :
                            m.quality_level === "mittel" ? "bg-blue-500/20 text-blue-300" :
                            "bg-slate-700 text-slate-400"
                          }`}>{QUALITY_LABELS[m.quality_level]}</span>
                        </div>
                        {m.description && <p className="text-xs text-slate-500 mt-0.5 truncate">{m.description}</p>}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-mono font-semibold text-amber-400">
                          {(m.price_per_unit || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
                          <span className="text-xs text-slate-500 ml-1">/{UNIT_LABELS[m.unit]}</span>
                        </p>
                        {m.assembly_hours > 0 && <p className="text-xs text-slate-500">{m.assembly_hours}h Montage</p>}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteMaterial.mutate(m.id)}
                        className="h-7 w-7 p-0 text-slate-600 hover:text-red-400 hover:bg-red-400/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}