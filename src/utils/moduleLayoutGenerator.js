/**
 * Generiert echte Modulanordnungen basierend auf Kombinationen
 * Mit Layout-Logik und Raumstrukturen
 */

/**
 * Generiert Module aus einer Kombination mit korrekten Positionen und Layout-Logik
 */
export function generateModuleLayout(combinationData) {
  if (!combinationData || !combinationData.modules) {
    return { modules: [], rooms: [] };
  }

  const moduleCount = combinationData.modules.length;
  const baseModules = combinationData.modules;

  // Erstelle Module mit Layout-Logik basierend auf Anzahl
  const modules = baseModules.map((mod, idx) => {
    const moduleType = mod.moduleType || "6m";
    const moduleWidth = moduleType === "3m" ? 3 : moduleType === "12m" ? 12 : 6;
    const moduleHeight = 2.5; // Standard Container-Breite

    // Berechne Position basierend auf Anzahl und Anordnung
    let position_x = mod.posX || 0;
    let position_y = mod.posY || 0;

    // Falls keine Positionen in der Kombination definiert, nutze Standard-Layout
    if (baseModules.some((m) => m.posX === undefined)) {
      const layout = calculateLayoutForModuleCount(moduleCount, idx, moduleType);
      position_x = layout.x;
      position_y = layout.y;
    }

    return {
      id: `module_${idx}_${Date.now()}`,
      type: moduleType,
      length: moduleWidth,
      width: moduleHeight,
      height: 2.7, // Standard Container-Höhe
      position_x,
      position_y,
      level: mod.level || 0,
      orientation: 0,
      area: moduleWidth * moduleHeight,
      is_supporting: mod.level === 0,
      status: "valid",
      connectedModules: [],
    };
  });

  // Verbinde Module logisch
  connectAdjacentModules(modules);

  // Generiere Raumstruktur aus Kombination
  const rooms = generateRoomsFromCombination(
    combinationData,
    modules,
    moduleCount
  );

  return {
    modules,
    rooms,
    totalArea: combinationData.floor_area || modules.reduce((sum, m) => sum + m.area, 0),
    moduleCount,
    layout: determineLayoutType(moduleCount),
  };
}

/**
 * Berechnet Position eines Moduls basierend auf Gesamtanzahl
 * - 1 Modul: Einzeln
 * - 2-3 Module: Linear (nebeneinander)
 * - 4 Module: 2x2 Grid
 * - 6 Module: 3x2 Grid
 * - 8 Module: 4x2 Grid oder 2 Ebenen
 */
function calculateLayoutForModuleCount(totalCount, index, moduleType) {
  const moduleWidth = moduleType === "3m" ? 3 : moduleType === "12m" ? 12 : 6;
  const moduleHeight = 2.5;
  const gapX = 0.5;
  const gapY = 0.5;

  // Lineare Anordnung (1-3 Module)
  if (totalCount <= 3) {
    return {
      x: index * (moduleWidth + gapX),
      y: 0,
    };
  }

  // 2x2 Grid (4 Module)
  if (totalCount === 4) {
    const row = Math.floor(index / 2);
    const col = index % 2;
    return {
      x: col * (moduleWidth + gapX),
      y: row * (moduleHeight + gapY),
    };
  }

  // 3x2 Grid (6 Module)
  if (totalCount === 6) {
    const row = Math.floor(index / 3);
    const col = index % 3;
    return {
      x: col * (moduleWidth + gapX),
      y: row * (moduleHeight + gapY),
    };
  }

  // 4x2 Grid (8 Module)
  if (totalCount === 8) {
    const row = Math.floor(index / 4);
    const col = index % 4;
    return {
      x: col * (moduleWidth + gapX),
      y: row * (moduleHeight + gapY),
    };
  }

  // Für größere Mengen: 5x Column Grid
  const colCount = Math.ceil(Math.sqrt(totalCount));
  const row = Math.floor(index / colCount);
  const col = index % colCount;
  return {
    x: col * (moduleWidth + gapX),
    y: row * (moduleHeight + gapY),
  };
}

/**
 * Verbindet benachbarte Module logisch
 */
function connectAdjacentModules(modules) {
  modules.forEach((mod, idx) => {
    modules.forEach((otherMod, otherIdx) => {
      if (idx === otherIdx) return;

      // Prüfe ob Module benachbart sind (gleiche Y, benachbarte X oder umgekehrt)
      const isAdjacentX =
        Math.abs(mod.position_x - otherMod.position_x) < 0.1 &&
        Math.abs(mod.position_y + mod.width - otherMod.position_y) < 0.5;

      const isAdjacentY =
        Math.abs(mod.position_y - otherMod.position_y) < 0.1 &&
        Math.abs(mod.position_x + mod.length - otherMod.position_x) < 0.5;

      if (isAdjacentX || isAdjacentY) {
        if (!mod.connectedModules.includes(otherMod.id)) {
          mod.connectedModules.push(otherMod.id);
        }
      }
    });
  });
}

/**
 * Generiert Raumstrukturen basierend auf Modulkombination
 */
function generateRoomsFromCombination(combinationData, modules, moduleCount) {
  const rooms = [];
  let roomIdCounter = 0;

  // Nutze vordefinierte Raumaufteilung aus Kombination
  if (combinationData.space_distribution && combinationData.space_distribution.rooms) {
    const predefinedRooms = combinationData.space_distribution.rooms;

    predefinedRooms.forEach((roomDef, idx) => {
      const modulesForRoom = Math.ceil(modules.length / predefinedRooms.length);
      const startModuleIdx = idx * modulesForRoom;
      const endModuleIdx = Math.min(startModuleIdx + modulesForRoom, modules.length);

      const roomModules = modules.slice(startModuleIdx, endModuleIdx);
      if (roomModules.length === 0) return;

      // Berechne Raumbegrenzungen basierend auf den zugehörigen Modulen
      const minX = Math.min(...roomModules.map((m) => m.position_x));
      const minY = Math.min(...roomModules.map((m) => m.position_y));
      const maxX = Math.max(...roomModules.map((m) => m.position_x + m.length));
      const maxY = Math.max(...roomModules.map((m) => m.position_y + m.width));

      rooms.push({
        id: `room_${roomIdCounter++}`,
        name: roomDef.name,
        type: roomDef.name.toLowerCase().replace(/\s+/g, "_"),
        description: roomDef.description,
        area: roomDef.size ? parseFloat(roomDef.size) : (maxX - minX) * (maxY - minY),
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
        moduleIds: roomModules.map((m) => m.id),
      });
    });
  } else {
    // Fallback: Generiere automatisch Räume basierend auf Module
    modules.forEach((mod, idx) => {
      rooms.push({
        id: `room_${roomIdCounter++}`,
        name: `Bereich ${idx + 1}`,
        type: "area",
        area: mod.area,
        x: mod.position_x,
        y: mod.position_y,
        width: mod.length,
        height: mod.width,
        moduleIds: [mod.id],
      });
    });
  }

  return rooms;
}

/**
 * Bestimmt den Layout-Typ basierend auf Modulanzahl
 */
function determineLayoutType(moduleCount) {
  if (moduleCount <= 1) return "single";
  if (moduleCount <= 3) return "linear";
  if (moduleCount === 4) return "grid_2x2";
  if (moduleCount === 6) return "grid_3x2";
  if (moduleCount === 8) return "grid_4x2";
  return "custom_grid";
}