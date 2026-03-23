import React from "react";
import { Trash2, Zap, Droplets } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ELEMENT_TYPES } from "./ElementPlacementToolbar";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function ElementListPanel({ elements, onSelect, onDelete, selectedId }) {
  if (elements.length === 0) {
    return (
      <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl p-4 text-center">
        <p className="text-xs text-slate-500">Keine Elemente platziert</p>
      </div>
    );
  }

  const electricElements = elements.filter((e) => ELEMENT_TYPES[e.type]?.category === "electric");
  const sanitaryElements = elements.filter((e) => ELEMENT_TYPES[e.type]?.category === "sanitary");

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl overflow-hidden">
      <ScrollArea className="h-[300px]">
        <div className="p-3 space-y-3">
          {electricElements.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Elektrik ({electricElements.length})
                </p>
              </div>
              <div className="space-y-1 ml-1">
                {electricElements.map((el) => (
                  <ElementRow
                    key={el.id}
                    element={el}
                    isSelected={selectedId === el.id}
                    onSelect={onSelect}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            </div>
          )}

          {sanitaryElements.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Sanitär ({sanitaryElements.length})
                </p>
              </div>
              <div className="space-y-1 ml-1">
                {sanitaryElements.map((el) => (
                  <ElementRow
                    key={el.id}
                    element={el}
                    isSelected={selectedId === el.id}
                    onSelect={onSelect}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function ElementRow({ element, isSelected, onSelect, onDelete }) {
  const type = ELEMENT_TYPES[element.type];

  return (
    <button
      onClick={() => onSelect(element.id)}
      className={`w-full flex items-center justify-between px-2 py-1.5 rounded border text-xs transition-all ${
        isSelected
          ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
          : "border-slate-700/50 bg-slate-800/30 text-slate-400 hover:bg-slate-800/50"
      }`}
    >
      <div className="flex items-center gap-2 flex-1">
        <span className="text-sm" style={{ color: type.color }}>
          {type.icon}
        </span>
        <span className="font-medium">{type.label}</span>
        <span className="text-slate-500 text-xs ml-auto">
          ({Math.round(element.x)}, {Math.round(element.y)})
        </span>
      </div>
      <Button
        size="sm"
        variant="ghost"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(element.id);
        }}
        className="h-5 w-5 p-0 text-slate-600 hover:text-red-400 ml-1"
      >
        <Trash2 className="w-3 h-3" />
      </Button>
    </button>
  );
}