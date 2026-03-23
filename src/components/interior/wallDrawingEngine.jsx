/**
 * Professional Wall Drawing Engine
 * Handles snapping, validation, and proper wall drawing behavior
 */

const SNAP_DISTANCE = 0.15; // meters
const MIN_WALL_LENGTH = 0.3; // meters
const GRID_SNAP = 0.1; // meters (optional grid snapping)

/**
 * Get all snap points from modules and existing walls
 */
export function getSnapPoints(modules, walls, config = {}) {
  const points = [];

  // Module corner points
  if (modules && modules.length > 0) {
    modules.forEach((m) => {
      const moduleLen = { "3m": 3, "6m": 6, "12m": 12 }[m.module_type] || 6;
      const moduleW = 2.44; // Standard width

      const x = m.position_x;
      const y = m.position_y;

      // Add all 4 corners
      points.push({ x, y, type: "module_corner" });
      points.push({ x: x + moduleLen, y, type: "module_corner" });
      points.push({ x, y: y + moduleW, type: "module_corner" });
      points.push({ x: x + moduleLen, y: y + moduleW, type: "module_corner" });

      // Add edge midpoints for snapping
      points.push({ x: x + moduleLen / 2, y, type: "module_edge" });
      points.push({ x: x + moduleLen / 2, y: y + moduleW, type: "module_edge" });
      points.push({ x, y: y + moduleW / 2, type: "module_edge" });
      points.push({ x: x + moduleLen, y: y + moduleW / 2, type: "module_edge" });
    });
  }

  // Existing wall endpoints
  if (walls && walls.length > 0) {
    walls.forEach((w) => {
      points.push({ x: w.start_x, y: w.start_y, type: "wall_endpoint" });
      points.push({ x: w.end_x, y: w.end_y, type: "wall_endpoint" });
    });
  }

  return points;
}

/**
 * Find nearest snap point
 */
export function findSnapPoint(point, snapPoints, distance = SNAP_DISTANCE) {
  let nearest = null;
  let minDist = distance;

  snapPoints.forEach((snapPoint) => {
    const dist = Math.hypot(point.x - snapPoint.x, point.y - snapPoint.y);
    if (dist < minDist) {
      minDist = dist;
      nearest = snapPoint;
    }
  });

  return nearest;
}

/**
 * Apply snapping to a point based on mode and modifiers
 */
export function applySnapping(point, startPoint, mode, snapPoints, shiftKey = false) {
  let snappedPoint = { ...point };

  // SHIFT key forces horizontal/vertical snap
  if (shiftKey) {
    const dx = Math.abs(point.x - startPoint.x);
    const dy = Math.abs(point.y - startPoint.y);
    if (dx > dy) {
      snappedPoint.y = startPoint.y; // Horizontal
    } else {
      snappedPoint.x = startPoint.x; // Vertical
    }
  } else if (mode === "horizontal") {
    snappedPoint.y = startPoint.y;
  } else if (mode === "vertical") {
    snappedPoint.x = startPoint.x;
  } else if (mode === "free") {
    // Try to snap to nearby points
    const snap = findSnapPoint(point, snapPoints);
    if (snap) {
      snappedPoint = snap;
    }
  }

  // Optional grid snapping (only in free mode)
  if (mode === "free" && !shiftKey) {
    snappedPoint.x = Math.round(snappedPoint.x / GRID_SNAP) * GRID_SNAP;
    snappedPoint.y = Math.round(snappedPoint.y / GRID_SNAP) * GRID_SNAP;
  }

  return snappedPoint;
}

/**
 * Check if wall is within module boundaries
 */
export function isWallInModule(wall, modules) {
  if (!modules || !modules.length) return false;

  const checkPoint = (x, y) => {
    return modules.some((m) => {
      const moduleLen = { "3m": 3, "6m": 6, "12m": 12 }[m.module_type] || 6;
      const moduleW = 2.44;
      return (
        x >= m.position_x &&
        x <= m.position_x + moduleLen &&
        y >= m.position_y &&
        y <= m.position_y + moduleW
      );
    });
  };

  // Check start and end points
  const startInModule = checkPoint(wall.start_x, wall.start_y);
  const endInModule = checkPoint(wall.end_x, wall.end_y);

  // For now, require both endpoints to be in modules
  return startInModule && endInModule;
}

/**
 * Get module ID for a point
 */
export function getModuleForPoint(point, modules) {
  if (!modules || !modules.length) return null;

  const m = modules.find((module) => {
    const moduleLen = { "3m": 3, "6m": 6, "12m": 12 }[module.module_type] || 6;
    const moduleW = 2.44;
    return (
      point.x >= module.position_x &&
      point.x <= module.position_x + moduleLen &&
      point.y >= module.position_y &&
      point.y <= module.position_y + moduleW
    );
  });

  return m?.id || null;
}

/**
 * Calculate wall properties
 */
export function calculateWallProperties(startPoint, endPoint) {
  const dx = endPoint.x - startPoint.x;
  const dy = endPoint.y - startPoint.y;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  // Determine alignment
  const absAngle = Math.abs(angle);
  let alignment = "diagonal";
  if (absAngle < 10 || absAngle > 170) alignment = "horizontal";
  if (Math.abs(absAngle - 90) < 10) alignment = "vertical";

  return { length, angle, alignment };
}

/**
 * Validate wall placement
 * Enhanced with door/window collision detection
 */
export function validateWallPlacement(startPoint, endPoint, modules, walls = [], mode = "free", elements = []) {
  // Minimum length check
  const { length } = calculateWallProperties(startPoint, endPoint);
  if (length < MIN_WALL_LENGTH) {
    return { valid: false, message: `Mindestlänge: ${MIN_WALL_LENGTH}m` };
  }

  // Module boundary check
  if (!isWallInModule({ start_x: startPoint.x, start_y: startPoint.y, end_x: endPoint.x, end_y: endPoint.y }, modules)) {
    return { valid: false, message: "Wand muss innerhalb eines Moduls liegen" };
  }

  // Check for overlaps with existing walls
  const newWallStart = { x: startPoint.x, y: startPoint.y };
  const newWallEnd = { x: endPoint.x, y: endPoint.y };

  for (const wall of walls) {
    const dist = distanceFromPointToLineSegment(newWallStart, { x: wall.start_x, y: wall.start_y }, { x: wall.end_x, y: wall.end_y });
    if (dist < 0.05) {
      // Too close to existing wall
      return { valid: false, message: "Wand überlappt mit bestehender Wand" };
    }
  }

  // Check door/window collision
  const collisionCheck = checkOpeningCollisions(startPoint, endPoint, elements);
  if (!collisionCheck.valid) {
    return collisionCheck;
  }

  return { valid: true, message: null };
}

/**
 * Check if wall collides with doors or windows
 */
function checkOpeningCollisions(wallStart, wallEnd, elements = []) {
  if (!Array.isArray(elements) || elements.length === 0) {
    return { valid: true };
  }

  const DOOR_CLEARANCE = 0.25; // 25cm clearance
  const WINDOW_CLEARANCE = 0.10; // 10cm clearance
  const wallBuffer = 0.08; // 8cm buffer zone

  for (const el of elements) {
    if (!el.kind || !el.wall) continue;

    // For now, simplified collision check in X-axis (works for horizontal walls at module edges)
    const elPos = el.pos || 0;
    const elWidth = (el.width_mm || 875) / 1000;

    // Check if wall segment intersects opening's protected zone
    const overlapStart = Math.min(wallStart.x, wallEnd.x);
    const overlapEnd = Math.max(wallStart.x, wallEnd.x);
    const openingStart = elPos - elWidth / 2;
    const openingEnd = elPos + elWidth / 2;

    const hasCollision = overlapStart < openingEnd + wallBuffer && overlapEnd > openingStart - wallBuffer;

    if (hasCollision) {
      if (el.kind === "door") {
        // Check distance to door
        const clearanceNeeded = DOOR_CLEARANCE;
        const distToOpening = Math.min(
          Math.abs(overlapStart - openingEnd),
          Math.abs(overlapEnd - openingStart)
        );

        if (distToOpening < clearanceNeeded) {
          return {
            valid: false,
            message: "Mindestabstand zur Tür nicht eingehalten",
            severity: "critical",
          };
        }

        // Check if wall blocks door opening itself
        if (overlapStart < openingEnd && overlapEnd > openingStart) {
          return {
            valid: false,
            message: "Wand blockiert Türöffnung",
            severity: "critical",
          };
        }
      } else if (el.kind === "window") {
        // Check if wall intersects window
        if (overlapStart < openingEnd && overlapEnd > openingStart) {
          return {
            valid: false,
            message: "Wand kollidiert mit Fenster",
            severity: "critical",
          };
        }
      }
    }
  }

  return { valid: true };
}

/**
 * Distance from point to line segment
 */
export function distanceFromPointToLineSegment(point, p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    return Math.hypot(point.x - p1.x, point.y - p1.y);
  }

  let t = ((point.x - p1.x) * dx + (point.y - p1.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));

  const projX = p1.x + t * dx;
  const projY = p1.y + t * dy;

  return Math.hypot(point.x - projX, point.y - projY);
}