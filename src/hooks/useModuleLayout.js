import { useState, useCallback, useMemo } from "react";

// Standard module definitions
export const MODULE_DEFS = {
  "3m":  { label: "3 m",  length: 3.0,  width: 2.44, color: "#6366f1" },
  "6m":  { label: "6 m",  length: 6.0,  width: 2.44, color: "#f59e0b" },
  "12m": { label: "12 m", length: 12.0, width: 2.44, color: "#4ade80" },
};

// Grid unit = 0.5m
export const GRID_UNIT = 0.5;

function toGrid(val) { return Math.round(val / GRID_UNIT); }
function fromGrid(val) { return val * GRID_UNIT; }

/**
 * Resolve a module's dimensions from either MODULE_DEFS (standard)
 * or the module's own customDims field (custom modules).
 */
export function getModuleDef(m) {
  if (m.customDims) {
    const { length, width } = m.customDims;
    return { label: `${length}×${width} m`, length, width, color: "#e879f9", isCustom: true };
  }
  return MODULE_DEFS[m.type] ?? MODULE_DEFS["6m"];
}

/** Check overlap among modules ON THE SAME level */
function hasOverlap(modules, gx, gy, gw, gh, level, excludeId = null) {
  for (const m of modules) {
    if (m.id === excludeId) continue;
    if ((m.level ?? 0) !== level) continue;
    const def = getModuleDef(m);
    const mGw = toGrid(def.length);
    const mGh = toGrid(def.width);
    const ox = gx < m.gx + mGw && gx + gw > m.gx;
    const oy = gy < m.gy + mGh && gy + gh > m.gy;
    if (ox && oy) return true;
  }
  return false;
}

/** Check adjacency among modules ON THE SAME level */
function touchesExisting(modules, gx, gy, gw, gh, level) {
  const same = modules.filter(m => (m.level ?? 0) === level);
  if (same.length === 0) return true; // first on this level is always OK
  for (const m of same) {
    const def = getModuleDef(m);
    const mGw = toGrid(def.length);
    const mGh = toGrid(def.width);
    const sharesTop    = gy + gh === m.gy && gx < m.gx + mGw && gx + gw > m.gx;
    const sharesBottom = m.gy + mGh === gy && gx < m.gx + mGw && gx + gw > m.gx;
    const sharesLeft   = gx + gw === m.gx && gy < m.gy + mGh && gy + gh > m.gy;
    const sharesRight  = m.gx + mGw === gx && gy < m.gy + mGh && gy + gh > m.gy;
    if (sharesTop || sharesBottom || sharesLeft || sharesRight) return true;
  }
  return false;
}

/**
 * Find valid dock positions for a new module on a given level.
 */
export function getDockPositions(modules, type, customDims = null, level = 0) {
  let length, width;
  if (type === "custom" && customDims) { length = customDims.length; width = customDims.width; }
  else {
    const def = MODULE_DEFS[type];
    if (!def) return [];
    length = def.length; width = def.width;
  }
  const gw = toGrid(length);
  const gh = toGrid(width);

  const same = modules.filter(m => (m.level ?? 0) === level);
  if (same.length === 0) return [{ gx: 0, gy: 0, side: "origin" }];

  const candidates = new Set();
  for (const m of same) {
    const mDef = getModuleDef(m);
    const mGw = toGrid(mDef.length);
    const mGh = toGrid(mDef.width);
    candidates.add(`${m.gx + mGw},${m.gy},right`);
    candidates.add(`${m.gx - gw},${m.gy},left`);
    candidates.add(`${m.gx},${m.gy + mGh},bottom`);
    candidates.add(`${m.gx},${m.gy - gh},top`);
  }

  const valid = [];
  for (const key of candidates) {
    const [gxS, gyS, side] = key.split(",");
    const gx = parseInt(gxS), gy = parseInt(gyS);
    if (!hasOverlap(modules, gx, gy, gw, gh, level)) {
      if (touchesExisting(modules, gx, gy, gw, gh, level)) {
        valid.push({ gx, gy, side });
      }
    }
  }
  return valid;
}

/** Total bounding box of all modules at a given level (or all levels if level=null) */
export function getBoundingBox(modules, level = null) {
  const filtered = level === null ? modules : modules.filter(m => (m.level ?? 0) === level);
  if (filtered.length === 0) return { minX: 0, minY: 0, maxX: 6, maxY: 2.44 };
  let minGx = Infinity, minGy = Infinity, maxGx = -Infinity, maxGy = -Infinity;
  for (const m of filtered) {
    const def = getModuleDef(m);
    minGx = Math.min(minGx, m.gx);
    minGy = Math.min(minGy, m.gy);
    maxGx = Math.max(maxGx, m.gx + toGrid(def.length));
    maxGy = Math.max(maxGy, m.gy + toGrid(def.width));
  }
  return { minX: fromGrid(minGx), minY: fromGrid(minGy), maxX: fromGrid(maxGx), maxY: fromGrid(maxGy) };
}

/** Get the set of unique levels present in the module array */
export function getLevels(modules) {
  const s = new Set(modules.map(m => m.level ?? 0));
  return [...s].sort((a, b) => a - b);
}

let _nextId = 100;
function newId() { return _nextId++; }

export function useModuleLayout(externalModules = null, setExternalModules = null) {
  const [internalModules, setInternalModules] = useState([
    { id: 1, type: "6m", gx: 0, gy: 0, level: 0 }
  ]);

  const modules = externalModules ?? internalModules;
  const setModules = useCallback((updater) => {
    const setter = setExternalModules ?? setInternalModules;
    if (typeof updater === "function") setter(updater(modules));
    else setter(updater);
  }, [modules, setExternalModules]);

  const [selectedId, setSelectedId]           = useState(null);
  const [activeLevel, setActiveLevel]         = useState(0);
  const [placingType, setPlacingType]         = useState(null);
  const [placingCustomDims, setPlacingCustomDims] = useState(null);

  const dockPositions = useMemo(
    () => placingType ? getDockPositions(modules, placingType, placingCustomDims, activeLevel) : [],
    [modules, placingType, placingCustomDims, activeLevel]
  );

  const bbox = useMemo(() => getBoundingBox(modules), [modules]);
  const totalArea = useMemo(() =>
    modules.reduce((sum, m) => { const def = getModuleDef(m); return sum + def.length * def.width; }, 0),
  [modules]);

  const levels = useMemo(() => getLevels(modules), [modules]);

  // Add a new level (only if a level below exists with modules)
  const addLevel = useCallback(() => {
    const maxLevel = Math.max(...levels);
    const nextLevel = maxLevel + 1;
    if (nextLevel > 2) return; // cap at 2. OG for now
    // auto-switch to new level — user then places modules
    setActiveLevel(nextLevel);
    setPlacingType(null);
    setPlacingCustomDims(null);
    setSelectedId(null);
  }, [levels]);

  const startPlacing = useCallback((type, customDims = null) => {
    setPlacingType(type);
    setPlacingCustomDims(customDims);
    setSelectedId(null);
  }, []);

  const cancelPlacing = useCallback(() => {
    setPlacingType(null);
    setPlacingCustomDims(null);
  }, []);

  const placeModule = useCallback((gx, gy) => {
    if (!placingType) return;
    let length, width;
    if (placingType === "custom" && placingCustomDims) { length = placingCustomDims.length; width = placingCustomDims.width; }
    else {
      const def = MODULE_DEFS[placingType];
      if (!def) return;
      length = def.length; width = def.width;
    }
    const gw = toGrid(length);
    const gh = toGrid(width);
    if (hasOverlap(modules, gx, gy, gw, gh, activeLevel)) return;
    const newModule = placingType === "custom"
      ? { id: newId(), type: "custom", customDims: placingCustomDims, gx, gy, level: activeLevel }
      : { id: newId(), type: placingType, gx, gy, level: activeLevel };
    setModules([...modules, newModule]);
    setPlacingType(null);
    setPlacingCustomDims(null);
  }, [placingType, placingCustomDims, modules, activeLevel, setModules]);

  const deleteModule = useCallback((id) => {
    if (modules.length <= 1) return;
    setModules(modules.filter(m => m.id !== id));
    setSelectedId(null);
  }, [modules, setModules]);

  const duplicateModule = useCallback((id) => {
    const m = modules.find(m => m.id === id);
    if (!m) return;
    const def = getModuleDef(m);
    const gw = toGrid(def.length);
    const gh = toGrid(def.width);
    const lv = m.level ?? 0;
    const offsets = [[gw, 0], [0, gh], [-gw, 0], [0, -gh]];
    for (const [dx, dy] of offsets) {
      const ngx = m.gx + dx, ngy = m.gy + dy;
      if (!hasOverlap(modules, ngx, ngy, gw, gh, lv) && touchesExisting(modules, ngx, ngy, gw, gh, lv)) {
        const newModule = m.type === "custom"
          ? { id: newId(), type: "custom", customDims: m.customDims, gx: ngx, gy: ngy, level: lv }
          : { id: newId(), type: m.type, gx: ngx, gy: ngy, level: lv };
        setModules([...modules, newModule]);
        return;
      }
    }
  }, [modules, setModules]);

  const moveModule = useCallback((id, gx, gy) => {
    const m = modules.find(m => m.id === id);
    if (!m) return;
    const def = getModuleDef(m);
    const gw = toGrid(def.length);
    const gh = toGrid(def.width);
    const lv = m.level ?? 0;
    if (hasOverlap(modules, gx, gy, gw, gh, lv, id)) return;
    const updated = modules.map(mod => mod.id === id ? { ...mod, gx, gy } : mod);
    if (modules.filter(x => (x.level ?? 0) === lv).length > 1 &&
        !touchesExisting(updated.filter(x => x.id !== id), gx, gy, gw, gh, lv)) return;
    setModules(updated);
  }, [modules, setModules]);

  const selectModule = useCallback((id) => {
    setSelectedId(prev => prev === id ? null : id);
    setPlacingType(null);
    setPlacingCustomDims(null);
  }, []);

  return {
    modules, selectedId, activeLevel, setActiveLevel,
    placingType, placingCustomDims, dockPositions,
    bbox, totalArea, levels, addLevel,
    startPlacing, cancelPlacing, placeModule,
    deleteModule, duplicateModule, moveModule, selectModule,
  };
}