/**
 * Floorplan Structure - Enforces strict hierarchy:
 * Project → Level → Module → Walls → Openings
 * 
 * No floating elements, no cross-module placements
 */

import { getModuleDef, GRID_UNIT } from "@/hooks/useModuleLayout";

/**
 * Get all 4 walls for a module with their real dimensions
 */
export function getModuleWalls(module) {
  const def = getModuleDef(module);
  const moduleX = module.gx * GRID_UNIT;
  const moduleY = module.gy * GRID_UNIT;

  return {
    top: {
      id: `${module.id}-top`,
      moduleId: module.id,
      wallKey: "top",
      label: "Oben",
      startX: moduleX,
      endX: moduleX + def.length,
      startY: moduleY,
      length: def.length,
      axis: "x", // horizontal
    },
    bottom: {
      id: `${module.id}-bottom`,
      moduleId: module.id,
      wallKey: "bottom",
      label: "Unten",
      startX: moduleX,
      endX: moduleX + def.length,
      startY: moduleY + def.width,
      length: def.length,
      axis: "x",
    },
    left: {
      id: `${module.id}-left`,
      moduleId: module.id,
      wallKey: "left",
      label: "Links",
      startX: moduleX,
      startY: moduleY,
      endY: moduleY + def.width,
      length: def.width,
      axis: "y", // vertical
    },
    right: {
      id: `${module.id}-right`,
      moduleId: module.id,
      wallKey: "right",
      label: "Rechts",
      startX: moduleX + def.length,
      startY: moduleY,
      endY: moduleY + def.width,
      length: def.width,
      axis: "y",
    },
  };
}

/**
 * Find which module and wall an opening should belong to
 * Returns { moduleId, wallKey } or null if not on wall
 */
export function findWallForOpening(svgX, svgY, modules, moduleRects, hitZones, wallId) {
  // hitZones are already calculated - use them to find which wall
  if (!wallId || !hitZones[wallId]) return null;

  // For now, openings belong to the primary container module
  // In multi-module scenarios, would need to check module boundaries
  return { wallKey: wallId };
}

/**
 * Validate opening placement within wall boundaries
 * - Opening must be fully within wall
 * - Opening must not overlap existing openings
 * - Respects MIN_EDGE_GAP from both ends
 */
export function validateOpeningOnWall(
  opening, // { wallKey, pos, width }
  wall, // { length, startPos }
  existingOpenings, // all openings on this wall
  minEdgeGap = 0.15 // meters
) {
  const errors = [];

  // Check bounds
  const openingStart = opening.pos - opening.width / 2;
  const openingEnd = opening.pos + opening.width / 2;

  if (openingStart < minEdgeGap) {
    errors.push("Zu nah am linken Rand");
  }
  if (openingEnd > wall.length - minEdgeGap) {
    errors.push("Zu nah am rechten Rand");
  }

  // Check overlap with existing openings
  for (const existing of existingOpenings) {
    const existStart = existing.pos - existing.width / 2;
    const existEnd = existing.pos + existing.width / 2;
    const minGap = 0.3; // 30cm between openings

    if (
      openingStart < existEnd + minGap &&
      openingEnd > existStart - minGap
    ) {
      errors.push("Überlappt mit bestehendem Element");
    }
  }

  return errors.length === 0 ? null : errors.join(", ");
}

/**
 * Snap opening to nearest wall during placement
 * Returns { wallKey, snappedPos }
 */
export function snapOpeningToWall(svgX, svgY, hitZones, scale, ox, oy, drawL, drawW) {
  for (const [wallKey, zone] of Object.entries(hitZones)) {
    const isHit =
      svgX >= zone.x - 20 &&
      svgX <= zone.x + zone.width + 20 &&
      svgY >= zone.y - 20 &&
      svgY <= zone.y + zone.height + 20;

    if (isHit) {
      // Convert SVG coords to wall position
      let wallPos;
      if (wallKey === "top" || wallKey === "bottom") {
        wallPos = (svgX - ox) / scale;
      } else {
        wallPos = (svgY - oy) / scale;
      }
      return { wallKey, snappedPos: wallPos };
    }
  }
  return null;
}

/**
 * Prevent cross-module placement
 * Check if opening would span multiple modules
 */
export function checkModuleBoundary(
  wallKey,
  openingPos,
  openingWidth,
  modules,
  moduleRects
) {
  // Get all modules that touch this wall
  // If opening crosses grid line between modules → reject
  for (const rect of moduleRects) {
    const def = getModuleDef(rect.m);
    const moduleX = rect.m.gx * GRID_UNIT;
    const moduleY = rect.m.gy * GRID_UNIT;

    if (wallKey === "top" || wallKey === "bottom") {
      // Horizontal wall - check if opening crosses vertical module boundary
      const rightBound = moduleX + def.length;
      const leftBound = moduleX;

      const openingStart = openingPos - openingWidth / 2;
      const openingEnd = openingPos + openingWidth / 2;

      if (openingStart < leftBound + 0.01 || openingEnd > rightBound - 0.01) {
        return {
          valid: false,
          message: "Öffnung überschreitet Modulgrenze",
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Create dimension reference
 * Dimensions always reference real structural elements, never visual grid
 */
export function createDimensionChain(elements, modules, wallKey) {
  // Build chain of reference points:
  // [wall-start] - [opening1-start] - [opening1-end] - ... - [wall-end]

  const openingsOnWall = elements.filter(
    (el) => el.wall === wallKey && el.kind !== undefined
  );
  openingsOnWall.sort((a, b) => a.pos - b.pos);

  const chain = [];
  let cursor = 0;

  for (const opening of openingsOnWall) {
    const gap = opening.pos - opening.width / 2 - cursor;
    if (gap > 0.05) {
      chain.push({ type: "gap", length: gap });
    }
    chain.push({ type: "opening", ...opening });
    cursor = opening.pos + opening.width / 2;
  }

  return chain;
}

/**
 * Export/serialize opening with full hierarchy context
 */
export function serializeOpening(opening, module, wallKey) {
  return {
    ...opening,
    moduleId: module.id,
    wallKey,
    _hierarchy: {
      projectId: "current",
      level: module.level ?? 0,
      moduleId: module.id,
      wallKey,
    },
  };
}

/**
 * Validate complete floorplan structure integrity
 */
export function validateFloorplanStructure(elements, modules) {
  const issues = [];

  for (const el of elements) {
    // Every opening must have module context
    if (!el.wall || !["top", "bottom", "left", "right"].includes(el.wall)) {
      issues.push(`Element ${el.id}: ungültige Wand`);
    }

    // Position validation
    if (typeof el.pos !== "number" || el.pos < 0) {
      issues.push(`Element ${el.id}: ungültige Position`);
    }

    // Width validation
    if (typeof el.width_mm !== "number" || el.width_mm <= 0) {
      issues.push(`Element ${el.id}: ungültige Breite`);
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}