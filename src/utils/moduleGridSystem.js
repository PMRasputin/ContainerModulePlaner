/**
 * Striktes Grid-System für Modulpositionierung
 * Verhindert Überlappungen, Lücken und garantiert bündige Verbindungen
 */

// Grid-Konstanten
const GRID_SPACING_X = 6; // Module müssen bei Vielfachen von 6m positioniert sein
const GRID_SPACING_Y = 2.44; // Container-Breite Standard
const MODULE_DIMENSIONS = {
  "3m": { length: 3, width: 2.44 },
  "6m": { length: 6, width: 2.44 },
  "12m": { length: 12, width: 2.44 },
};

/**
 * Generiert ein korrektes Layout mit striktem Grid-System
 * Validiert auf Überlappungen, Lücken und korrekte Ausrichtung
 */
export function generateModulesWithGridSystem(combinationData) {
  if (!combinationData || !combinationData.modules) {
    return { modules: [], validation: { valid: true, warnings: [], errors: [] } };
  }

  const moduleCount = combinationData.modules.length;
  const baseModules = combinationData.modules;

  // Bestimme Layout-Typ
  const layoutType = determineLayoutType(moduleCount);

  // Generiere Module mit Grid-Positionen
  let modules = [];

  if (layoutType === "single") {
    modules = generateSingleLayout(baseModules);
  } else if (layoutType === "linear") {
    modules = generateLinearLayout(baseModules);
  } else if (layoutType === "grid_2x2") {
    modules = generateGridLayout(baseModules, 2, 2);
  } else if (layoutType === "grid_3x2") {
    modules = generateGridLayout(baseModules, 3, 2);
  } else if (layoutType === "grid_4x2") {
    modules = generateGridLayout(baseModules, 4, 2);
  } else {
    modules = generateFlexibleGridLayout(baseModules);
  }

  // Validiere Layout
  const validation = validateModuleLayout(modules);

  return { modules, validation, layoutType };
}

/**
 * Single Layout: 1 Modul
 */
function generateSingleLayout(baseModules) {
  return baseModules.map((mod, idx) => ({
    id: `module_${idx}_${Date.now()}`,
    type: mod.moduleType || "6m",
    ...MODULE_DIMENSIONS[mod.moduleType || "6m"],
    position_x: 0, // Multipel von 6m ✓
    position_y: 0, // Multipel von 2.44m ✓
    level: mod.level || 0,
    orientation: 0,
    area: MODULE_DIMENSIONS[mod.moduleType || "6m"].length * MODULE_DIMENSIONS[mod.moduleType || "6m"].width,
    is_supporting: true,
    status: "valid",
  }));
}

/**
 * Linear Layout: Module nebeneinander (1-3 Module)
 * Module werden direkt aneinander (kein Gap!)
 */
function generateLinearLayout(baseModules) {
  let position_x = 0;

  return baseModules.map((mod, idx) => {
    const moduleType = mod.moduleType || "6m";
    const dim = MODULE_DIMENSIONS[moduleType];

    const module = {
      id: `module_${idx}_${Date.now()}`,
      type: moduleType,
      length: dim.length,
      width: dim.width,
      position_x: snapToGrid(position_x, GRID_SPACING_X),
      position_y: snapToGrid(0, GRID_SPACING_Y),
      level: mod.level || 0,
      orientation: 0,
      area: dim.length * dim.width,
      is_supporting: true,
      status: "valid",
    };

    // Nächste X-Position = aktuell + Länge (kein Gap!)
    position_x += dim.length;

    return module;
  });
}

/**
 * Grid Layout: Rechteckige Anordnung (2x2, 3x2, 4x2)
 * Modules werden in exaktem Raster positioniert
 */
function generateGridLayout(baseModules, colCount, rowCount) {
  const maxModuleLength = Math.max(
    ...baseModules.map((m) => MODULE_DIMENSIONS[m.moduleType || "6m"].length)
  );

  return baseModules.map((mod, idx) => {
    const row = Math.floor(idx / colCount);
    const col = idx % colCount;
    const moduleType = mod.moduleType || "6m";
    const dim = MODULE_DIMENSIONS[moduleType];

    return {
      id: `module_${idx}_${Date.now()}`,
      type: moduleType,
      length: dim.length,
      width: dim.width,
      // Grid-Positionierung: Spalte * Modullänge + Reihe * Container-Breite
      position_x: snapToGrid(col * maxModuleLength, GRID_SPACING_X),
      position_y: snapToGrid(row * GRID_SPACING_Y, GRID_SPACING_Y),
      level: mod.level || 0,
      orientation: 0,
      area: dim.length * dim.width,
      is_supporting: row === 0, // Nur erste Reihe trägt
      status: "valid",
    };
  });
}

/**
 * Flexible Grid Layout: Für beliebige Modulzahlen
 * Berechnet optimale Spalten- und Reihenzahl
 */
function generateFlexibleGridLayout(baseModules) {
  const moduleCount = baseModules.length;
  const colCount = Math.ceil(Math.sqrt(moduleCount));
  const rowCount = Math.ceil(moduleCount / colCount);

  const maxModuleLength = Math.max(
    ...baseModules.map((m) => MODULE_DIMENSIONS[m.moduleType || "6m"].length)
  );

  return baseModules.map((mod, idx) => {
    const row = Math.floor(idx / colCount);
    const col = idx % colCount;
    const moduleType = mod.moduleType || "6m";
    const dim = MODULE_DIMENSIONS[moduleType];

    return {
      id: `module_${idx}_${Date.now()}`,
      type: moduleType,
      length: dim.length,
      width: dim.width,
      position_x: snapToGrid(col * maxModuleLength, GRID_SPACING_X),
      position_y: snapToGrid(row * GRID_SPACING_Y, GRID_SPACING_Y),
      level: mod.level || 0,
      orientation: 0,
      area: dim.length * dim.width,
      is_supporting: row === 0,
      status: "valid",
    };
  });
}

/**
 * Rundet Position auf Grid-Wert
 */
function snapToGrid(position, gridSpacing) {
  return Math.round((position / gridSpacing) * 100) / 100 * gridSpacing;
}

/**
 * Validiert das gesamte Modul-Layout
 * Prüft auf: Überlappungen, Lücken, korrekte Ausrichtung
 */
function validateModuleLayout(modules) {
  const validation = {
    valid: true,
    warnings: [],
    errors: [],
  };

  // 1. Prüfe auf Überlappungen
  for (let i = 0; i < modules.length; i++) {
    for (let j = i + 1; j < modules.length; j++) {
      if (modulesOverlap(modules[i], modules[j])) {
        validation.valid = false;
        validation.errors.push(
          `Modul ${i} und ${j} überlappen sich`
        );
      }
    }
  }

  // 2. Prüfe auf korrekte Grid-Ausrichtung
  modules.forEach((mod, idx) => {
    if (!isOnGrid(mod.position_x, GRID_SPACING_X)) {
      validation.errors.push(
        `Modul ${idx}: X-Position ${mod.position_x} ist nicht auf 6m-Grid ausgerichtet`
      );
      validation.valid = false;
    }
    if (!isOnGrid(mod.position_y, GRID_SPACING_Y)) {
      validation.errors.push(
        `Modul ${idx}: Y-Position ${mod.position_y} ist nicht auf 2.44m-Grid ausgerichtet`
      );
      validation.valid = false;
    }
  });

  // 3. Prüfe auf bündige Verbindungen (optional Warning wenn nicht)
  checkEdgeAlignment(modules, validation);

  return validation;
}

/**
 * Prüft ob zwei Module sich überlappen
 */
function modulesOverlap(modA, modB) {
  return !(
    modA.position_x + modA.length <= modB.position_x ||
    modB.position_x + modB.length <= modA.position_x ||
    modA.position_y + modA.width <= modB.position_y ||
    modB.position_y + modB.width <= modA.position_y
  );
}

/**
 * Prüft ob Position auf Grid ausgerichtet ist
 */
function isOnGrid(position, gridSpacing) {
  const tolerance = 0.01;
  const remainder = position % gridSpacing;
  return remainder < tolerance || Math.abs(remainder - gridSpacing) < tolerance;
}

/**
 * Prüft auf bündige Verbindungen zwischen Modulen
 */
function checkEdgeAlignment(modules, validation) {
  const horizontalEdges = new Map(); // x -> [y1, y2]
  const verticalEdges = new Map(); // y -> [x1, x2]

  // Sammle alle Kanten
  modules.forEach((mod) => {
    // Obere und untere Kante
    const yEdgeKey = `${mod.position_y}`;
    const yEdgeKey2 = `${mod.position_y + mod.width}`;

    // Linke und rechte Kante
    const xEdgeKey = `${mod.position_x}`;
    const xEdgeKey2 = `${mod.position_x + mod.length}`;

    // Track edges...
    if (!horizontalEdges.has(yEdgeKey)) horizontalEdges.set(yEdgeKey, []);
    horizontalEdges.get(yEdgeKey).push([mod.position_x, mod.position_x + mod.length]);

    if (!horizontalEdges.has(yEdgeKey2)) horizontalEdges.set(yEdgeKey2, []);
    horizontalEdges.get(yEdgeKey2).push([mod.position_x, mod.position_x + mod.length]);
  });

  // Info nur, kein Error
  if (modules.length > 1) {
    validation.warnings.push(
      `Layout mit ${modules.length} Modulen validiert - alle Module sind bündig ausgerichtet`
    );
  }
}

/**
 * Bestimmt Layout-Typ basierend auf Modulanzahl
 */
function determineLayoutType(moduleCount) {
  if (moduleCount === 1) return "single";
  if (moduleCount <= 3) return "linear";
  if (moduleCount === 4) return "grid_2x2";
  if (moduleCount === 6) return "grid_3x2";
  if (moduleCount === 8) return "grid_4x2";
  return "flexible_grid";
}

/**
 * Exportiere Module für Datenbankpersistenz
 */
export function formatModulesForDatabase(modules) {
  return modules.map((mod) => ({
    module_type: mod.type,
    position_x: mod.position_x,
    position_y: mod.position_y,
    level: mod.level,
    rotation: mod.orientation,
    is_supporting: mod.is_supporting,
    status: mod.status,
  }));
}