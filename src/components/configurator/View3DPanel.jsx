import React, { useState } from "react";
import Container3DViewer from "@/components/configurator3d/Container3DViewer";
import Floorplan3DPreview from "@/components/floorplan/Floorplan3DPreview";

const VIEW_MODES = [
  { id: "exterior", label: "Außen" },
  { id: "interior", label: "Innen" },
];

const RENDER_MODES = [
  { id: "classic", label: "Klassisch" },
  { id: "grundriss", label: "Grundriss-3D" },
];

// Map main configurator container_size → 3D viewer size keys
function mapSize(container_size) {
  if (container_size === "10ft") return "10ft";
  if (container_size === "40ft") return "40ft";
  if (container_size === "sonder") return "20ft"; // fallback for custom
  return "20ft";
}

export default function View3DPanel({ config, elements }) {
  const [viewMode, setViewMode] = useState("exterior");
  const [renderMode, setRenderMode] = useState("grundriss");

  // Adapt config keys for the 3D viewer
  const config3d = {
    ...config,
    size: mapSize(config.container_size),
    exterior_color: config.exterior_color,
  };

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">3D-Ansicht</h2>
          <p className="text-[10px] text-slate-600 mt-0.5">
            Interaktiv · Ziehen zum Drehen
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Render mode */}
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 gap-0.5">
            {RENDER_MODES.map(({ id, label }) => (
              <button key={id} onClick={() => setRenderMode(id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  renderMode === id
                    ? "bg-amber-400/15 text-amber-400 border border-amber-500/30"
                    : "text-slate-400 hover:text-slate-200"
                }`}>
                {label}
              </button>
            ))}
          </div>
          {/* Exterior / Interior (only for classic) */}
          {renderMode === "classic" && (
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 gap-0.5">
              {VIEW_MODES.map(({ id, label }) => (
                <button key={id} onClick={() => setViewMode(id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                    viewMode === id
                      ? "bg-amber-400/15 text-amber-400 border border-amber-500/30"
                      : "text-slate-400 hover:text-slate-200"
                  }`}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="p-4">
        {renderMode === "grundriss" ? (
          <Floorplan3DPreview config={config} elements={elements} />
        ) : (
          <div className="w-full" style={{ height: 480 }}>
            <Container3DViewer config={config3d} viewMode={viewMode} buildPhase={5} placedElements={elements} />
          </div>
        )}
      </div>

      {/* Info bar */}
      <div className="px-4 py-2 border-t border-slate-800/60 flex flex-wrap gap-3 text-[10px] text-slate-500">
        <span>
          <span className="text-slate-400 font-medium">Größe:</span>{" "}
          {config.container_size === "sonder"
            ? `${config.custom_length ?? "?"}×${config.custom_width ?? "?"}m`
            : config.container_size}
        </span>
        <span>
          <span className="text-slate-400 font-medium">Fenster:</span>{" "}
          {elements.filter(e => e.kind === "window").length} platziert
        </span>
        <span>
          <span className="text-slate-400 font-medium">Türen:</span>{" "}
          {elements.filter(e => e.kind === "door").length} platziert
        </span>
        {config.insulation && config.insulation !== "keine" && (
          <span>
            <span className="text-slate-400 font-medium">Dämmung:</span>{" "}
            {config.insulation.replace(/_/g, " ")}
          </span>
        )}
      </div>
    </div>
  );
}