import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Settings, Trash2 } from "lucide-react";

const WALL_MATERIAL_LABELS = {
  standard_stahl: "Stahl",
  sandwich_panel: "Sandwich",
  holzverkleidung: "Holz",
  gipskarton: "Gips",
};

const FLOOR_MATERIAL_LABELS = {
  standard_sperrholz: "Sperrholz",
  vinyl: "Vinyl",
  epoxidharz: "Epoxy",
  fliesen: "Fliesen",
  parkett: "Parkett",
};

export default function ModuleListItem({
  module,
  index,
  isSelected,
  onSelect,
  onDelete,
  onConfigure,
}) {
  const hasCustomProperties =
    module.wall_material && module.wall_material !== "standard_stahl";

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
        isSelected
          ? "border-amber-500 bg-amber-500/10"
          : "border-slate-700/50 bg-slate-800/30 hover:border-amber-500/50"
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <h4 className="font-semibold text-slate-200">
            Modul {index + 1} · {module.module_type}
          </h4>
          <p className="text-xs text-slate-500 mt-1">
            Pos: ({module.position_x}, {module.position_y}) · Level {module.level || 0}
          </p>
        </div>
        <div className="flex gap-1">
          {hasCustomProperties && (
            <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-[10px]">
              ⚙️ Konfiguriert
            </Badge>
          )}
        </div>
      </div>

      {hasCustomProperties && (
        <div className="flex flex-wrap gap-1 mb-2">
          {module.wall_material && (
            <Badge className="bg-slate-700/40 text-slate-300 text-[10px] border-slate-600/50">
              {WALL_MATERIAL_LABELS[module.wall_material] || module.wall_material}
            </Badge>
          )}
          {module.floor_material && (
            <Badge className="bg-slate-700/40 text-slate-300 text-[10px] border-slate-600/50">
              {FLOOR_MATERIAL_LABELS[module.floor_material] || module.floor_material}
            </Badge>
          )}
        </div>
      )}

      <div className="flex gap-1 mt-3">
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            onConfigure(module, index);
          }}
          className="flex-1 h-7 text-xs border-slate-600 text-slate-300 hover:bg-slate-800"
        >
          <Settings className="w-3 h-3 mr-1" />
          Konfigurieren
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(module.id);
          }}
          className="h-7 px-2 border-red-600/30 text-red-400 hover:bg-red-500/10"
        >
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
    </button>
  );
}