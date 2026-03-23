import { useState, useMemo, useCallback, useEffect } from "react";
import { calculateCosts, DEFAULT_CONFIG, DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";
import { calculateInteriorCosts, DEFAULT_INTERIOR_CONFIG } from "@/components/interior/interiorCalculator";
import { validateConfig } from "@/components/configurator/configValidation";
import { getBoundingBox, MODULE_DEFS, getModuleDef } from "@/hooks/useModuleLayout";

/**
 * Single source of truth for the entire configurator.
 * All views (Grundriss, Fassade, 2D, 3D, Innenausbau) read from
 * and write to this shared state. Costs are always derived live.
 */
export function useConfiguratorState(settings = DEFAULT_SETTINGS) {
  // ── Modules (drives container dimensions) ─────────────────────────
  const [modules, setModulesRaw] = useState([{ id: 1, type: "6m", gx: 0, gy: 0 }]);

  // ── Core config (container structure) ─────────────────────────────
  // Config is kept separately so manual sidebar changes still work.
  // Module changes override custom_length/custom_width in derived config.
  const [config, setConfig] = useState({ ...DEFAULT_CONFIG });
  const [prevConfig, setPrevConfig] = useState(null);

  // ── Interior config ────────────────────────────────────────────────
  const [interiorConfig, setInteriorConfig] = useState({ ...DEFAULT_INTERIOR_CONFIG });
  const [prevInteriorConfig, setPrevInteriorConfig] = useState(null);

  // ── Floorplan elements (doors, windows, walls placed on canvas) ────
  const [elements, setElements] = useState([]);

  // ── Interior placed elements (walls, sockets, sanitary, furniture) ─
  const [interiorElements, setInteriorElements] = useState([]);

  // ── Interior drawn walls ────────────────────────────────────────────
  const [walls, setWalls] = useState([]);

  // ── Project metadata ───────────────────────────────────────────────
  const [projectId, setProjectId] = useState(null);
  const [projectName, setProjectName] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [status, setStatus] = useState("entwurf");
  const [notes, setNotes] = useState("");

  // ── Live derived values ────────────────────────────────────────────
  const mergedSettings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...settings }), [settings]);
  const hourlyRate = mergedSettings.hourly_rate || 55;

  // Derive effective config from modules — always reflects current module layout
  const effectiveConfig = useMemo(() => {
    if (modules.length === 0) return config;
    const bbox = getBoundingBox(modules);
    const totalLength = Math.round((bbox.maxX - bbox.minX) * 100) / 100;
    const totalWidth  = Math.round((bbox.maxY - bbox.minY) * 100) / 100;
    if (modules.length === 1) {
      // Single module: map to the closest standard container size
      const def = getModuleDef(modules[0]);
      const sizeMap = { 3: "10ft", 6: "20ft", 12: "40ft" };
      const size = sizeMap[def.length] || "sonder";
      if (size !== "sonder") return { ...config, container_size: size, custom_length: null, custom_width: null };
    }
    return { ...config, container_size: "sonder", custom_length: totalLength, custom_width: totalWidth };
  }, [modules, config]);

  // Merge module-derived dimensions into interiorConfig so interior calculations
  // always reflect the real building footprint, not stale/default values.
  const mergedInteriorConfig = useMemo(() => ({
    ...interiorConfig,
    container_size: effectiveConfig.container_size,
    custom_length: effectiveConfig.custom_length,
    custom_width: effectiveConfig.custom_width,
  }), [interiorConfig, effectiveConfig.container_size, effectiveConfig.custom_length, effectiveConfig.custom_width]);

  const costs = useMemo(() => calculateCosts(effectiveConfig, mergedSettings), [effectiveConfig, mergedSettings]);

  // Merge placed interior elements into interiorConfig for live cost calculation
  const mergedInteriorConfigWithElements = useMemo(() => {
    // Count placed elements by type
    const counts = {};
    interiorElements.forEach(el => { counts[el.type] = (counts[el.type] || 0) + 1; });
    const innerWallCount = interiorElements.filter(el => el.kind === "inner_wall").length;
    return {
      ...mergedInteriorConfig,
      // Add placed elements on top of slider values
      sockets_count:   (mergedInteriorConfig.sockets_count  || 0) + (counts.socket    || 0),
      switches_count:  (mergedInteriorConfig.switches_count || 0) + (counts.switch    || 0),
      led_points_count:(mergedInteriorConfig.led_points_count||0) + (counts.led_point || 0),
      network_sockets: (mergedInteriorConfig.network_sockets|| 0) + (counts.network   || 0),
      sinks_count:     (mergedInteriorConfig.sinks_count    || 0) + (counts.sink      || 0),
      wc_count:        (mergedInteriorConfig.wc_count       || 0) + (counts.wc        || 0),
      showers_count:   (mergedInteriorConfig.showers_count  || 0) + (counts.shower    || 0),
      desks_count:     (mergedInteriorConfig.desks_count    || 0) + (counts.desk      || 0),
      shelves_count:   (mergedInteriorConfig.shelves_count  || 0) + (counts.shelf     || 0),
      cabinets_count:  (mergedInteriorConfig.cabinets_count || 0) + (counts.cabinet   || 0),
      extra_inner_walls: (mergedInteriorConfig.extra_inner_walls || 0) + innerWallCount,
    };
  }, [mergedInteriorConfig, interiorElements]);

  const interiorCosts = useMemo(() => calculateInteriorCosts(mergedInteriorConfigWithElements, hourlyRate), [mergedInteriorConfigWithElements, hourlyRate]);
  const conflicts = useMemo(() => validateConfig(effectiveConfig), [effectiveConfig]);

  // Combined total cost (structure + interior)
  const totalCost = useMemo(() => ({
    ...costs,
    interiorMaterial: interiorCosts.material_cost || 0,
    interiorLabor: interiorCosts.labor_cost || 0,
    interiorTotal: interiorCosts.total || 0,
    grandTotal: costs.total + (interiorCosts.total || 0),
    pricePerSqm: costs.floorArea > 0
      ? Math.round((costs.total + (interiorCosts.total || 0)) / costs.floorArea)
      : 0,
  }), [costs, interiorCosts]);

  // ── Debug: log full ProjectState on key changes ────────────────────
  useEffect(() => {
    console.log('[ProjectState]', {
      modules,
      elements,
      interiorElements,
      config: effectiveConfig,
      costs: { total: costs.total },
    });
  }, [modules, elements]); // only log on structural changes

  // ── Handlers ──────────────────────────────────────────────────────
  const updateModules = useCallback((newModules) => {
    setModulesRaw(newModules);
    console.log('[ProjectState] modules updated:', newModules);
  }, []);

  const updateConfig = useCallback((newConfig) => {
    setPrevConfig((prev) => prev ?? newConfig);
    setConfig(newConfig);
  }, []);

  const updateInteriorConfig = useCallback((newInteriorConfig) => {
    setPrevInteriorConfig((prev) => prev ?? newInteriorConfig);
    setInteriorConfig(newInteriorConfig);
  }, []);

  const updateElements = useCallback((newElements) => {
    setElements(newElements);
    // Keep config counts in sync with placed elements
    const doorCount = newElements.filter((e) => e.kind === "door").length;
    const windowCount = newElements.filter((e) => e.kind === "window").length;
    setConfig((prev) => {
      if (prev.doors_count === doorCount && prev.windows_count === windowCount) return prev;
      return { ...prev, doors_count: doorCount, windows_count: windowCount };
    });
  }, []);

  const addElement = useCallback((element) => {
    setElements((prev) => {
      const next = [...prev, element];
      const doorCount = next.filter((e) => e.kind === "door").length;
      const windowCount = next.filter((e) => e.kind === "window").length;
      setConfig((c) => ({ ...c, doors_count: doorCount, windows_count: windowCount }));
      return next;
    });
  }, []);

  const removeElement = useCallback((elementId) => {
    setElements((prev) => {
      const next = prev.filter((e) => e.id !== elementId);
      const doorCount = next.filter((e) => e.kind === "door").length;
      const windowCount = next.filter((e) => e.kind === "window").length;
      setConfig((c) => ({ ...c, doors_count: doorCount, windows_count: windowCount }));
      return next;
    });
  }, []);

  const updateElement = useCallback((elementId, updates) => {
    setElements((prev) => prev.map((e) => e.id === elementId ? { ...e, ...updates } : e));
  }, []);

  const applyConflictFix = useCallback((conflict) => {
    setPrevConfig(config);
    if (conflict.fix) setConfig((prev) => conflict.fix.apply(prev));
  }, [config]);

  const applyAllFixes = useCallback(() => {
    setConfig((prev) => conflicts.reduce((cfg, c) => c.fix ? c.fix.apply(cfg) : cfg, prev));
  }, [conflicts]);

  const loadProject = useCallback((project) => {
    const loadedConfig = {
      container_size: project.container_size || DEFAULT_CONFIG.container_size,
      custom_length: project.custom_length,
      custom_width: project.custom_width,
      usage_type: project.usage_type || DEFAULT_CONFIG.usage_type,
      doors_count: project.doors_count ?? DEFAULT_CONFIG.doors_count,
      windows_count: project.windows_count ?? DEFAULT_CONFIG.windows_count,
      inner_walls_count: project.inner_walls_count ?? DEFAULT_CONFIG.inner_walls_count,
      wall_material: project.wall_material || DEFAULT_CONFIG.wall_material,
      insulation: project.insulation || DEFAULT_CONFIG.insulation,
      floor_material: project.floor_material || DEFAULT_CONFIG.floor_material,
      roof_type: project.roof_type || DEFAULT_CONFIG.roof_type,
      exterior_color: project.exterior_color || DEFAULT_CONFIG.exterior_color,
      has_electrics: project.has_electrics ?? false,
      has_climate: project.has_climate ?? false,
      has_plumbing: project.has_plumbing ?? false,
      has_fire_protection: project.has_fire_protection ?? false,
      has_alarm: project.has_alarm ?? false,
      has_solar: project.has_solar ?? false,
      door_type: project.door_type || DEFAULT_CONFIG.door_type,
      window_type: project.window_type || DEFAULT_CONFIG.window_type,
      coating_type: project.coating_type || DEFAULT_CONFIG.coating_type,
    };

    // Load interior config if stored
    if (project.interior_config_json) {
      try { setInteriorConfig(JSON.parse(project.interior_config_json)); } catch {}
    }

    // Load elements — prefer direct array, fallback to JSON string
    if (Array.isArray(project.elements) && project.elements.length > 0) {
      setElements(project.elements);
    } else if (project.elements_json) {
      try { setElements(JSON.parse(project.elements_json)); } catch {}
    }

    if (project.interior_elements_json) {
      try { setInteriorElements(JSON.parse(project.interior_elements_json)); } catch {}
    }

    if (Array.isArray(project.walls) && project.walls.length > 0) {
      setWalls(project.walls);
    } else if (project.walls_json) {
      try { setWalls(JSON.parse(project.walls_json)); } catch {}
    }

    // Load modules — prefer direct array, fallback to JSON string
    // Ensure every module is editable (no locked/static flags)
    if (Array.isArray(project.modules) && project.modules.length > 0) {
      const editableModules = project.modules.map((m, idx) => ({
        id: m.id ?? idx + 1,
        type: m.type || "6m",
        gx: m.gx ?? 0,
        gy: m.gy ?? 0,
        level: m.level ?? 0,
        ...(m.customDims ? { customDims: m.customDims } : {}),
      }));
      setModulesRaw(editableModules);
      console.log('[loadProject] modules loaded:', editableModules);
    } else if (project.modules_json) {
      try {
        const parsed = JSON.parse(project.modules_json);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const editableModules = parsed.map((m, idx) => ({
            id: m.id ?? idx + 1,
            type: m.type || "6m",
            gx: m.gx ?? 0,
            gy: m.gy ?? 0,
            level: m.level ?? 0,
            ...(m.customDims ? { customDims: m.customDims } : {}),
          }));
          setModulesRaw(editableModules);
          console.log('[loadProject] modules from JSON:', editableModules);
        }
      } catch {}
    }

    setConfig(loadedConfig);
    setPrevConfig(null);
    setPrevInteriorConfig(null);
    setProjectId(project.id);
    setProjectName(project.name || "");
    setCustomerName(project.customer_name || "");
    setCustomerEmail(project.customer_email || "");
    setStatus(project.status || "entwurf");
    setNotes(project.notes || "");
  }, []);

  const reset = useCallback(() => {
    setConfig({ ...DEFAULT_CONFIG });
    setInteriorConfig({ ...DEFAULT_INTERIOR_CONFIG });
    setElements([]);
    setInteriorElements([]);
    setWalls([]);
    setModulesRaw([{ id: Date.now(), type: "6m", gx: 0, gy: 0 }]);
    setPrevConfig(null);
    setPrevInteriorConfig(null);
    setProjectId(null);
    setProjectName("");
    setCustomerName("");
    setCustomerEmail("");
    setStatus("entwurf");
    setNotes("");
  }, []);

  // Serialized state for saving
  const getSavePayload = useCallback(() => ({
    name: projectName.trim(),
    customer_name: customerName.trim() || undefined,
    customer_email: customerEmail.trim() || undefined,
    status,
    notes: notes.trim() || undefined,
    ...effectiveConfig,
    total_cost: totalCost.grandTotal,
    material_cost: costs.material,
    labor_cost: costs.labor,
    transport_cost: costs.transport,
    reserve_cost: costs.reserve,
    // Store serialized sub-states for full restore
    interior_config_json: JSON.stringify(interiorConfig),
    elements_json: JSON.stringify(elements),
    modules_json: JSON.stringify(modules),
    interior_elements_json: JSON.stringify(interiorElements),
    walls_json: JSON.stringify(walls),
  }), [projectName, customerName, customerEmail, status, notes, effectiveConfig, totalCost, costs, interiorConfig, elements, modules, interiorElements, walls]);

  return {
    // State
    config: effectiveConfig,   // always reflects module layout
    rawConfig: config,         // the user-edited sidebar config (without module overrides)
    prevConfig,
    interiorConfig,
    prevInteriorConfig,
    elements,
    interiorElements,
    setInteriorElements,
    walls,
    setWalls,
    modules,
    projectId,
    projectName,
    customerName,
    customerEmail,
    status,
    notes,

    // Setters (metadata)
    setProjectId,
    setProjectName,
    setCustomerName,
    setCustomerEmail,
    setStatus,
    setNotes,

    // Updaters (logic)
    updateConfig,
    updateInteriorConfig,
    updateElements,
    updateModules,
    addElement,
    removeElement,
    updateElement,
    applyConflictFix,
    applyAllFixes,
    loadProject,
    reset,
    getSavePayload,

    // Derived
    costs,
    interiorCosts,
    totalCost,
    conflicts,
    hourlyRate,
    mergedInteriorConfig,              // interior config with real module dimensions merged in
    mergedInteriorConfigWithElements,  // + placed interior elements counted
  };
}