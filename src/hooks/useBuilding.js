import { useState, useCallback, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MODULE_TYPES, GRID_SIZE, gridToGlobalPos } from "@/components/building/moduleDefinitions";
import { validateBuilding } from "@/components/building/buildingValidator";

/**
 * Hook zur Verwaltung der Gebäudestruktur
 */
export function useBuilding(projectId) {
  const queryClient = useQueryClient();
  const [selectedModuleId, setSelectedModuleId] = useState(null);

  // Lade alle Module für das Projekt
  const { data: modules = [], isLoading: loadingModules } = useQuery({
    queryKey: ["building-modules", projectId],
    queryFn: () =>
      projectId
        ? base44.entities.BuildingModule.filter({ project_id: projectId })
        : Promise.resolve([]),
    enabled: !!projectId,
  });

  // Lade Gebäude-Meta
  const { data: building } = useQuery({
    queryKey: ["building", projectId],
    queryFn: () =>
      projectId
        ? base44.entities.Building.filter({ project_id: projectId }).then((b) => b[0])
        : Promise.resolve(null),
    enabled: !!projectId,
  });

  // Validiere Gebäude
  const validation = useMemo(() => validateBuilding(modules), [modules]);

  // Mutation: Modul hinzufügen
  const addModule = useMutation({
    mutationFn: async ({ moduleType, posX, posY, level = 0 }) => {
      const newModule = {
        project_id: projectId,
        module_type: moduleType,
        position_x: posX,
        position_y: posY,
        level,
        rotation: 0,
        is_supporting: true,
        status: "valid",
      };
      return base44.entities.BuildingModule.create(newModule);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["building-modules", projectId] });
      queryClient.invalidateQueries({ queryKey: ["building", projectId] });
      toast.success("Modul hinzugefügt");
    },
    onError: () => toast.error("Fehler beim Hinzufügen des Moduls"),
  });

  // Mutation: Modul verschieben
  const moveModule = useMutation({
    mutationFn: async ({ moduleId, posX, posY, level }) => {
      return base44.entities.BuildingModule.update(moduleId, {
        position_x: posX,
        position_y: posY,
        level,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["building-modules", projectId] });
      queryClient.invalidateQueries({ queryKey: ["building", projectId] });
    },
  });

  // Mutation: Modul löschen
  const deleteModule = useMutation({
    mutationFn: (moduleId) => base44.entities.BuildingModule.delete(moduleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["building-modules", projectId] });
      queryClient.invalidateQueries({ queryKey: ["building", projectId] });
      setSelectedModuleId(null);
      toast.success("Modul gelöscht");
    },
  });

  // Helper: Gebäudestatistiken berechnen
  const buildingStats = useMemo(() => {
    const validModules = modules.filter((m) => m.project_id === projectId);
    if (validModules.length === 0) {
      return {
        moduleCount: 0,
        levels: 0,
        totalLength: 0,
        totalWidth: 0,
        totalArea: 0,
      };
    }

    const allX = validModules.flatMap((m) => [
      m.position_x,
      m.position_x + MODULE_TYPES[m.module_type].length,
    ]);
    const allY = validModules.flatMap((m) => [
      m.position_y,
      m.position_y + MODULE_TYPES[m.module_type].width,
    ]);

    const minX = Math.min(...allX);
    const maxX = Math.max(...allX);
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    const levels = Math.max(...validModules.map((m) => m.level), 0) + 1;

    return {
      moduleCount: validModules.length,
      levels,
      totalLength: maxX - minX,
      totalWidth: maxY - minY,
      totalArea: (maxX - minX) * (maxY - minY) * 2.6 * levels, // Näherung
    };
  }, [modules, projectId]);

  return {
    modules,
    loading: loadingModules,
    validation,
    building,
    selectedModuleId,
    setSelectedModuleId,
    buildingStats,
    addModule,
    moveModule,
    deleteModule,
  };
}