import React, { useMemo, useState } from "react";
import { Box, Home, Construction, ExternalLink } from "lucide-react";
import Container3DViewer from "@/components/configurator3d/Container3DViewer";
import { calculateCosts3D } from "@/components/configurator3d/calculator3d";

const LABEL = {
  size: { "10ft": "10 Fuß", "20ft": "20 Fuß", "40ft": "40 Fuß", sonder: "Sonder" },
  roof_type: { standard_flachdach: "Flachdach", pultdach: "Pultdach", satteldach: "Satteldach", begruenung: "Begrünung" },
  floor_material: { vinyl: "Vinyl", laminat: "Laminat", industrial: "Industrial", tiles: "Fliesen", wood_look: "Holzoptik" },
  wall_cladding: { none: "–", gipskarton: "Gipskarton", holzverkleidung: "Holz", stahl: "Stahl", sandwich: "Sandwich" },
  ceiling_type: { standard: "Standard", insulated: "Gedämmt", acoustic: "Akustik" },
};

function parseConfig() {
  const params = new URLSearchParams(window.location.search);
  const config = {};
  for (const [key, val] of params.entries()) {
    if (val === "true") config[key] = true;
    else if (val === "false") config[key] = false;
    else if (!isNaN(val) && val !== "") config[key] = Number(val);
    else config[key] = val;
  }
  return config;
}

export default function SharedViewer() {
  const [viewMode, setViewMode] = useState("exterior");
  const [buildPhase, setBuildPhase] = useState(5);

  const config = useMemo(() => parseConfig(), []);
  const costs = useMemo(() => calculateCosts3D(config), [config]);

  const hasConfig = Object.keys(config).length > 0;

  return (
    <div className="h-screen bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* Top bar */}
      <div className="shrink-0 border-b border-slate-800/60 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 bg-slate-950/90 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
            <Box className="w-3.5 h-3.5 text-slate-900" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight leading-tight">
              Container<span className="text-amber-400">Plan</span>
              <span className="ml-2 text-xs text-slate-500 font-normal">Konfigurationsvorschau</span>
            </h1>
          </div>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-800/70 rounded-lg p-1 gap-0.5">
            <button onClick={() => setViewMode("exterior")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === "exterior" ? "bg-amber-500 text-slate-900 shadow" : "text-slate-400 hover:text-white"}`}>
              <Box className="w-3 h-3" /> Außen
            </button>
            <button onClick={() => setViewMode("interior")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === "interior" ? "bg-amber-500 text-slate-900 shadow" : "text-slate-400 hover:text-white"}`}>
              <Home className="w-3 h-3" /> Innen
            </button>
          </div>

          {viewMode === "exterior" && (
            <div className="flex items-center bg-slate-800/70 rounded-lg p-1">
              <Construction className="w-3.5 h-3.5 text-slate-400 mx-2" />
              <select
                value={buildPhase}
                onChange={(e) => setBuildPhase(Number(e.target.value))}
                className="bg-transparent text-xs font-medium text-slate-300 border-none outline-none cursor-pointer pr-2"
              >
                <option value={1} className="bg-slate-800">1. Stahlgerüst</option>
                <option value={2} className="bg-slate-800">2. Außenhülle</option>
                <option value={3} className="bg-slate-800">3. Fenster & Türen</option>
                <option value={4} className="bg-slate-800">4. Innenausbau</option>
                <option value={5} className="bg-slate-800">5. Fertiges Modul</option>
              </select>
            </div>
          )}
        </div>

        <a
          href="/"
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-400 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Eigene Konfiguration erstellen</span>
        </a>
      </div>

      {/* Content */}
      {!hasConfig ? (
        <div className="flex-1 flex items-center justify-center text-slate-500">
          <p>Keine Konfiguration im Link gefunden.</p>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* 3D Viewer */}
          <div className="flex-1 relative min-w-0">
            <Container3DViewer config={config} viewMode={viewMode} buildPhase={buildPhase} />

            {/* Overlays */}
            <div className="absolute top-3 left-3 bg-slate-900/75 backdrop-blur-sm border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs font-semibold text-amber-400 pointer-events-none">
              {viewMode === "exterior" ? "🏗 Außenansicht" : "🏠 Innenansicht"}
            </div>
            <div className="absolute top-3 right-3 bg-slate-900/75 backdrop-blur-sm border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs text-slate-300 pointer-events-none">
              <span className="text-amber-400 font-mono font-bold">{config.size}</span>
              <span className="text-slate-500 ml-1.5">{costs.floorArea} m²</span>
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/70 backdrop-blur-sm border border-slate-700/40 rounded-full px-4 py-1.5 pointer-events-none">
              <p className="text-[10px] text-slate-500 whitespace-nowrap">
                🖱 Ziehen: drehen · Scrollen: zoomen
              </p>
            </div>
          </div>

          {/* Right panel – specs & costs */}
          <div className="w-60 xl:w-72 shrink-0 border-l border-slate-800/50 overflow-y-auto bg-slate-900/50 p-4 space-y-4">
            {/* Specs */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Spezifikationen</h3>
              <div className="space-y-1.5 text-xs">
                {[
                  ["Größe", LABEL.size[config.size] ?? config.size],
                  ["Türen", config.doors_count ?? 1],
                  ["Fenster", config.windows_count ?? 0],
                  ["Dach", LABEL.roof_type[config.roof_type] ?? config.roof_type],
                  ["Boden", LABEL.floor_material[config.floor_material] ?? config.floor_material],
                  ["Wandverkleidung", LABEL.wall_cladding[config.wall_cladding] ?? config.wall_cladding],
                  ["Decke", LABEL.ceiling_type[config.ceiling_type] ?? config.ceiling_type],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between gap-2">
                    <span className="text-slate-400">{label}</span>
                    <span className="text-white font-medium">{val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Ausstattung */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Ausstattung</h3>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {config.has_led && <Tag>LED</Tag>}
                {config.has_fuse_box && <Tag>Sicherungskasten</Tag>}
                {config.has_sink && <Tag>Waschbecken</Tag>}
                {config.has_wc && <Tag>WC</Tag>}
                {config.has_shower && <Tag>Dusche</Tag>}
                {config.has_kitchen && <Tag>Küchenzeile</Tag>}
                {config.has_bed && <Tag>Bett</Tag>}
                {config.sockets_count > 0 && <Tag>{config.sockets_count}× Steckdosen</Tag>}
                {config.desks_count > 0 && <Tag>{config.desks_count}× Schreibtisch</Tag>}
                {config.shelves_count > 0 && <Tag>{config.shelves_count}× Regal</Tag>}
                {config.cabinets_count > 0 && <Tag>{config.cabinets_count}× Schrank</Tag>}
              </div>
            </div>

            {/* Cost summary */}
            <div className="border-t border-slate-700/50 pt-3">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Kostenschätzung</h3>
              <div className="space-y-1 text-xs">
                {[
                  ["Materialien", costs.material_cost],
                  ["Montage", costs.labor_cost],
                  ["Transport", costs.transport_cost],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between text-slate-400">
                    <span>{label}</span>
                    <span>{val?.toLocaleString("de-DE")} €</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold text-white text-sm pt-1 border-t border-slate-700/50">
                  <span>Gesamt (netto)</span>
                  <span className="text-amber-400">{costs.total?.toLocaleString("de-DE")} €</span>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed">
              * Richtpreis inkl. Montage (55 €/h). Endpreis nach Aufmaß und Lieferbedingungen.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function Tag({ children }) {
  return (
    <span className="bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-slate-300">
      {children}
    </span>
  );
}