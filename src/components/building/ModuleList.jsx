import React from "react";
import { MODULE_TYPES } from "./moduleDefinitions";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ModuleList({ modules, selectedId, onSelect, onDelete }) {
  if (modules.length === 0) return null;

  return (
    <div className="bg-slate-900/70 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="px-3 py-2 border-b border-slate-700/50 bg-slate-900/50">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Module ({modules.length})
        </h3>
      </div>
      <div className="divide-y divide-slate-700/30 max-h-96 overflow-y-auto">
        {modules.map((m, idx) => {
          const dims = MODULE_TYPES[m.module_type];
          const isSelected = m.id === selectedId;
          return (
            <button
              key={m.id}
              onClick={() => onSelect(m.id)}
              className={`w-full text-left px-3 py-2 transition-all text-xs ${
                isSelected
                  ? "bg-amber-400/15 border-l-2 border-amber-400"
                  : "border-l-2 border-transparent hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-slate-200">
                    {m.module_type} Modul {idx + 1}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Pos: {m.position_x.toFixed(1)}m, {m.position_y.toFixed(1)}m
                    {m.level > 0 && ` · Ebene ${m.level}`}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(m.id);
                  }}
                  className="h-5 w-5 p-0 text-slate-600 hover:text-red-400 hover:bg-red-400/10"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}