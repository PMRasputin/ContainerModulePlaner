import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw, Box, Home, Info, Construction } from "lucide-react";
import { toast } from "sonner";
import { calculateCosts3D, DEFAULT_3D_CONFIG } from "@/components/configurator3d/calculator3d";
import Container3DViewer from "@/components/configurator3d/Container3DViewer";
import Config3DPanel from "@/components/configurator3d/Config3DPanel";
import Cost3DBreakdown from "@/components/configurator3d/Cost3DBreakdown";
import CadExportButton from "@/components/configurator3d/CadExportButton";
import ShareLinkButton from "@/components/configurator3d/ShareLinkButton";

export default function Configurator3D() {
  const [config, setConfig]   = useState({ ...DEFAULT_3D_CONFIG });
  const [viewMode, setViewMode] = useState("exterior");
  const [buildPhase, setBuildPhase] = useState(5); // 1=Stahlgerüst, 2=Außenhülle, 3=Fenster+Türen, 4=Innenausbau, 5=Fertig

  const costs = useMemo(() => calculateCosts3D(config), [config]);

  const handleReset = () => {
    setConfig({ ...DEFAULT_3D_CONFIG });
    toast.success("Konfiguration zurückgesetzt");
  };

  return (
    <div className="h-screen bg-slate-950 text-white flex flex-col overflow-hidden">

      {/* ── Top bar ── */}
      <div className="shrink-0 border-b border-slate-800/60 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 bg-slate-950/90 backdrop-blur-md">
        <div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight leading-tight">
            3D <span className="text-amber-400">Konfigurator</span>
          </h1>
          <p className="text-[10px] text-slate-500 leading-tight hidden sm:block">Interaktives 3D-Container-Modell</p>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-800/70 rounded-lg p-1 gap-0.5">
            <button onClick={() => setViewMode("exterior")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === "exterior" ? "bg-amber-500 text-slate-900 shadow" : "text-slate-400 hover:text-white"}`}>
              <Box className="w-3.5 h-3.5" />
              Außen
            </button>
            <button onClick={() => setViewMode("interior")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${viewMode === "interior" ? "bg-amber-500 text-slate-900 shadow" : "text-slate-400 hover:text-white"}`}>
              <Home className="w-3.5 h-3.5" />
              Innen
            </button>
          </div>
          
          {/* Bauphase Dropdown */}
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

        <CadExportButton config={config} />
        <ShareLinkButton config={config} />
        <Button variant="outline" size="sm" onClick={handleReset}
          className="border-slate-600/60 text-slate-400 hover:text-white hover:bg-slate-800 text-xs px-3 py-1.5 h-auto">
          <RotateCcw className="w-3.5 h-3.5 mr-1" />
          Reset
        </Button>
      </div>

      {/* ── Three-column body ── */}
      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* Left config panel */}
        <div className="w-60 xl:w-68 shrink-0 border-r border-slate-800/50 overflow-y-auto bg-slate-900/50 p-3">
          <Config3DPanel config={config} onChange={setConfig} />
        </div>

        {/* Center — 3D viewer */}
        <div className="flex-1 relative min-w-0">
          <Container3DViewer config={config} viewMode={viewMode} buildPhase={buildPhase} />

          {/* Badges */}
          <div className="absolute top-3 left-3 bg-slate-900/75 backdrop-blur-sm border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs font-semibold text-amber-400 pointer-events-none">
            {viewMode === "exterior" ? "🏗 Außenansicht" : "🏠 Innenansicht"}
          </div>

          {/* Quick stats row */}
          <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-none">
            <div className="bg-slate-900/75 backdrop-blur-sm border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs text-slate-300">
              <span className="text-amber-400 font-mono font-bold">{config.size}</span>
              <span className="text-slate-500 ml-1.5">{costs.floorArea} m²</span>
            </div>
          </div>

          {/* Control hint */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/70 backdrop-blur-sm border border-slate-700/40 rounded-full px-4 py-1.5 pointer-events-none">
            <p className="text-[10px] text-slate-500 whitespace-nowrap">
              {viewMode === "exterior"
                ? "🖱 Ziehen: drehen · Scrollen: zoomen"
                : "🖱 Ziehen: umsehen · Pfeil: rundum"}
            </p>
          </div>
        </div>

        {/* Right cost panel */}
        <div className="w-64 xl:w-72 shrink-0 border-l border-slate-800/50 overflow-y-auto bg-slate-900/50 p-3 space-y-3">
          <Cost3DBreakdown costs={costs} />

          {/* Info box */}
          <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3 flex gap-2">
            <Info className="w-3.5 h-3.5 text-amber-500/60 shrink-0 mt-0.5" />
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Richtpreise inkl. Montage (55 €/h). Außencontainer + Innenausbau kombiniert.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}