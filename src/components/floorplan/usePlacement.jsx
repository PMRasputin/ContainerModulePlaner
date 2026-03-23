import { useState, useCallback } from "react";
import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";
import { validateOpeningOnWall, checkModuleBoundary } from "@/lib/floorplanStructure";

export const MIN_EDGE_GAP = 0.15;
export const SNAP_STEP    = 0.05;

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

export function getElementWidth(el) {
  if (el.width_mm != null) return el.width_mm / 1000;
  const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
  return (def?.width_mm || 875) / 1000;
}

export function wallLength(wallId, realL, realW) {
  return wallId === "top" || wallId === "bottom" ? realL : realW;
}

function snapToGrid(pos) {
  return Math.round(pos / SNAP_STEP) * SNAP_STEP;
}

export function clampedPos(el, pos, realL, realW) {
  const wl = wallLength(el.wall, realL, realW);
  const half = getElementWidth(el) / 2;
  const min = MIN_EDGE_GAP + half;
  const max = wl - MIN_EDGE_GAP - half;
  if (min > max) return (min + max) / 2;
  return clamp(snapToGrid(pos), min, max);
}

export function overlaps(a, b) {
  if (a.wall !== b.wall) return false;
  const aHalf = getElementWidth(a) / 2;
  const bHalf = getElementWidth(b) / 2;
  return (a.pos - aHalf) < (b.pos + bHalf) && (a.pos + aHalf) > (b.pos - bHalf);
}

export function wouldOverlap(candidate, elements, realL, realW, excludeId = null) {
  return elements.some((e) => {
    if (e.id === excludeId) return false;
    return overlaps(e, candidate);
  });
}

export function validatePlacement(candidate, elements, realL, realW, excludeId = null, modules = [], moduleRects = []) {
   // STRICT VALIDATION: must have wall binding
   if (!candidate.wall || !["bottom", "top", "left", "right"].includes(candidate.wall)) {
     return "Element muss an einer Wand befestigt sein";
   }
   if (typeof candidate.pos !== "number" || candidate.pos < 0) {
     return "Ungültige Position an der Wand";
   }

   const wl = wallLength(candidate.wall, realL, realW);
   const half = getElementWidth(candidate) / 2;
   if (candidate.pos - half < MIN_EDGE_GAP) return `Mindestabstand ${MIN_EDGE_GAP * 100} cm zur Wandkante`;
   if (candidate.pos + half > wl - MIN_EDGE_GAP) return `Mindestabstand ${MIN_EDGE_GAP * 100} cm zur Wandkante`;
   if (wouldOverlap(candidate, elements, realL, realW, excludeId)) return "Überschneidung mit vorhandenem Element";
   
   // NEW: Validate against module boundaries
   if (moduleRects && moduleRects.length > 0) {
     const boundCheck = checkModuleBoundary(
       candidate.wall,
       candidate.pos,
       getElementWidth(candidate),
       modules,
       moduleRects
     );
     if (!boundCheck.valid) return boundCheck.message;
   }
   
   return null;
 }

export function usePlacement(config) {
  const [elements, setElements_internal] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState(null);
  const [nextId, setNextId] = useState(1);

  const realDims = (() => {
    const MAP = { "10ft": { l: 2.99, w: 2.44 }, "20ft": { l: 6.06, w: 2.44 }, "40ft": { l: 12.19, w: 2.44 } };
    if (config.container_size === "sonder" && config.custom_length && config.custom_width)
      return { l: Number(config.custom_length), w: Number(config.custom_width) };
    return MAP[config.container_size] || MAP["20ft"];
  })();

  const startPlacement = useCallback((kind, type) => {
    setMode({ kind, type });
    setSelectedId(null);
  }, []);

  const cancelPlacement = useCallback(() => setMode(null), []);

  const placeElement = useCallback((wall, pos, modules = [], moduleRects = []) => {
    if (!mode) return false;
    const { kind, type } = mode;
    const def = kind === "window" ? getWindowType(type) : getDoorType(type);
    const candidate = {
      id: nextId, kind, type, wall, pos,
      width_mm:  def?.width_mm  ?? 875,
      height_mm: def?.height_mm ?? 2000,
      open_direction: "inward",
      hinge_side: "left",
    };
    candidate.pos = clampedPos(candidate, pos, realDims.l, realDims.w);
    const error = validatePlacement(candidate, elements, realDims.l, realDims.w, null, modules, moduleRects);
    if (error) return false;
    setElements_internal((prev) => [...prev, candidate]);
    setNextId((n) => n + 1);
    setMode(null);
    return true;
  }, [mode, elements, nextId, realDims]);

  const moveElement = useCallback((id, newPos) => {
    setElements_internal((prev) => {
      const el = prev.find((e) => e.id === id);
      if (!el) return prev;
      const snapped = clampedPos(el, newPos, realDims.l, realDims.w);
      const candidate = { ...el, pos: snapped };
      if (wouldOverlap(candidate, prev, realDims.l, realDims.w, id)) return prev;
      return prev.map((e) => e.id === id ? candidate : e);
    });
  }, [realDims]);

  const updateElement = useCallback((id, patch) => {
    setElements_internal((prev) => prev.map((e) => {
      if (e.id !== id) return e;
      const updated = { ...e, ...patch };
      if (patch.type && patch.type !== e.type && patch.width_mm == null) {
        const def = updated.kind === "window" ? getWindowType(patch.type) : getDoorType(patch.type);
        if (def) { updated.width_mm = def.width_mm; updated.height_mm = def.height_mm; }
      }
      return updated;
    }));
  }, []);

  const deleteElement = useCallback((id) => {
    setElements_internal((prev) => prev.filter((e) => e.id !== id));
    setSelectedId(null);
  }, []);

  const selectElement = useCallback((id) => {
    setSelectedId((prev) => prev === id ? null : id);
    setMode(null);
  }, []);

  const setElements = useCallback((newElements) => {
    setElements_internal(newElements);
    setSelectedId(null);
    setMode(null);
  }, []);

  return {
    elements, selectedId, mode, realDims,
    startPlacement, cancelPlacement, placeElement,
    moveElement, updateElement, deleteElement, selectElement,
    setElements,
  };
}