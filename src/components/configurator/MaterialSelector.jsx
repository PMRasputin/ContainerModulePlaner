import React, { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Palette, Package, Grid3x3 } from "lucide-react";

const FLOOR_MATERIALS = [
  { key: "standard_sperrholz", label: "Standard Sperrholz", color: "#8B7355", price: 0, preview: "Helles Holz" },
  { key: "vinyl", label: "Vinyl (Grau)", color: "#8B8B8B", price: 600, preview: "Grauer Kunststoff" },
  { key: "epoxidharz", label: "Epoxidharz (Dunkelgrau)", color: "#4A4A4A", price: 1200, preview: "Glatte Fläche" },
  { key: "fliesen", label: "Fliesen (Hell)", color: "#D3D3D3", price: 1500, preview: "Keramisch" },
];

const WALL_MATERIALS = [
  { key: "standard_stahl", label: "Standard Stahl", color: "#36454F", price: 0, preview: "Metallisch" },
  { key: "sandwich_panel", label: "Sandwich-Paneel", color: "#5C6E7F", price: 1200, preview: "Sandwich-Struktur" },
  { key: "holzverkleidung", label: "Holzverkleidung", color: "#A0826D", price: 1800, preview: "Warmes Holz" },
  { key: "gipskarton", label: "Gipskarton", color: "#F5F5F5", price: 900, preview: "Weiße Wand" },
];

const FACADE_COLORS = [
  { key: "ral_7035", label: "RAL 7035 (Hellgrau)", hex: "#D3D3D3" },
  { key: "ral_7016", label: "RAL 7016 (Anthrazit)", hex: "#404040" },
  { key: "ral_3003", label: "RAL 3003 (Rubinrot)", hex: "#A71930" },
  { key: "ral_6005", label: "RAL 6005 (Moosgrün)", hex: "#2F5233" },
  { key: "ral_1018", label: "RAL 1018 (Zinkgelb)", hex: "#D4AF37" },
  { key: "ral_5015", label: "RAL 5015 (Himmelblau)", hex: "#4A90E2" },
];

export default function MaterialSelector({ config, onChange }) {
  const floorMat = FLOOR_MATERIALS.find(m => m.key === config.floor_material) || FLOOR_MATERIALS[0];
  const wallMat = WALL_MATERIALS.find(m => m.key === config.wall_material) || WALL_MATERIALS[0];
  const facadeColor = FACADE_COLORS.find(c => c.key === config.exterior_color) || FACADE_COLORS[0];

  const update = (key, val) => onChange({ ...config, [key]: val });

  const MaterialPreview = ({ color, label }) => (
    <div className="flex items-center gap-2 p-2 bg-slate-800/50 rounded border border-slate-700/30">
      <div
        className="w-8 h-8 rounded border border-slate-600"
        style={{ backgroundColor: color }}
      />
      <span className="text-xs text-slate-300">{label}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Bodenbelag */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Grid3x3 className="w-4 h-4 text-slate-400" />
          <Label className="text-sm font-semibold text-amber-400">Bodenbelag</Label>
        </div>
        <Select value={config.floor_material} onValueChange={(v) => update("floor_material", v)}>
          <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-600">
            {FLOOR_MATERIALS.map((mat) => (
              <SelectItem key={mat.key} value={mat.key} className="text-slate-200">
                {mat.label}
                {mat.price > 0 && <span className="text-slate-500 ml-1">+{mat.price} €</span>}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <MaterialPreview color={floorMat.color} label={floorMat.preview} />
        {floorMat.price > 0 && (
          <p className="text-xs text-amber-400">+{floorMat.price.toLocaleString("de-DE")} €</p>
        )}
      </div>

      {/* Wandpaneel */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-slate-400" />
          <Label className="text-sm font-semibold text-amber-400">Wandmaterial</Label>
        </div>
        <Select value={config.wall_material} onValueChange={(v) => update("wall_material", v)}>
          <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-600">
            {WALL_MATERIALS.map((mat) => (
              <SelectItem key={mat.key} value={mat.key} className="text-slate-200">
                {mat.label}
                {mat.price > 0 && <span className="text-slate-500 ml-1">+{mat.price} €</span>}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <MaterialPreview color={wallMat.color} label={wallMat.preview} />
        {wallMat.price > 0 && (
          <p className="text-xs text-amber-400">+{wallMat.price.toLocaleString("de-DE")} €</p>
        )}
      </div>

      {/* Fassadenfarbe */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-slate-400" />
          <Label className="text-sm font-semibold text-amber-400">Fassadenfarbe</Label>
        </div>
        <Select value={config.exterior_color} onValueChange={(v) => update("exterior_color", v)}>
          <SelectTrigger className="bg-slate-800/80 border-slate-600/50 text-slate-200 h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-600">
            {FACADE_COLORS.map((color) => (
              <SelectItem key={color.key} value={color.key} className="text-slate-200">
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded border border-slate-500"
                    style={{ backgroundColor: color.hex }}
                  />
                  {color.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <MaterialPreview color={facadeColor.hex} label={facadeColor.label} />
      </div>
    </div>
  );
}