/**
 * Wall Collision & Clearance Detection System
 * Enforces realistic placement rules for interior walls with respect to doors, windows, and clearance zones
 */

// ───────────────────────────────────────────────────────────────────────────────
// CONSTANTS & ZONE DEFINITIONS
// ───────────────────────────────────────────────────────────────────────────────

const DOOR_SWING_CLEARANCE = 0.15;     // 15cm clearance for door handle
const DOOR_SIDE_CLEARANCE = 0.10;      // 10cm clearance at door sides
const DOOR_SWING_RADIUS_REDUCTION = 0.05; // 5cm reduction from full swing radius for buffer
const WINDOW_BUFFER = 0.05;             // 5cm buffer around window openings
const WALL_PROXIMITY = 0.08;            // 8cm minimum distance from wall to opening edge
const MIN_WALL_LENGTH = 0.30;           // 30cm minimum wall length

// ───────────────────────────────────────────────────────────────────────────────
// HELPER: Point-to-Line Segment Distance
// ───────────────────────────────────────────────────────────────────────────────

function pointToLineDistance(point, lineStart, lineEnd) {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lengthSq = dx * dx + dy * dy;

  if (lengthSq === 0) {
    return Math.hypot(point.x - lineStart.x, point.y - lineStart.y);
  }

  let t = ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));

  const closestX = lineStart.x + t * dx;
  const closestY = lineStart.y + t * dy;

  return Math.hypot(point.x - closestX, point.y - closestY);
}

// ───────────────────────────────────────────────────────────────────────────────
// HELPER: Line-to-Line Segment Intersection
// ───────────────────────────────────────────────────────────────────────────────

function lineIntersect(p1, p2, p3, p4) {
  const x1 = p1.x, y1 = p1.y;
  const x2 = p2.x, y2 = p2.y;
  const x3 = p3.x, y3 = p3.y;
  const x4 = p4.x, y4 = p4.y;

  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-6) return null; // Parallel or coincident

  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return {
      x: x1 + t * (x2 - x1),
      y: y1 + t * (y2 - y1),
      t,
      u,
    };
  }
  return null;
}

// ───────────────────────────────────────────────────────────────────────────────
// PROTECTED ZONE GENERATION
// ───────────────────────────────────────────────────────────────────────────────

/**
 * Generate protected zone for a window opening.
 * Rectangular zone around the window with buffer zones.
 */
export function getWindowProtectedZone(element, wallKey, wallLength) {
  if (element.kind !== "window") return null;

  const windowWidth = (element.width_mm || 1000) / 1000;
  const zoneBuffer = WINDOW_BUFFER;

  return {
    type: "window",
    elementId: element.id,
    wallKey,
    minPos: Math.max(0, element.pos - windowWidth / 2 - zoneBuffer),
    maxPos: Math.min(wallLength, element.pos + windowWidth / 2 + zoneBuffer),
    buffer: zoneBuffer,
    width: windowWidth,
  };
}

/**
 * Generate protected zone for a door opening.
 * Includes opening itself + swing clearance + side clearance.
 */
export function getDoorProtectedZone(element, wallKey, wallLength) {
  if (element.kind !== "door") return null;

  const doorWidth = (element.width_mm || 875) / 1000;
  const swingRadius = doorWidth; // Door swings full width

  return {
    type: "door",
    elementId: element.id,
    wallKey,
    // Opening zone
    openingMinPos: element.pos - doorWidth / 2,
    openingMaxPos: element.pos + doorWidth / 2,
    // Swing clearance zone (perpendicular to wall)
    swingRadius: swingRadius - DOOR_SWING_RADIUS_REDUCTION,
    // Side clearance
    sideBuffer: DOOR_SIDE_CLEARANCE,
    // Extended zone including clearance
    minPos: Math.max(0, element.pos - doorWidth / 2 - DOOR_SIDE_CLEARANCE),
    maxPos: Math.min(wallLength, element.pos + doorWidth / 2 + DOOR_SIDE_CLEARANCE),
    // Swing arc zone (perpendicular to wall, needs clearance perpendicular to opening)
    swingMinPos: Math.max(0, element.pos - doorWidth / 2 - DOOR_SWING_CLEARANCE),
    swingMaxPos: Math.min(wallLength, element.pos + doorWidth / 2 + DOOR_SWING_CLEARANCE),
    width: doorWidth,
  };
}

/**
 * Get all protected zones for a given wall.
 */
export function getWallProtectedZones(elements, wallKey, wallLength) {
  const zones = [];

  if (!Array.isArray(elements)) return zones;

  for (const el of elements) {
    if (el.wall !== wallKey) continue;

    if (el.kind === "door") {
      const zone = getDoorProtectedZone(el, wallKey, wallLength);
      if (zone) zones.push(zone);
    } else if (el.kind === "window") {
      const zone = getWindowProtectedZone(el, wallKey, wallLength);
      if (zone) zones.push(zone);
    }
  }

  return zones;
}

// ───────────────────────────────────────────────────────────────────────────────
// COLLISION DETECTION FUNCTIONS
// ───────────────────────────────────────────────────────────────────────────────

/**
 * Check if wall intersects with any protected zone on the same wall.
 */
function checkDoorWindowCollision(wallStart, wallEnd, modules, elements, wallKey) {
  if (!Array.isArray(elements)) return { valid: true };

  // Find which wall segment this is on
  let wallLength = 0;
  for (const mod of modules || []) {
    const def = { "3m": 3, "6m": 6, "12m": 12 }[mod.module_type] || 6;
    const modStart = mod.position_x;
    const modEnd = mod.position_x + def;

    // Rough check if wall is on this module's wall
    if (
      (wallStart.x >= modStart && wallStart.x <= modEnd) ||
      (wallEnd.x >= modStart && wallEnd.x <= modEnd)
    ) {
      wallLength = def;
      break;
    }
  }

  if (wallLength === 0) wallLength = 20; // Default fallback

  const zones = getWallProtectedZones(elements, wallKey, wallLength);

  // Check each protected zone
  for (const zone of zones) {
    if (zone.type === "door") {
      // Check if wall intersects door opening
      if (wallStart.x < zone.openingMaxPos && wallEnd.x > zone.openingMinPos) {
        return {
          valid: false,
          message: "Wand blockiert Türöffnung",
          severity: "critical",
          zone,
        };
      }

      // Check if too close to door opening (clearance violation)
      if (wallStart.x < zone.maxPos && wallEnd.x > zone.minPos) {
        return {
          valid: false,
          message: "Mindestabstand zur Tür nicht eingehalten",
          severity: "critical",
          zone,
        };
      }
    } else if (zone.type === "window") {
      // Check if wall intersects window opening
      if (wallStart.x < zone.maxPos && wallEnd.x > zone.minPos) {
        return {
          valid: false,
          message: "Wand kollidiert mit Fenster",
          severity: "critical",
          zone,
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Check if wall overlaps with existing interior walls.
 */
function checkWallOverlap(wallStart, wallEnd, existingWalls) {
  if (!Array.isArray(existingWalls)) return { valid: true };

  const minDist = 0.05; // 5cm minimum distance

  for (const existing of existingWalls) {
    const existStart = { x: existing.start_x, y: existing.start_y };
    const existEnd = { x: existing.end_x, y: existing.end_y };

    // Check if walls are approximately parallel (same direction)
    const newDx = wallEnd.x - wallStart.x;
    const newDy = wallEnd.y - wallStart.y;
    const existDx = existEnd.x - existStart.x;
    const existDy = existEnd.y - existStart.y;

    const newLen = Math.hypot(newDx, newDy);
    const existLen = Math.hypot(existDx, existDy);

    // Normalize
    const newDirX = newDx / newLen;
    const newDirY = newDy / newLen;
    const existDirX = existDx / existLen;
    const existDirY = existDy / existLen;

    // Check dot product (parallel if close to 1 or -1)
    const dotProduct = Math.abs(newDirX * existDirX + newDirY * existDirY);

    if (dotProduct > 0.9) {
      // Parallel walls - check distance
      const distToStart = pointToLineDistance(wallStart, existStart, existEnd);
      const distToEnd = pointToLineDistance(wallEnd, existStart, existEnd);

      if (Math.min(distToStart, distToEnd) < minDist) {
        return {
          valid: false,
          message: "Zu nah an existierender Wand",
          severity: "warning",
        };
      }
    } else {
      // Non-parallel walls - check intersection
      const intersection = lineIntersect(wallStart, wallEnd, existStart, existEnd);
      if (intersection) {
        return {
          valid: false,
          message: "Wand überlappt mit existierender Wand",
          severity: "critical",
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Check if wall is within module boundaries.
 */
function checkModuleBoundary(wallStart, wallEnd, modules) {
  if (!Array.isArray(modules) || modules.length === 0) {
    return { valid: true };
  }

  // Find module containing the wall start point
  let foundModule = false;

  for (const mod of modules) {
    const def = { "3m": 3, "6m": 6, "12m": 12 }[mod.module_type] || 6;
    const minX = mod.position_x;
    const maxX = mod.position_x + def;
    const minY = mod.position_y;
    const maxY = mod.position_y + 2.44;

    // Check if entire wall is within this module
    if (
      wallStart.x >= minX && wallStart.x <= maxX &&
      wallEnd.x >= minX && wallEnd.x <= maxX &&
      wallStart.y >= minY && wallStart.y <= maxY &&
      wallEnd.y >= minY && wallEnd.y <= maxY
    ) {
      foundModule = true;
      break;
    }
  }

  if (!foundModule) {
    return {
      valid: false,
      message: "Wand muss vollständig innerhalb eines Moduls liegen",
      severity: "warning",
    };
  }

  return { valid: true };
}

/**
 * Check minimum wall length.
 */
function checkMinimumLength(wallStart, wallEnd) {
  const length = Math.hypot(wallEnd.x - wallStart.x, wallEnd.y - wallStart.y);
  if (length < MIN_WALL_LENGTH) {
    return {
      valid: false,
      message: `Mindestlänge: ${MIN_WALL_LENGTH}m`,
      severity: "info",
    };
  }
  return { valid: true };
}

// ───────────────────────────────────────────────────────────────────────────────
// MAIN VALIDATION FUNCTION
// ───────────────────────────────────────────────────────────────────────────────

/**
 * Comprehensive wall placement validation.
 * Checks all collision, clearance, and constraint rules.
 *
 * @param {Object} wallStart - { x, y } start point
 * @param {Object} wallEnd - { x, y } end point
 * @param {Array} modules - Module definitions
 * @param {Array} walls - Existing interior walls
 * @param {Array} elements - Door/window elements
 * @param {String} wallKey - Which wall of module (bottom, top, left, right) - optional
 * @returns {Object} { valid: bool, message: string, severity: 'critical|warning|info' }
 */
export function validateWallPlacement(wallStart, wallEnd, modules, walls, elements, wallKey = null) {
  // 1. Check minimum length
  const lenCheck = checkMinimumLength(wallStart, wallEnd);
  if (!lenCheck.valid) return lenCheck;

  // 2. Check module boundary
  const boundCheck = checkModuleBoundary(wallStart, wallEnd, modules);
  if (!boundCheck.valid) return boundCheck;

  // 3. Check overlap with existing walls
  const overlapCheck = checkWallOverlap(wallStart, wallEnd, walls);
  if (!overlapCheck.valid) return overlapCheck;

  // 4. Check door/window collision (if wallKey is provided)
  if (wallKey && ["bottom", "top", "left", "right"].includes(wallKey)) {
    const collisionCheck = checkDoorWindowCollision(wallStart, wallEnd, modules, elements, wallKey);
    if (!collisionCheck.valid) return collisionCheck;
  }

  return { valid: true, message: "Platzierung OK", severity: "success" };
}

/**
 * Get all protected zones for visualization (shows protected areas on canvas).
 */
export function getAllProtectedZones(elements, modules) {
  const zones = [];

  if (!modules || !elements) return zones;

  const wallKeys = ["bottom", "top", "left", "right"];
  for (const key of wallKeys) {
    for (const mod of modules) {
      const def = { "3m": 3, "6m": 6, "12m": 12 }[mod.module_type] || 6;
      const wallLen = key === "bottom" || key === "top" ? def : 2.44;
      const modZones = getWallProtectedZones(elements, key, wallLen);
      zones.push(...modZones);
    }
  }

  return zones;
}