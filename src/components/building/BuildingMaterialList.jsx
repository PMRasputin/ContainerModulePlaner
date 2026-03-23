import React from "react";
import { formatCurrency } from "./buildingCalculator";

export default function BuildingMaterialList({ materials, title = "Materialien" }) {
  if (!materials || Object.keys(materials).length === 0) {
    return (
      <div className="text-center py-8 text-slate-500 text-sm">
        Keine Module hinzugefügt
      </div>
    );
  }

  // Sortiere Materialien nach Kategorie
  const categories = {
    "Tragwerk": [
      "steel_frame",
      "stacked_supports",
      "side_connections",
    ],
    "Hülle": [
      "wall_panels",
      "roof",
      "floor",
      "insulation",
    ],
    "Öffnungen": [
      "doors",
      "windows",
    ],
  };

  return (
    <div className="bg-slate-900/70 rounded-xl border border-slate-700/50 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
        {title}
      </h3>

      <div className="space-y-3">
        {Object.entries(categories).map(([category, keys]) => {
          const categoryMaterials = keys
            .map((key) => materials[key])
            .filter(Boolean);

          if (categoryMaterials.length === 0) return null;

          return (
            <div key={category} className="border border-slate-700/30 rounded-lg overflow-hidden">
              <div className="bg-slate-800/50 px-3 py-2">
                <h4 className="text-xs font-semibold text-amber-400">{category}</h4>
              </div>

              <div className="divide-y divide-slate-700/20">
                {categoryMaterials.map((mat, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <div className="flex-1">
                      <p className="text-slate-200 capitalize">
                        {mat.name}
                      </p>
                      <p className="text-slate-500 text-[10px] mt-0.5">
                        {mat.quantity.toFixed(1)} {mat.unit}
                        {mat.cost_per_unit && ` @ ${formatCurrency(mat.cost_per_unit)}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-amber-400">
                        {formatCurrency(mat.total_cost)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Gesamtbestandteile */}
      <div className="pt-2 border-t border-slate-700/30 text-xs text-slate-400">
        <p>
          {Object.values(materials).reduce((sum, m) => sum + m.quantity, 0).toFixed(1)} Positionen
        </p>
      </div>
    </div>
  );
}