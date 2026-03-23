import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Save, RotateCcw, LayoutTemplate, Building2, Box, Sofa, Map, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAdminData } from "@/hooks/useAdminData";
import { useConfiguratorState } from "@/hooks/useConfiguratorState";
import { DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";

// UI Components
import ConfigPanel from "@/components/configurator/ConfigPanel";
import ContainerPreview from "@/components/configurator/ContainerPreview";
import PdfExport from "@/components/configurator/PdfExport";
import ValidationWarnings from "@/components/configurator/ValidationWarnings";
import InteractiveFloorplan from "@/components/floorplan/InteractiveFloorplan.jsx";
import PlacementToolbar from "@/components/floorplan/PlacementToolbar";
import { usePlacement } from "@/components/floorplan/usePlacement";
import FacadeView from "@/components/facade/FacadeView";

import TechnicalLayoutView from "@/components/views/TechnicalLayoutView";
import Interior3DView from "@/components/views/Interior3DView";
import InteriorViewWithSwitch from "@/components/interior/InteriorViewWithSwitch";
import LiveCostEstimation from "@/components/configurator/LiveCostEstimation";
import EnergyEfficiencyPanel from "@/components/configurator/EnergyEfficiencyPanel";
import EnergyDemandPanel from "@/components/configurator/EnergyDemandPanel";
import Floorplan3DPreview from "@/components/floorplan/Floorplan3DPreview";
import Floorplan2DRenderer from "@/components/floorplan/Floorplan2DRenderer";
import Floorplan3DRenderer from "@/components/floorplan/Floorplan3DRenderer";
import FloorplanWithElements from "@/components/floorplan/FloorplanWithElements";
import { useActiveProject } from "@/lib/ProjectContext";

// Interior
import InteriorTabbedPanel from "@/components/interior/InteriorTabbedPanel";
import FloorplanPreview from "@/components/interior/FloorplanPreview";
import InteriorCostBreakdown from "@/components/interior/InteriorCostBreakdown";
import MaterialAdvisor from "@/components/interior/MaterialAdvisor";
import ScheduleGenerator from "@/components/configurator/ScheduleGenerator";
import ModuleFloorplan from "@/components/floorplan/ModuleFloorplan";
import { useModuleLayout } from "@/hooks/useModuleLayout";
import { useStructuralCheck } from "@/hooks/useStructuralCheck";
import { StatusBadge } from "@/components/structural/StructuralStatusPanel";

const VIEW_TABS = [
  { id: "grundriss", label: "Grundriss",   icon: Map },
  { id: "facade",    label: "Fassade",     icon: Building2 },
  { id: "structure", label: "2D Ansicht",  icon: LayoutTemplate },
  { id: "3d",        label: "3D Ansicht",  icon: Box },
  { id: "interior",  label: "Innenausbau", icon: Sofa },
  { id: "schedule",  label: "Montageplan", icon: CalendarDays },
];

export default function Configurator() {
  const queryClient = useQueryClient();
  const { setProject, clearProject, activeProject } = useActiveProject();
  const [searchParams] = useSearchParams();
  const urlProjectId = searchParams.get("id");
  const viewParam = searchParams.get("view");

  const [activeView, setActiveView] = useState(viewParam || "grundriss");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saving, setSaving] = useState(false);

  // ── Load admin settings ────────────────────────────────────────────
  const adminData = useAdminData();
  const settings = { ...DEFAULT_SETTINGS, ...adminData.settings };

  // ── Single shared state for the entire configurator ────────────────
  const state = useConfiguratorState(settings);

  // ── Placement hook reads from & writes to shared elements ──────────
  const placement = usePlacement(state.config);

  // ── Module layout — uses state.modules as single source of truth ───
  const moduleLayout = useModuleLayout(state.modules, state.updateModules);

  // ── Structural plausibility check ─────────────────────────────────
  const structuralCheck = useStructuralCheck(state.modules);

  // Keep placement elements in sync with shared state
  useEffect(() => {
    // When shared elements change externally (e.g. on project load), push to placement
    if (placement.setElements) {
      placement.setElements(state.elements);
    }
  }, [state.projectId]); // only re-sync on project load

  // When placement elements change (user places a door/window), push back to shared state
  useEffect(() => {
    state.updateElements(placement.elements);
  }, [placement.elements]);

  // ── Load project from context or URL ───────────────────────────────
  useEffect(() => {
    // Priority 1: Active project from context (from module combination)
    // Only load once per context object (identified by id + modules length)
    if (activeProject?.modules?.length > 0) {
      state.loadProject(activeProject);
      toast.success(`Projekt "${activeProject.name || 'Modulkombination'}" geladen`);
      // Clear context so navigating back to configurator doesn't re-load
      clearProject();
      return;
    }

    // Priority 2: URL param
    if (urlProjectId) {
      base44.entities.ContainerProject.filter({ id: urlProjectId }).then((projects) => {
        if (projects.length > 0) {
          state.loadProject(projects[0]);
          setProject({
            id: projects[0].id,
            name: projects[0].name,
            config: state.config,
            costs: state.costs,
          });
          toast.success(`Projekt "${projects[0].name}" geladen`);
        }
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject?.id]);

  // ── Keep global ProjectContext in sync ─────────────────────────────
  useEffect(() => {
    if (state.projectId) {
      setProject({
        id: state.projectId,
        name: state.projectName,
        config: state.config,
        costs: state.totalCost,
      });
    }
  }, [state.config, state.interiorConfig, state.elements, state.projectId]);

  // ── Save / update ──────────────────────────────────────────────────
  const { mutate: saveProject } = useMutation({
    mutationFn: async () => {
      if (!state.projectName.trim()) throw new Error("Kein Projektname");
      const payload = state.getSavePayload();
      let savedId = state.projectId;
      if (state.projectId) {
        await base44.entities.ContainerProject.update(state.projectId, payload);
      } else {
        const created = await base44.entities.ContainerProject.create(payload);
        savedId = created.id;
        state.setProjectId(created.id);
      }
      setProject({ id: savedId, name: state.projectName, config: state.config, costs: state.totalCost });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onSuccess: () => {
      setSaving(false);
      setShowSaveDialog(false);
      toast.success(state.projectId ? "Projekt aktualisiert!" : "Projekt gespeichert!");
    },
    onError: (err) => {
      setSaving(false);
      toast.error(err.message || "Fehler beim Speichern");
    },
  });

  const handleSave = () => { setSaving(true); saveProject(); };
  const handleReset = () => { state.reset(); toast.success("Konfiguration zurückgesetzt"); };

  return (
    <div className="h-screen bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="border-b border-slate-700/50 bg-slate-950/80 backdrop-blur-sm px-4 sm:px-6 py-4 flex-shrink-0">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Container <span className="text-amber-400">Konfigurator</span>
            </h1>
            <p className="text-slate-500 text-xs mt-0.5">
              {state.projectId ? `Projekt: ${state.projectName}` : "Neue Konfiguration"} · Vollständig editierbar
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PdfExport config={state.config} costs={state.costs} projectName={state.projectName || "Container-Konfiguration"} />
            <Button variant="outline" size="sm" onClick={handleReset}
              className="border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white h-8 text-xs">
              <RotateCcw className="w-3.5 h-3.5 mr-1" />Reset
            </Button>
            <Button size="sm" onClick={() => setShowSaveDialog(true)}
              className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold h-8 text-xs">
              <Save className="w-3.5 h-3.5 mr-1" />
              {state.projectId ? "Aktualisieren" : "Speichern"}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Main Layout ───────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden flex">

        {/* ── Left sidebar ────────────────────────────────────────────── */}
        <div className="w-[280px] border-r border-slate-700/50 overflow-y-auto flex-shrink-0 scrollbar-thin">
          <style>{`
            .scrollbar-thin::-webkit-scrollbar { width: 6px; }
            .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
            .scrollbar-thin::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.4); border-radius: 3px; }
          `}</style>
          <div className="p-3 space-y-3">

            {/* Validation warnings */}
            {state.conflicts.length > 0 && (
              <ValidationWarnings
                conflicts={state.conflicts}
                onFix={state.applyConflictFix}
                onFixAll={state.applyAllFixes}
              />
            )}

            {/* Base config */}
            <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-900/50">
                <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Grundkonfiguration</h2>
              </div>
              <div className="p-4 space-y-3">
                <ConfigPanel config={state.rawConfig} onChange={state.updateConfig} />
              </div>
            </div>

            {/* Live cost estimate — always synced */}
            <LiveCostEstimation
              config={state.config}
              interiorConfig={state.interiorConfig}
              prevConfig={state.prevConfig}
              settings={settings}
            />

            {/* Module summary — always reflects module layout */}
            {state.modules.length > 0 && (
              <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-700/50 bg-slate-900/50 flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Modulübersicht</h2>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500">{state.modules.length} Mod.</span>
                    <StatusBadge status={structuralCheck.overallStatus} small />
                  </div>
                </div>
                <div className="p-3 grid grid-cols-2 gap-2">
                  {[
                    { label: "Länge", value: `${state.config.custom_length ?? (state.config.container_size === "10ft" ? 2.99 : state.config.container_size === "20ft" ? 6.06 : 12.19)} m` },
                    { label: "Breite", value: `${state.config.custom_width ?? 2.44} m` },
                    { label: "Fläche", value: `${state.costs.floorArea.toFixed(1)} m²` },
                    { label: "Gesamt €", value: `€${state.totalCost.grandTotal.toLocaleString("de-DE")}` },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-slate-800/50 rounded-lg p-2 text-center">
                      <p className="text-xs font-bold font-mono text-amber-400">{value}</p>
                      <p className="text-[10px] text-slate-500">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Energy panels */}
            <EnergyEfficiencyPanel config={state.config} />
            <EnergyDemandPanel config={state.config} elements={state.elements} />
          </div>
        </div>

        {/* ── Right workspace ──────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="p-3 space-y-3">

            {/* Tab bar */}
            <div className="flex items-center bg-slate-900/70 border border-slate-700/50 rounded-xl p-1 gap-0.5 overflow-x-auto flex-shrink-0">
              {VIEW_TABS.map(({ id, label, icon: TabIcon }) => (
                <button key={id} onClick={() => setActiveView(id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    activeView === id
                      ? "bg-amber-400/15 text-amber-400 border border-amber-500/30"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                  }`}>
                  <TabIcon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* ── Grundriss ─────────────────────────────────────────────── */}
            {activeView === "grundriss" && (
              <div className="space-y-3">
                {/* Interactive floor plan with all modules visible + door/window placement */}
                <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
                    <div>
                      <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Grundrissplan</h2>
                      <p className="text-[10px] text-slate-600 mt-0.5">
                        {state.modules.length} Modul{state.modules.length !== 1 ? "e" : ""} · Öffnungen platzieren · Maße
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      {state.elements.filter(e => e.kind === "window").length} Fenster
                      · {state.elements.filter(e => e.kind === "door").length} Türen
                    </span>
                  </div>
                  <div className="p-3 border-b border-slate-700/30">
                    <PlacementToolbar
                      mode={placement.mode}
                      onStart={placement.startPlacement}
                      onCancel={placement.cancelPlacement}
                    />
                  </div>
                  <div className="p-4">
                    <InteractiveFloorplan
                      key={`fp-${state.modules.map(m => m.id).join('-')}`}
                      config={state.config}
                      elements={placement.elements}
                      selectedId={placement.selectedId}
                      mode={placement.mode}
                      modules={state.modules}
                      onPlace={placement.placeElement}
                      onSelect={placement.selectElement}
                      onMove={placement.moveElement}
                      onDeselect={() => placement.selectElement(null)}
                      onUpdateElement={placement.updateElement}
                      onDeleteElement={placement.deleteElement}
                    />
                  </div>
                </div>

                {/* Modulbearbeitung below */}
                <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
                    <div>
                      <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Modulbearbeitung</h2>
                      <p className="text-[10px] text-slate-500 mt-0.5">Module andocken · verschieben · duplizieren · löschen</p>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                      <span className="bg-slate-800 rounded px-2 py-0.5">
                        {moduleLayout.modules.length} Modul{moduleLayout.modules.length !== 1 ? "e" : ""}
                      </span>
                      <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded px-2 py-0.5 font-mono">
                        {moduleLayout.totalArea.toFixed(1)} m²
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <ModuleFloorplan
                      modules={moduleLayout.modules}
                      selectedId={moduleLayout.selectedId}
                      activeLevel={moduleLayout.activeLevel}
                      setActiveLevel={moduleLayout.setActiveLevel}
                      levels={moduleLayout.levels}
                      addLevel={moduleLayout.addLevel}
                      placingType={moduleLayout.placingType}
                      placingCustomDims={moduleLayout.placingCustomDims}
                      dockPositions={moduleLayout.dockPositions}
                      onPlace={moduleLayout.placeModule}
                      onSelect={moduleLayout.selectModule}
                      onDelete={moduleLayout.deleteModule}
                      onDuplicate={moduleLayout.duplicateModule}
                      onMove={moduleLayout.moveModule}
                      onDeselect={() => moduleLayout.selectModule(null)}
                      startPlacing={moduleLayout.startPlacing}
                      cancelPlacing={moduleLayout.cancelPlacing}
                      structuralCheck={structuralCheck}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── Fassade ───────────────────────────────────────────────── */}
            {activeView === "facade" && (
              <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-700/50">
                  <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Fassade — Außenansicht</h2>
                  <p className="text-[10px] text-slate-600 mt-0.5">Wandflächen · Außenmaterial · Öffnungen in Elevationsansicht</p>
                </div>
                <div className="p-4">
                  <FacadeView config={state.config} elements={state.elements} modules={state.modules} />
                </div>
              </div>
            )}

            {/* ── 2D Ansicht ────────────────────────────────────────────── */}
            {activeView === "structure" && (
              <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-700/50">
                  <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Technische 2D-Ansicht</h2>
                  <p className="text-[10px] text-slate-600 mt-0.5">Modulstruktur · Rasterachsen · Maßketten</p>
                </div>
                <div className="p-4">
                  <TechnicalLayoutView modules={state.modules} config={state.config} />
                </div>
              </div>
            )}

            {/* ── 3D Ansicht ────────────────────────────────────────────── */}
            {activeView === "3d" && (
              <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-700/50">
                  <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">3D Ansicht — Raumvisualisierung</h2>
                  <p className="text-[10px] text-slate-600 mt-0.5">Außenvolumen · Dach · Fassade · Öffnungen · drehbar</p>
                </div>
                <div className="p-4">
                  <Floorplan3DPreview config={state.config} elements={state.elements} modules={state.modules} />
                </div>
              </div>
            )}

            {/* ── Innenausbau ───────────────────────────────────────────── */}
            {activeView === "interior" && (
              <InteriorViewWithSwitch
                state={state}
                modules={state.modules}
                elements={state.elements}
                walls={state.walls}
                onWallsChange={state.setWalls}
                config={state.config}
                placement={placement}
              />
            )}

            {/* ── Montageplan ──────────────────────────────────────────── */}
            {activeView === "schedule" && (
              <ScheduleGenerator
                config={state.config}
                interiorConfig={state.interiorConfig}
                costs={state.costs}
                interiorCosts={state.interiorCosts}
                projectName={state.projectName}
                modules={state.modules}
              />
            )}

          </div>
        </div>
      </div>

      {/* ── Save Dialog ───────────────────────────────────────────────── */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              {state.projectId ? "Projekt aktualisieren" : "Projekt speichern"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">Projektname *</Label>
              <Input value={state.projectName} onChange={(e) => state.setProjectName(e.target.value)}
                placeholder="z.B. Bürocontainer Muster GmbH"
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 h-8 text-sm"
                onKeyDown={(e) => e.key === "Enter" && handleSave()} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-xs">Kunde (optional)</Label>
                <Input value={state.customerName} onChange={(e) => state.setCustomerName(e.target.value)}
                  placeholder="Kundenname" className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 h-8 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-300 text-xs">E-Mail (optional)</Label>
                <Input value={state.customerEmail} onChange={(e) => state.setCustomerEmail(e.target.value)}
                  placeholder="kunde@firma.de" className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 h-8 text-sm" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">Status</Label>
              <Select value={state.status} onValueChange={state.setStatus}>
                <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200 h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="entwurf"       className="text-slate-200 focus:bg-amber-400/20">Entwurf</SelectItem>
                  <SelectItem value="angebot"       className="text-slate-200 focus:bg-amber-400/20">Angebot</SelectItem>
                  <SelectItem value="bestellung"    className="text-slate-200 focus:bg-amber-400/20">Bestellung</SelectItem>
                  <SelectItem value="abgeschlossen" className="text-slate-200 focus:bg-amber-400/20">Abgeschlossen</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-xs">Notizen (optional)</Label>
              <Textarea value={state.notes} onChange={(e) => state.setNotes(e.target.value)}
                placeholder="Anmerkungen..." rows={2}
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 resize-none text-sm" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-800 h-8 text-xs">
              Abbrechen
            </Button>
            <Button onClick={handleSave} disabled={saving || !state.projectName.trim()}
              className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold h-8 text-xs">
              {saving ? "Speichert..." : state.projectId ? "Aktualisieren" : "Speichern"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}