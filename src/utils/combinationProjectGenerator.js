/**
 * Generates a real project structure from a module combination
 * with actual modules, doors, windows, and initial layout
 */

import { MODULE_COMBINATIONS } from "@/components/building/moduleCombinations";

/**
 * Generate initial doors and windows distributed across walls
 * based on combination specification
 */
export function generateInitialElements(combinationData) {
  const doors = [];
  const windows = [];
  const wallKeys = ["bottom", "top", "left", "right"];

  const doorsCount = combinationData.doors_windows?.doors || 1;
  const windowsCount = combinationData.doors_windows?.windows || 2;

  // Distribute doors across walls evenly
  let doorsPlaced = 0;
  for (let w = 0; w < wallKeys.length && doorsPlaced < doorsCount; w++) {
    const wallKey = wallKeys[w];
    const doorsPerWall = Math.ceil((doorsCount - doorsPlaced) / (wallKeys.length - w));

    for (let d = 0; d < doorsPerWall && doorsPlaced < doorsCount; d++) {
      doors.push({
        id: `door-${doorsPlaced}`,
        kind: "door",
        type: "standard",
        wall: wallKey,
        pos: 0.8 + (d * 1.8), // Spread along wall with spacing
        width_mm: 875,
        height_mm: 2000,
        open_direction: "inward",
        hinge_side: "left",
      });
      doorsPlaced++;
    }
  }

  // Distribute windows across walls evenly
  let windowsPlaced = 0;
  for (let w = 0; w < wallKeys.length && windowsPlaced < windowsCount; w++) {
    const wallKey = wallKeys[w];
    const windowsPerWall = Math.ceil((windowsCount - windowsPlaced) / (wallKeys.length - w));

    for (let wi = 0; wi < windowsPerWall && windowsPlaced < windowsCount; wi++) {
      windows.push({
        id: `window-${windowsPlaced}`,
        kind: "window",
        type: "standard",
        wall: wallKey,
        pos: 1.2 + (wi * 1.8), // Spread along wall with spacing
        width_mm: 1000,
        height_mm: 1000,
      });
      windowsPlaced++;
    }
  }

  return { doors, windows };
}

/**
 * Generate module objects with IDs and positions
 * Compatible with useModuleLayout grid system (GRID_UNIT = 0.5m)
 */
export function generateModuleObjects(combinationData) {
  const fullCombo = MODULE_COMBINATIONS[combinationData.id] || combinationData;

  // GRID_UNIT = 0.5m — same as useModuleLayout
  const GRID_UNIT = 0.5;

  return (fullCombo.modules || []).map((mod, idx) => {
    const posX = mod.posX || 0;
    const posY = mod.posY || 0;

    // Convert world-metre positions into grid coordinates
    const gx = Math.round(posX / GRID_UNIT);
    const gy = Math.round(posY / GRID_UNIT);

    return {
      id: idx + 1,               // numeric id, matching useModuleLayout convention
      type: mod.moduleType || "6m",
      gx,
      gy,
      level: mod.level || 0,
    };
  });
}

/**
 * Calculate total floor area from modules
 */
export function calculateFloorArea(modules) {
  const areaPerType = {
    "3m": 3 * 2.44,
    "6m": 6 * 2.44,
    "12m": 12 * 2.44,
  };

  return modules.reduce((total, mod) => {
    return total + (areaPerType[mod.type] || 0);
  }, 0);
}

/**
 * Calculate number of levels from modules
 */
export function calculateLevels(modules) {
  if (!modules.length) return 1;
  return Math.max(...modules.map(m => m.level || 0)) + 1;
}