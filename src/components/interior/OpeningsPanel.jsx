import React from "react";
import { Trash2, MousePointerClick, X } from "lucide-react";
import { WINDOW_TYPES, DOOR_TYPES } from "@/components/configurator/windowDoorTypes";

function TypeCard({ item, selected, onClick, accentColor }) {
  const activeClass = accentColor === "sky"
    ? "border-sky-500/60 bg-sky-500/10 text-sky-300"
    : "border-amber-500/60 bg-amber-500/10 text-amber-300";
  return (
    <button
      onClick={() => onClick(item)}
      className={`text-left px-3 py-2 rounded-lg border text-xs transition-all w-full ${
        selected ? activeClass : "border-slate-700/50 bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:border-slate-600"
      }`}
    >
      <p className="font-medium">{item.label}</p>
      <p className="text-slate-500 text-[10px] mt-0.5">{item.width_mm} × {item.height_mm} mm</p>
    </button>
  );
}

function ElementRow({ el, selectedId, onSelect, onDelete }) {
  const def = el.kind === "window" ? WINDOW_TYPES.find(t => t.key === el.type) : DOOR_TYPES.find(t => t.key === el.type);
  const isWindow = el.kind === "window";
  const wallLabel = { top: "Oben", bottom: "Unten", left: "Links", right: "Rechts" }[el.wall] || el.wall;
  const isSelected = selectedId === el.id;

  return (
    <div
      onClick={() => onSelect(isSelected ? null : el.id)}
      className={`flex items-center justify-between px-2.5 py-2 rounded-lg border cursor-pointer transition-all ${
        isSelected
          ? isWindow ? "border-sky-500/50 bg-sky-500/10" : "border-amber-500/50 bg-amber-500/10"
          : "border-slate-700/40 bg-slate-800/30 hover:border-slate-600"
      }`}
    >
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${isWindow ? "bg-sky-400" : "bg-amber-400"}`} />
        <div>
          <p className={`text-xs font-medium ${isWindow ? "text-sky-300" : "text-amber-300"}`}>
            {def?.label ?? el.type} · {wallLabel}
          </p>
          <p className="text-[10px] text-slate-500 font-mono">{el.pos?.toFixed(2)} m</p>
        </div>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(el.id); }}
        className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 p-1 rounded transition-colors"
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </div>
  );
}

export default function OpeningsPanel({ placement }) {
  const { mode, elements, selectedId, startPlacement, cancelPlacement, selectElement, deleteElement } = placement;

  const isPlacingWindow = mode?.kind === "window";
  const isPlacingDoor = mode?.kind === "door";

  const windows = elements.filter(e => e.kind === "window");
  const doors = elements.filter(e => e.kind === "door");

  function handleTypeClick(kind, item) {
    if (mode?.kind === kind && mode?.type === item.key) {
      cancelPlacement();
    } else {
      startPlacement(kind, item.key);
    }
  }

  return (
    <div className="space-y-4">
      {/* Active mode banner */}
      {mode && (
        <div className="flex items-center justify-between bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
          <div className="flex items-center gap-2">
            <MousePointerClick className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs text-amber-300 font-medium">
              Klicke auf eine Wand im <strong>Grundriss</strong>-Tab zum Platzieren
            </span>
          </div>
          <button onClick={cancelPlacement} className="text-amber-400 hover:text-amber-300 p-1 rounded">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Windows */}
      <div>
        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
          Fenster
        </p>
        <div className="grid grid-cols-2 gap-1.5 mb-2">
          {WINDOW_TYPES.map((wt) => (
            <TypeCard
              key={wt.key}
              item={wt}
              selected={isPlacingWindow && mode?.type === wt.key}
              onClick={(item) => handleTypeClick("window", item)}
              accentColor="sky"
            />
          ))}
        </div>
        {windows.length > 0 && (
          <div className="space-y-1">
            {windows.map(el => (
              <ElementRow
                key={el.id}
                el={el}
                selectedId={selectedId}
                onSelect={selectElement}
                onDelete={deleteElement}
              />
            ))}
          </div>
        )}
        {windows.length === 0 && (
          <p className="text-[10px] text-slate-600 italic px-1">Keine Fenster platziert</p>
        )}
      </div>

      {/* Doors */}
      <div>
        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
          Türen
        </p>
        <div className="grid grid-cols-2 gap-1.5 mb-2">
          {DOOR_TYPES.map((dt) => (
            <TypeCard
              key={dt.key}
              item={dt}
              selected={isPlacingDoor && mode?.type === dt.key}
              onClick={(item) => handleTypeClick("door", item)}
              accentColor="amber"
            />
          ))}
        </div>
        {doors.length > 0 && (
          <div className="space-y-1">
            {doors.map(el => (
              <ElementRow
                key={el.id}
                el={el}
                selectedId={selectedId}
                onSelect={selectElement}
                onDelete={deleteElement}
              />
            ))}
          </div>
        )}
        {doors.length === 0 && (
          <p className="text-[10px] text-slate-600 italic px-1">Keine Türen platziert</p>
        )}
      </div>
    </div>
  );
}