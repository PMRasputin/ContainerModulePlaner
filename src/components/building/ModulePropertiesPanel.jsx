import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { X, Save, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

// Materialoptionen
const WALL_MATERIALS = [
  { key: "standard_stahl", label: "Standard Stahlwände", baseCost: 0 },
  { key: "sandwich_panel", label: "Sandwich-Paneele", baseCost: 250 },
  { key: "holzverkleidung", label: "Holzverkleidung", baseCost: 450 },
  { key: "gipskarton", label: "Gipskarton-Wände", baseCost: 180 },
];

const FLOOR_MATERIALS = [
  { key: "standard_sperrholz", label: "Standard Sperrholz", baseCost: 0 },
  { key: "vinyl", label: "Vinyl-Bodenbelag", baseCost: 150 },
  { key: "epoxidharz", label: "Epoxidharz (Industrie)", baseCost: 350 },
  { key: "fliesen", label: "Fliesen", baseCost: 280 },
  { key: "parkett", label: "Parkett", baseCost: 400 },
];

const WALL_COLORS = [
  { key: "7001", label: "RAL 7001 - Silbergrau", hex: "#8c8c8c" },
  { key: "7016", label: "RAL 7016 - Anthrazit", hex: "#383838" },
  { key: "7035", label: "RAL 7035 - Hell-Grau", hex: "#b0b0b0" },
  { key: "5010", label: "RAL 5010 - Enzianblau", hex: "#003d7a" },
  { key: "3020", label: "RAL 3020 - Verkehrsrot", hex: "#cc0605" },
  { key: "6029", label: "RAL 6029 - Minzgrün", hex: "#00a878" },
];

const REINFORCEMENT_OPTIONS = [
  {
    key: "corner_reinforcement",
    label: "Eckenverstärkung",
    cost: 120,
    description: "Verstärkte Eckenverbindungen",
  },
  {
    key: "door_reinforcement",
    label: "Türrahmen-Verstärkung",
    cost: 80,
    description: "Verstärkte Türrahmen",
  },
  {
    key: "window_reinforcement",
    label: "Fenster-Verstärkung",
    cost: 100,
    description: "Verstärkte Fensterrahmen",
  },
  {
    key: "foundation_anchor",
    label: "Fundament-Anker",
    cost: 200,
    description: "Verstärkte Verankerung zum Untergrund",
  },
];

export default function ModulePropertiesPanel({
  module,
  moduleIndex,
  onClose,
  onSave,
}) {
  const queryClient = useQueryClient();
  const [wallMaterial, setWallMaterial] = useState(
    module?.wall_material || "standard_stahl"
  );
  const [floorMaterial, setFloorMaterial] = useState(
    module?.floor_material || "standard_sperrholz"
  );
  const [wallColor, setWallColor] = useState(
    module?.wall_color || "7001"
  );
  const [reinforcements, setReinforcements] = useState(
    module?.reinforcements || []
  );
  const [isSaving, setIsSaving] = useState(false);

  // Berechne Zusatzkosten
  const additionalCosts = useMemo(() => {
    let total = 0;

    // Wandmaterial
    const wall = WALL_MATERIALS.find((m) => m.key === wallMaterial);
    if (wall) total += wall.baseCost;

    // Bodenbelag
    const floor = FLOOR_MATERIALS.find((m) => m.key === floorMaterial);
    if (floor) total += floor.baseCost;

    // Verstärkungen
    reinforcements.forEach((key) => {
      const option = REINFORCEMENT_OPTIONS.find((o) => o.key === key);
      if (option) total += option.cost;
    });

    return total;
  }, [wallMaterial, floorMaterial, reinforcements]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await base44.entities.BuildingModule.update(module.id, {
        wall_material: wallMaterial,
        floor_material: floorMaterial,
        wall_color: wallColor,
        reinforcements: JSON.stringify(reinforcements),
      });
      queryClient.invalidateQueries({ queryKey: ["modules"] });
      toast.success("Modul-Eigenschaften gespeichert");
      onSave?.();
    } catch (error) {
      toast.error("Fehler beim Speichern");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleReinforcement = (key) => {
    setReinforcements((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const currentWallColor = WALL_COLORS.find((c) => c.key === wallColor);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700 text-white">
        <CardHeader className="border-b border-slate-700/50 sticky top-0 bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-amber-400">
                Modul {moduleIndex + 1} konfigurieren
              </CardTitle>
              <p className="text-xs text-slate-500 mt-2">
                {module.module_type} · Position: ({module.position_x}, {module.position_y})
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-6">
          {/* Wandmaterial */}
          <div>
            <h3 className="text-sm font-semibold text-slate-300 mb-3">
              Wandmaterial
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {WALL_MATERIALS.map((material) => (
                <button
                  key={material.key}
                  onClick={() => setWallMaterial(material.key)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    wallMaterial === material.key
                      ? "border-amber-500 bg-amber-500/10"
                      : "border-slate-700 bg-slate-800/30 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-200">
                      {material.label}
                    </span>
                    <span className="text-xs text-amber-400">
                      +€{material.baseCost}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Bodenbelag */}
          <div>
            <h3 className="text-sm font-semibold text-slate-300 mb-3">
              Bodenbelag
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {FLOOR_MATERIALS.map((material) => (
                <button
                  key={material.key}
                  onClick={() => setFloorMaterial(material.key)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    floorMaterial === material.key
                      ? "border-amber-500 bg-amber-500/10"
                      : "border-slate-700 bg-slate-800/30 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-200">
                      {material.label}
                    </span>
                    <span className="text-xs text-amber-400">
                      +€{material.baseCost}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Wandfarbe */}
          <div>
            <h3 className="text-sm font-semibold text-slate-300 mb-3">
              Außenfarbe (RAL)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {WALL_COLORS.map((color) => (
                <button
                  key={color.key}
                  onClick={() => setWallColor(color.key)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    wallColor === color.key
                      ? "border-amber-500"
                      : "border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded border border-slate-600"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span className="text-xs font-medium text-slate-200">
                      {color.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Wandverstärkungen */}
          <div>
            <h3 className="text-sm font-semibold text-slate-300 mb-3">
              Wandverstärkungen (optional)
            </h3>
            <div className="space-y-2">
              {REINFORCEMENT_OPTIONS.map((option) => (
                <div
                  key={option.key}
                  className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/30 border border-slate-700/50"
                >
                  <Checkbox
                    id={option.key}
                    checked={reinforcements.includes(option.key)}
                    onCheckedChange={() => toggleReinforcement(option.key)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <Label
                      htmlFor={option.key}
                      className="font-medium text-slate-200 cursor-pointer"
                    >
                      {option.label}
                    </Label>
                    <p className="text-xs text-slate-500 mt-1">
                      {option.description}
                    </p>
                  </div>
                  <span className="text-xs text-amber-400 font-semibold shrink-0">
                    +€{option.cost}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Kostenzusammenfassung */}
          <div className="border-t border-slate-700/50 pt-4">
            <div className="bg-slate-800/50 rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Basis-Modul</span>
                <span className="font-semibold text-slate-300">€2.500</span>
              </div>
              {additionalCosts > 0 && (
                <>
                  <div className="flex items-center justify-between text-amber-400">
                    <span>Zusatzkosten</span>
                    <span className="font-semibold">+€{additionalCosts}</span>
                  </div>
                  <div className="border-t border-slate-700/50 pt-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-200">
                      Modul-Gesamt
                    </span>
                    <span className="text-lg font-bold text-amber-400">
                      €{(2500 + additionalCosts).toLocaleString("de-DE")}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 border-t border-slate-700/50 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold"
            >
              {isSaving ? "Speichert..." : "Speichern"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}