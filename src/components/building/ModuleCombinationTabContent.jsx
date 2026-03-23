import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ContainerPreview from "@/components/configurator/ContainerPreview";
import Floorplan2DRenderer from "@/components/floorplan/Floorplan2DRenderer";
import Floorplan3DRenderer from "@/components/floorplan/Floorplan3DRenderer";
import BuildingConfigPanel from "@/components/building/BuildingConfigPanel";
import InteractiveFloorplan from "@/components/floorplan/InteractiveFloorplan";
import PlacementToolbar from "@/components/floorplan/PlacementToolbar";
import MaterialSelector from "@/components/configurator/MaterialSelector";
import SyncedCostPanel from "@/components/configurator/SyncedCostPanel";
import InteriorConfigPanel from "@/components/interior/InteriorConfigPanel";

export default function ModuleCombinationTabContent({
  activeTab,
  combination,
  projectState,
  config,
  placement,
  interiorConfig,
  onInteriorConfigChange,
}) {
  const renderTabContent = () => {
    switch (activeTab) {
      case "overview":
        return <OverviewTab combination={combination} projectState={projectState} />;
      
      case "floorplan":
        return (
          <div className="space-y-3">
            {projectState.project.floorplan && (
              <Card className="bg-slate-900/70 border-slate-700/50">
                <CardHeader className="border-b border-slate-700/30">
                  <CardTitle className="text-sm">Grundriss – Interaktive Bearbeitung</CardTitle>
                  <CardDescription>Klicke auf Räume zum Auswählen</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <SyncedFloorplanComponent
                    floorplan={projectState.project.floorplan}
                    totalArea={projectState.totalArea}
                    roomCount={projectState.roomCount}
                  />
                </CardContent>
              </Card>
            )}
            {combination.space_distribution && (
              <RoomDistributionDetails distribution={combination.space_distribution} />
            )}
          </div>
        );

      case "2d":
        return (
          <Card className="bg-slate-900/70 border-slate-700/50">
            <CardHeader className="border-b border-slate-700/30">
              <CardTitle className="text-sm">2D-Vorschau</CardTitle>
              <CardDescription>Draufsicht der Modulkombination</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              {projectState.project.floorplan ? (
                <Floorplan2DRenderer floorplan={projectState.project.floorplan} />
              ) : (
                <ContainerPreview config={config} />
              )}
            </CardContent>
          </Card>
        );

      case "3d":
        return (
          <Card className="bg-slate-900/70 border-slate-700/50" style={{ minHeight: "500px" }}>
            <CardHeader className="border-b border-slate-700/30">
              <CardTitle className="text-sm">3D-Vorschau</CardTitle>
              <CardDescription>Räumliche Ansicht der Kombination</CardDescription>
            </CardHeader>
            <CardContent className="pt-4 h-[450px]">
              {projectState.project.floorplan ? (
                <Floorplan3DRenderer
                  floorplan={projectState.project.floorplan}
                  modules={projectState.project.modules || []}
                  config={config}
                />
              ) : null}
            </CardContent>
          </Card>
        );

      case "modules":
        return (
          <BuildingConfigPanel projectId={projectState.project.id} />
        );

      case "openings":
        return (
          <div className="space-y-3">
            <Card className="bg-slate-900/70 border-slate-700/50">
              <CardHeader className="border-b border-slate-700/30">
                <CardTitle className="text-sm">Fenster & Türen</CardTitle>
                <CardDescription>Öffnungen platzieren und konfigurieren</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <PlacementToolbar
                  mode={placement.mode}
                  onStart={placement.startPlacement}
                  onCancel={placement.cancelPlacement}
                />
              </CardContent>
            </Card>

            <Card className="bg-slate-900/70 border-slate-700/50">
              <CardHeader className="border-b border-slate-700/30">
                <CardTitle className="text-sm">Interaktiver Editor</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <InteractiveFloorplan
                  config={config}
                  elements={placement.elements}
                  selectedId={placement.selectedId}
                  mode={placement.mode}
                  onPlace={placement.placeElement}
                  onSelect={placement.selectElement}
                  onMove={placement.moveElement}
                  onDeselect={() => placement.selectElement(null)}
                  onUpdateElement={placement.updateElement}
                  onDeleteElement={placement.deleteElement}
                />
              </CardContent>
            </Card>
          </div>
        );

      case "interior":
        return (
          <Card className="bg-slate-900/70 border-slate-700/50">
            <CardHeader className="border-b border-slate-700/30">
              <CardTitle className="text-sm">Innenausbau-Konfiguration</CardTitle>
              <CardDescription>Räume, Möbel und Ausstattung</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <InteriorConfigPanel
                config={interiorConfig}
                onChange={onInteriorConfigChange}
              />
            </CardContent>
          </Card>
        );

      case "materials":
        return (
          <Card className="bg-slate-900/70 border-slate-700/50">
            <CardHeader className="border-b border-slate-700/30">
              <CardTitle className="text-sm">Materialien & Farben</CardTitle>
              <CardDescription>Außen-, Wand- und Bodenbeläge</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <MaterialSelector config={config} onChange={() => {}} />
            </CardContent>
          </Card>
        );

      case "costs":
        return (
          <div className="space-y-3">
            {projectState.costs && (
              <SyncedCostPanel
                costs={projectState.costs}
                isDirty={projectState.isDirty}
                lastSaved={projectState.lastSaved}
              />
            )}
            <CostDetailsCard combination={combination} costs={projectState.costs} />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      {renderTabContent()}
    </div>
  );
}

// ── Tab Content Components ────────────────────────────────────────────

function OverviewTab({ combination, projectState }) {
  return (
    <div className="space-y-4">
      <Card className="bg-slate-900/70 border-slate-700/50">
        <CardHeader>
          <CardTitle className="text-base">{combination.name}</CardTitle>
          <CardDescription className="text-sm mt-2">
            {combination.description}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Basisdaten */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <DataBox label="Module" value={combination.module_count} />
            <DataBox label="Ebenen" value={combination.levels} />
            <DataBox label="Grundfläche" value={`${combination.floor_area} m²`} />
            <DataBox label="Preis" value={combination.price_range} />
          </div>

          {/* Kategorien */}
          <div className="pt-3 border-t border-slate-700/30">
            <p className="text-xs text-slate-400 mb-2">Kategorien</p>
            <div className="flex flex-wrap gap-2">
              {combination.categories?.map((cat) => (
                <Badge key={cat} className="bg-sky-500/20 text-sky-300 border-sky-500/30">
                  {cat}
                </Badge>
              ))}
            </div>
          </div>

          {/* Typische Nutzung */}
          {combination.typical_use && (
            <div className="pt-3 border-t border-slate-700/30">
              <p className="text-xs text-slate-400 mb-1">Typische Nutzung</p>
              <p className="text-sm text-slate-300">{combination.typical_use}</p>
            </div>
          )}

          {/* Öffnungen */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-700/30">
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/30">
              <p className="text-xs text-slate-500 mb-1">Türen</p>
              <p className="font-semibold text-amber-400 text-lg">
                {combination.doors_windows?.doors}×
              </p>
              {combination.doors_windows?.door_description && (
                <p className="text-[10px] text-slate-500 mt-1">
                  {combination.doors_windows.door_description}
                </p>
              )}
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/30">
              <p className="text-xs text-slate-500 mb-1">Fenster</p>
              <p className="font-semibold text-amber-400 text-lg">
                {combination.doors_windows?.windows}×
              </p>
              {combination.doors_windows?.window_description && (
                <p className="text-[10px] text-slate-500 mt-1">
                  {combination.doors_windows.window_description}
                </p>
              )}
            </div>
          </div>

          {/* Projekt-Status */}
          {projectState.project.id && (
            <div className="pt-3 border-t border-slate-700/30">
              <p className="text-xs text-slate-400 mb-2">Projekt-Status</p>
              <div className="flex items-center gap-2">
                <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                  Aktiv
                </Badge>
                <span className="text-xs text-slate-500">
                  ID: <span className="font-mono text-amber-400">{projectState.project.id}</span>
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function RoomDistributionDetails({ distribution }) {
  return (
    <Card className="bg-slate-900/70 border-slate-700/50">
      <CardHeader>
        <CardTitle className="text-sm">Raumaufteilung</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {distribution.rooms?.map((room, idx) => (
          <div key={idx} className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/30">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-slate-200 text-sm">{room.name}</p>
                <p className="text-xs text-amber-400 mt-0.5">{room.size}</p>
              </div>
            </div>
            {room.description && (
              <p className="text-xs text-slate-500 mt-2">{room.description}</p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function DataBox({ label, value }) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-3 text-center border border-slate-700/30">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="font-semibold text-amber-400 text-base">{value}</p>
    </div>
  );
}

function CostDetailsCard({ combination, costs }) {
  return (
    <Card className="bg-slate-900/70 border-slate-700/50">
      <CardHeader>
        <CardTitle className="text-sm">Kostenschätzung</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <CostRow label="Materialien" value={costs?.summary?.material_cost} />
          <CostRow label="Montage" value={costs?.summary?.labor_cost} />
          <CostRow label="Transport" value={costs?.summary?.transport_cost} />
          <CostRow label="Reserve (10%)" value={costs?.summary?.reserve_cost} />
        </div>
        <div className="pt-3 border-t border-slate-700/30 bg-slate-800/50 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-300">Gesamtkosten</span>
            <span className="text-lg font-bold text-amber-400">
              €{costs?.summary?.total?.toFixed(0) || "0"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CostRow({ label, value }) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-2 border border-slate-700/30">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold text-sky-400 text-sm">
        €{value?.toFixed(0) || "0"}
      </p>
    </div>
  );
}

function SyncedFloorplanComponent({ floorplan, totalArea, roomCount }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-400">
        {roomCount} Räume · {totalArea.toFixed(1)} m²
      </p>
      {floorplan && (
        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/30">
          {/* Placeholder für Floorplan-Rendering */}
          <div className="w-full h-64 bg-slate-900 rounded flex items-center justify-center text-slate-500">
            Floorplan-Vorschau
          </div>
        </div>
      )}
    </div>
  );
}