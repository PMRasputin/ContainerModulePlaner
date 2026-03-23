import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Copy } from "lucide-react";
import { MODULE_TYPES } from "./moduleDefinitions";

export default function ModuleToolbar({
  onAddModule,
  selectedModule,
  onDeleteModule,
  onDuplicateModule,
  isLoading,
}) {
  const [addMode, setAddMode] = useState(null);

  return (
    <div className="space-y-3">
      {/* Add Module */}
      <div className="bg-slate-900/70 rounded-xl border border-slate-700/50 p-3">
        <p className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
          Modul hinzufügen
        </p>
        <div className="grid grid-cols-3 gap-2">
          {Object.values(MODULE_TYPES).map((mType) => (
            <Button
              key={mType.key}
              onClick={() => {
                onAddModule(mType.key);
                setAddMode(null);
              }}
              disabled={isLoading}
              className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-400 text-xs h-8"
            >
              <Plus className="w-3 h-3 mr-1" />
              {mType.key}
            </Button>
          ))}
        </div>
      </div>

      {/* Selected Module Actions */}
      {selectedModule && (
        <div className="bg-slate-900/70 rounded-xl border border-slate-700/50 p-3">
          <p className="text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">
            {selectedModule.module_type} Modul
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => onDuplicateModule(selectedModule.id)}
              disabled={isLoading}
              className="bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/50 text-sky-400 text-xs h-8"
              variant="outline"
            >
              <Copy className="w-3 h-3 mr-1" />
              Duplizieren
            </Button>
            <Button
              onClick={() => onDeleteModule(selectedModule.id)}
              disabled={isLoading}
              className="bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 text-xs h-8"
              variant="outline"
            >
              <Trash2 className="w-3 h-3 mr-1" />
              Löschen
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}