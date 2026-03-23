import { useCallback, useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { generateFloorplanFromTemplate, getTemplateForCombination } from "@/utils/combinationTemplates";
import { calculateBuildingCosts } from "@/components/building/buildingCalculator";

/**
 * Zentraler Hook für vollständigen Projektzustand
 * Verwaltet: Floorplan, Module, Konfiguration, Kosten
 * Alles synchronisiert - eine Änderung aktualisiert alle Views
 */

export const useProjectState = (projectId) => {
  // ─────────────────────────────────────────────────────────────
  // PRIMÄRER ZUSTAND
  // ─────────────────────────────────────────────────────────────

  const [project, setProject] = useState({
    id: projectId || null,
    name: "",
    combinationId: null,
    usageType: null,
    modules: [],
    floorplan: null,
    config: null,
  });

  const [isDirty, setIsDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Auto-save Debounce
  const saveTimeoutRef = useRef(null);
  const projectStateRef = useRef(project);

  // Aktualisiere Referenz bei jeder Änderung
  useEffect(() => {
    projectStateRef.current = project;
  }, [project]);

  // ─────────────────────────────────────────────────────────────
  // BERECHNETE WERTE (reaktiv, synced)
  // ─────────────────────────────────────────────────────────────

  // Gesamtfläche aus Grundriss oder Modulen
  const totalArea = project.floorplan?.metadata?.totalArea ||
    (project.modules.length > 0 ? project.modules.length * 12 : 0);

  // Raumberechnung
  const rooms = project.floorplan?.rooms || [];
  const totalRoomArea = rooms.reduce((sum, room) => sum + (room.area || 0), 0);
  const roomCount = rooms.length;

  // Kosten (mit Live-Berechnung)
  const costs = project.modules.length > 0
    ? calculateBuildingCosts(project.modules, 55)
    : {
        summary: {
          structure: 0,
          materials: 0,
          labor: 0,
          transport: 0,
          contingency: 0,
          total: 0,
        },
        materials_summary: [],
      };

  // ─────────────────────────────────────────────────────────────
  // AKTION: Projekt aus Kombination erzeugen
  // ─────────────────────────────────────────────────────────────

  const generateFromCombination = useCallback(
    async (combinationId, modulesData, config, usageType) => {
      setIsLoading(true);
      setError(null);

      try {
        // 1. Wähle Template basierend auf Kombination
        const template = getTemplateForCombination(
          combinationId,
          modulesData.length,
          usageType
        );

        // 2. Berechne Gesamtfläche
        const calculatedTotalArea = modulesData.reduce(
          (sum, mod) => sum + (mod.area || 12),
          0
        );

        // 3. Generiere Grundriss aus Template
        const floorplan = generateFloorplanFromTemplate(
          template,
          modulesData,
          calculatedTotalArea
        );

        // 4. Erstelle Projekt in der Datenbank
        const projectData = {
          name: `${template.description} - ${new Date().toLocaleDateString("de-DE")}`,
          usage_type: usageType,
          total_cost: 0,
        };

        const createdProject = await base44.entities.ContainerProject.create(
          projectData
        );

        // 5. Erstelle BuildingModule-Records
        const buildingModules = await Promise.all(
          modulesData.map((mod, idx) =>
            base44.entities.BuildingModule.create({
              project_id: createdProject.id,
              module_type: mod.type || "6m",
              position_x: mod.position_x || idx * 6,
              position_y: mod.position_y || 0,
              level: mod.level || 0,
              rotation: 0,
              is_supporting: true,
              status: "valid",
            })
          )
        );

        // 6. Erstelle ConfigVersion
        await base44.entities.ConfigVersion.create({
          project_id: createdProject.id,
          version_name: "v1.0 - Auto-generiert",
          version_number: 1,
          config_json: JSON.stringify(config || {}),
          elements_json: JSON.stringify(floorplan),
          total_cost: costs.summary?.total || 0,
          is_active: true,
        });

        // 7. Aktualisiere lokalen Zustand
        setProject({
          id: createdProject.id,
          name: createdProject.name,
          combinationId,
          usageType,
          modules: buildingModules.map((m) => ({
            id: m.id,
            type: m.module_type,
            position_x: m.position_x,
            position_y: m.position_y,
            level: m.level,
            area: m.module_type === "3m" ? 9 : m.module_type === "6m" ? 18 : 36,
          })),
          floorplan,
          config: config || {},
        });

        setLastSaved(new Date());
        setIsDirty(false);

        return createdProject.id;
      } catch (err) {
        console.error("Fehler beim Generieren des Projekts:", err);
        setError(err.message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [costs]
  );

  // ─────────────────────────────────────────────────────────────
  // AKTION: Floorplan aktualisieren (triggert Kosten-Neubau)
  // ─────────────────────────────────────────────────────────────

  const updateFloorplan = useCallback((newFloorplan) => {
    setProject((prev) => ({
      ...prev,
      floorplan: newFloorplan,
    }));
    setIsDirty(true);
  }, []);

  // ─────────────────────────────────────────────────────────────
  // AKTION: Modul hinzufügen
  // ─────────────────────────────────────────────────────────────

  const addModule = useCallback((moduleData) => {
    setProject((prev) => ({
      ...prev,
      modules: [
        ...prev.modules,
        {
          id: `module_${Date.now()}`,
          ...moduleData,
        },
      ],
    }));
    setIsDirty(true);
  }, []);

  // ─────────────────────────────────────────────────────────────
  // AKTION: Modul entfernen
  // ─────────────────────────────────────────────────────────────

  const removeModule = useCallback((moduleId) => {
    setProject((prev) => ({
      ...prev,
      modules: prev.modules.filter((m) => m.id !== moduleId),
    }));
    setIsDirty(true);
  }, []);

  // ─────────────────────────────────────────────────────────────
  // AKTION: Modul verschieben
  // ─────────────────────────────────────────────────────────────

  const moveModule = useCallback((moduleId, x, y, level) => {
    setProject((prev) => ({
      ...prev,
      modules: prev.modules.map((m) =>
        m.id === moduleId ? { ...m, position_x: x, position_y: y, level } : m
      ),
    }));
    setIsDirty(true);
  }, []);

  // ─────────────────────────────────────────────────────────────
  // AKTION: Raum aktualisieren
  // ─────────────────────────────────────────────────────────────

  const updateRoom = useCallback((roomId, updates) => {
    setProject((prev) => ({
      ...prev,
      floorplan: prev.floorplan
        ? {
            ...prev.floorplan,
            rooms: prev.floorplan.rooms.map((r) =>
              r.id === roomId ? { ...r, ...updates } : r
            ),
          }
        : null,
    }));
    setIsDirty(true);
  }, []);

  // ─────────────────────────────────────────────────────────────
  // AUTO-SAVE (mit Debounce)
  // ─────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isDirty || !project.id) return;

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        // Speichere aktuelle Project-Daten
        if (project.id) {
          await base44.entities.ContainerProject.update(project.id, {
            name: project.name,
            total_cost: costs.summary?.total || 0,
          });

          // Erstelle neue ConfigVersion
          await base44.entities.ConfigVersion.create({
            project_id: project.id,
            version_name: `Auto-save ${new Date().toLocaleTimeString("de-DE")}`,
            version_number: (project.versionNumber || 0) + 1,
            config_json: JSON.stringify(project.config || {}),
            elements_json: JSON.stringify(project.floorplan || {}),
            total_cost: costs.summary?.total || 0,
            is_active: true,
          });

          setLastSaved(new Date());
          setIsDirty(false);
        }
      } catch (err) {
        console.error("Auto-save Fehler:", err);
        setError(err.message);
      }
    }, 1000); // 1 Sekunde Debounce

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [isDirty, project, costs]);

  // ─────────────────────────────────────────────────────────────
  // RÜCKGABEWERTE (Public API)
  // ─────────────────────────────────────────────────────────────

  return {
    // Primärer Zustand
    project,
    isDirty,
    isLoading,
    error,
    lastSaved,

    // Berechnete Werte (synced)
    totalArea,
    roomCount,
    totalRoomArea,
    rooms,
    costs,

    // Aktionen
    generateFromCombination,
    updateFloorplan,
    addModule,
    removeModule,
    moveModule,
    updateRoom,
  };
};