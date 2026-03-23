import React, { useState, useMemo } from "react";
import { useBuilding } from "@/hooks/useBuilding";
import { useBuildingGenerator } from "@/hooks/useBuildingGenerator";
import { base44 } from "@/api/base44Client";
import { MODULE_TYPES } from "./moduleDefinitions";
import BuildingCanvas from "./BuildingCanvas";
import ModuleToolbar from "./ModuleToolbar";
import BuildingStatus from "./BuildingStatus";
import ModuleList from "./ModuleList";
import ModuleListItem from "./ModuleListItem";
import TemplateSelector from "./TemplateSelector";
import ModulePropertiesPanel from "./ModulePropertiesPanel";
import BuildingCostSummary from "./BuildingCostSummary";
import BuildingMaterialList from "./BuildingMaterialList";
import { calculateBuildingCosts } from "./buildingCalculator";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function BuildingConfigPanel({ projectId }) {
  const {
    modules,
    loading,
    validation,
    selectedModuleId,
    setSelectedModuleId,
    buildingStats,
    addModule,
    moveModule,
    deleteModule,
  } = useBuilding(projectId);

  const [configuringModule, setConfiguringModule] = useState(null);
  const [configuringModuleIndex, setConfiguringModuleIndex] = useState(null);
  const { generateBuilding } = useBuildingGenerator(projectId);

  // Berechne Kosten & Materialien in Echtzeit
  const costs = useMemo(
    () => calculateBuildingCosts(modules, 55),
    [modules]
  );

  if (!projectId) {
    return (
      <div className="text-center py-12 text-slate-500">
        Speichern Sie zuerst ein Projekt, um Module hinzuzufügen.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
      </div>
    );
  }

  const selectedModule = modules.find((m) => m.id === selectedModuleId);

  const handleAddModule = async (moduleType) => {
    // Platziere neues Modul oben-links, mit Abstand zu bestehenden Modulen
    let posX = 0,
      posY = 0;

    if (modules.length > 0) {
      // Platziere rechts neben dem letzten Modul
      const lastModule = modules[modules.length - 1];
      const lastDims = MODULE_TYPES[lastModule.module_type];
      posX = lastModule.position_x + lastDims.length;
      posY = lastModule.position_y;
    }

    addModule.mutate({ moduleType, posX, posY, level: 0 });
  };

  const handleMoveModule = (moduleId, posX, posY, level) => {
    moveModule.mutate({ moduleId, posX, posY, level });
  };

  const handleDeleteModule = (moduleId) => {
    if (confirm("Modul wirklich löschen?")) {
      deleteModule.mutate(moduleId);
    }
  };

  const handleDuplicateModule = async (moduleId) => {
    const module = modules.find((m) => m.id === moduleId);
    if (!module) return;

    // Dupliziere mit Offset
    const dims = MODULE_TYPES[module.module_type];
    addModule.mutate({
      moduleType: module.module_type,
      posX: module.position_x + dims.length,
      posY: module.position_y,
      level: module.level,
    });
  };

  const handleSelectTemplate = async (templateId) => {
    if (modules.length > 0) {
      if (!confirm("Existierende Module werden gelöscht. Fortfahren?")) {
        return;
      }
      // Lösche alle existierenden Module
      for (const m of modules) {
        await deleteModule.mutateAsync(m.id);
      }
    }
    generateBuilding.mutate(templateId);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_280px] gap-4">
      {/* Sidebar Links: Toolbar + Liste */}
      <div className="space-y-3 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto">
        <TemplateSelector
          onSelectTemplate={handleSelectTemplate}
          isLoading={generateBuilding.isPending}
        />

        <ModuleToolbar
          onAddModule={handleAddModule}
          selectedModule={selectedModule}
          onDeleteModule={handleDeleteModule}
          onDuplicateModule={handleDuplicateModule}
          isLoading={addModule.isPending || deleteModule.isPending}
        />

        <BuildingStatus validation={validation} stats={buildingStats} />

        {modules.length > 0 && (
          <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-700/50">
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Module ({modules.length})
              </h3>
            </div>
            <div className="p-3 space-y-2 max-h-96 overflow-y-auto">
              {modules.map((module, idx) => (
                <ModuleListItem
                  key={module.id}
                  module={module}
                  index={idx}
                  isSelected={selectedModuleId === module.id}
                  onSelect={() => setSelectedModuleId(module.id)}
                  onDelete={handleDeleteModule}
                  onConfigure={(mod, modIdx) => {
                    setConfiguringModule(mod);
                    setConfiguringModuleIndex(modIdx);
                  }}
                />
              ))}
            </div>
          </div>
        )}

      {/* Modul-Eigenschaften Dialog */}
      {configuringModule && (
        <ModulePropertiesPanel
          module={configuringModule}
          moduleIndex={configuringModuleIndex}
          onClose={() => {
            setConfiguringModule(null);
            setConfiguringModuleIndex(null);
          }}
          onSave={() => {
            setConfiguringModule(null);
            setConfiguringModuleIndex(null);
          }}
        />
      )}
      </div>

      {/* Canvas: Gebäudevisualisierung */}
      <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden p-4">
        <BuildingCanvas
          modules={modules}
          selectedId={selectedModuleId}
          onSelect={setSelectedModuleId}
          onMove={handleMoveModule}
          onDelete={handleDeleteModule}
          validation={validation}
        />
      </div>

      {/* Sidebar Rechts: Kosten + Materialien */}
      <div className="space-y-3 lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto">
        <BuildingCostSummary costs={costs} />
        <BuildingMaterialList
          materials={costs.materials_summary}
          title="Materialien"
        />
      </div>
    </div>
  );
}