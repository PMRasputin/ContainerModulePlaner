import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Copy } from "lucide-react";

const MATERIALS = {
  gypsum_single: { name: "Gipskarton einfach", cost: 15 },
  gypsum_double: { name: "Gipskarton doppelt", cost: 28 },
  osb_gypsum: { name: "OSB + Gipskarton", cost: 32 },
  chipboard_10: { name: "Sperrholz 10mm", cost: 12 },
  chipboard_12: { name: "Sperrholz 12mm", cost: 14 },
  chipboard_16: { name: "Sperrholz 16mm", cost: 18 },
  chipboard_18: { name: "Sperrholz 18mm", cost: 22 },
};

const THICKNESS_OPTIONS = [75, 100, 120];

export default function WallPropertiesPanel({ wall, onUpdate, onDelete, onDuplicate }) {
  const [length, setLength] = useState(wall.length);
  const [height, setHeight] = useState(wall.height || 2.5);
  const [thickness, setThickness] = useState(wall.thickness_mm || 100);
  const [material, setMaterial] = useState(wall.material || "gypsum_single");

  const handleApply = () => {
    const newLength = Math.max(0.3, parseFloat(length) || wall.length);
    const newHeight = Math.max(2, parseFloat(height) || wall.height);

    // Calculate new endpoints based on length
    const dx = wall.end_x - wall.start_x;
    const dy = wall.end_y - wall.start_y;
    const oldLength = Math.hypot(dx, dy);
    const ratio = newLength / oldLength;

    const updated = {
      ...wall,
      end_x: wall.start_x + dx * ratio,
      end_y: wall.start_y + dy * ratio,
      length: newLength,
      height: newHeight,
      thickness_mm: thickness,
      material: material,
      material_name: MATERIALS[material].name,
      unit_cost: MATERIALS[material].cost,
    };

    // Recalculate cost
    const area = newLength * newHeight;
    updated.total_cost = area * MATERIALS[material].cost;

    onUpdate(updated);
  };

  const area = length * height;
  const totalCost = area * MATERIALS[material].cost;

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-900/50">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Wand-Eigenschaften</h3>
      </div>

      <div className="p-4 space-y-4">
        {/* Dimensions */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label className="text-[11px] text-slate-400 mb-1 block">Länge (m)</Label>
            <Input
              type="number"
              min="0.3"
              step="0.1"
              value={length}
              onChange={(e) => setLength(parseFloat(e.target.value) || length)}
              className="text-sm h-8"
            />
          </div>
          <div>
            <Label className="text-[11px] text-slate-400 mb-1 block">Höhe (m)</Label>
            <Input
              type="number"
              min="2"
              step="0.1"
              value={height}
              onChange={(e) => setHeight(parseFloat(e.target.value) || height)}
              className="text-sm h-8"
            />
          </div>
          <div>
            <Label className="text-[11px] text-slate-400 mb-1 block">Dicke (mm)</Label>
            <Select value={thickness.toString()} onValueChange={(v) => setThickness(parseInt(v))}>
              <SelectTrigger className="text-sm h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THICKNESS_OPTIONS.map((t) => (
                  <SelectItem key={t} value={t.toString()}>
                    {t}mm
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Material */}
        <div>
          <Label className="text-[11px] text-slate-400 mb-2 block">Material</Label>
          <Select value={material} onValueChange={setMaterial}>
            <SelectTrigger className="text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MATERIALS).map(([key, { name, cost }]) => (
                <SelectItem key={key} value={key}>
                  {name} · €{cost}/m²
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Cost summary */}
        <div className="bg-slate-800/40 border border-slate-700/30 rounded-lg p-3 space-y-1">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-slate-400">Fläche:</span>
            <span className="font-mono text-slate-300">{area.toFixed(2)} m²</span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-slate-400">Einheitspreis:</span>
            <span className="font-mono text-slate-300">€{MATERIALS[material].cost}/m²</span>
          </div>
          <div className="flex justify-between items-center text-sm font-bold pt-2 border-t border-slate-700/30">
            <span className="text-slate-300">Gesamt:</span>
            <span className="text-amber-400 font-mono">€{totalCost.toFixed(0)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2">
          <Button size="sm" onClick={handleApply} className="flex-1 text-xs">
            Übernehmen
          </Button>
          <Button size="sm" variant="outline" onClick={onDuplicate} className="text-xs">
            <Copy className="w-3 h-3" />
          </Button>
          <Button size="sm" variant="destructive" onClick={onDelete} className="text-xs">
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}