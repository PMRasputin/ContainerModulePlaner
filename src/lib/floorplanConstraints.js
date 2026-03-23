/**
 * Floor plan placement constraints and validation system
 */

const GRID_SIZE = 0.1; // 10cm grid snapping
const MIN_OPENING_SPACING = 0.2; // 20cm minimum between openings
const MIN_CORNER_DISTANCE = 0.3; // 30cm minimum from corner
const DIMENSION_MARGIN = 0.4; // 40cm margin for dimension lines
const LABEL_ZONE_MARGIN = 0.3; // 30cm margin for labels

/**
 * Snap coordinate to grid
 */
export function snapToGrid(value) {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

/**
 * Check if point is within bounds
 */
export function isPointInBounds(x, y, minX, maxX, minY, maxY) {
  return x >= minX && x <= maxX && y >= minY && y <= maxY;
}

/**
 * Calculate distance between two points
 */
export function distance(x1, y1, x2, y2) {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

/**
 * Check if point is on line segment
 */
export function isPointOnLineSegment(px, py, x1, y1, x2, y2, tolerance = 0.1) {
  const dist = Math.abs((y2 - y1) * px - (x2 - x1) * py + x2 * y1 - y2 * x1) / 
               Math.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2);
  
  if (dist > tolerance) return false;
  
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  
  return px >= minX - tolerance && px <= maxX + tolerance &&
         py >= minY - tolerance && py <= maxY + tolerance;
}

/**
 * Get closest point on wall segment for snapping
 */
export function snapToWall(x, y, wallX1, wallY1, wallX2, wallY2) {
  const dx = wallX2 - wallX1;
  const dy = wallY2 - wallY1;
  const len2 = dx * dx + dy * dy;
  
  if (len2 === 0) return [wallX1, wallY1];
  
  let t = ((x - wallX1) * dx + (y - wallY1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  
  return [
    wallX1 + t * dx,
    wallY1 + t * dy
  ];
}

/**
 * Check if opening placement is valid on wall
 */
export function validateOpeningPlacement(pos, length, wallLength, spacing = MIN_OPENING_SPACING) {
  const minPos = spacing + MIN_CORNER_DISTANCE;
  const maxPos = wallLength - length - spacing - MIN_CORNER_DISTANCE;
  
  return {
    valid: pos >= minPos && pos + length <= maxPos,
    minPos,
    maxPos,
    reason: pos < minPos ? "zu nah an Ecke" : "passt nicht auf Wand"
  };
}

/**
 * Check overlapping openings on same wall
 */
export function checkOpeningCollisions(openings, wallLength) {
  const sorted = [...openings].sort((a, b) => a.pos - b.pos);
  
  for (let i = 0; i < sorted.length - 1; i++) {
    const end1 = sorted[i].pos + (sorted[i].width || 0.875);
    const start2 = sorted[i + 1].pos;
    
    if (end1 + MIN_OPENING_SPACING > start2) {
      return {
        valid: false,
        reason: "Öffnungen überlappen oder zu nah beieinander"
      };
    }
  }
  
  return { valid: true };
}

/**
 * Find valid placement positions for dimensions
 */
export function calculateDimensionPosition(elementStart, elementEnd, wallStart, wallEnd, isHorizontal) {
  const offset = DIMENSION_MARGIN;
  
  if (isHorizontal) {
    return {
      x1: elementStart,
      x2: elementEnd,
      y: wallStart - offset,
      lineY: wallStart - offset * 0.5
    };
  } else {
    return {
      y1: elementStart,
      y2: elementEnd,
      x: wallStart - offset,
      lineX: wallStart - offset * 0.5
    };
  }
}

/**
 * Check dimension overlap with other dimensions
 */
export function checkDimensionCollisions(newDim, existingDims, tolerance = 0.15) {
  for (const dim of existingDims) {
    // Check if dimensions overlap in space
    const sameOrientation = newDim.isHorizontal === dim.isHorizontal;
    
    if (sameOrientation) {
      if (newDim.isHorizontal) {
        // Horizontal dimensions: check Y proximity and X overlap
        if (Math.abs(newDim.y - dim.y) < tolerance) {
          const xOverlap = Math.min(newDim.x2, dim.x2) - Math.max(newDim.x1, dim.x1);
          if (xOverlap > 0.05) return { valid: false, reason: "Dimension überlappt" };
        }
      } else {
        // Vertical dimensions: check X proximity and Y overlap
        if (Math.abs(newDim.x - dim.x) < tolerance) {
          const yOverlap = Math.min(newDim.y2, dim.y2) - Math.max(newDim.y1, dim.y1);
          if (yOverlap > 0.05) return { valid: false, reason: "Dimension überlappt" };
        }
      }
    }
  }
  
  return { valid: true };
}

/**
 * Find valid position for label avoiding collisions
 */
export function calculateLabelPosition(centerX, centerY, zone = "inside") {
  const offset = LABEL_ZONE_MARGIN;
  
  const positions = [
    { x: centerX, y: centerY }, // center
    { x: centerX + offset, y: centerY }, // right
    { x: centerX - offset, y: centerY }, // left
    { x: centerX, y: centerY + offset }, // up
    { x: centerX, y: centerY - offset }, // down
  ];
  
  return positions[0]; // Primary position
}

/**
 * Validate interior wall placement
 */
export function validateInteriorWallPlacement(wall, modules, existingWalls) {
  const wallLength = Math.sqrt((wall.end_x - wall.start_x) ** 2 + (wall.end_y - wall.start_y) ** 2);
  
  if (wallLength < 0.3) {
    return { valid: false, reason: "Wand zu kurz (min. 0.3m)" };
  }
  
  // Check no overlap with existing walls
  for (const existing of existingWalls) {
    if (existing.id === wall.id) continue;
    
    const dist = distancePointToSegment(wall.start_x, wall.start_y, existing.start_x, existing.start_y, existing.end_x, existing.end_y);
    
    if (dist < 0.05) {
      return { valid: false, reason: "Wand überlappt existierende Wand" };
    }
  }
  
  return { valid: true };
}

/**
 * Distance from point to line segment
 */
function distancePointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  
  if (len2 === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
  
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  
  return Math.sqrt((px - closestX) ** 2 + (py - closestY) ** 2);
}

/**
 * Auto-position element with validation
 */
export function autoPositionElement(element, wall, existingElements, rules = {}) {
  const { type, width = 0.875 } = element;
  const { x1: wallX1, y1: wallY1, x2: wallX2, y2: wallY2, length: wallLength } = wall;
  
  // Calculate valid position range
  const minSpacing = rules.minSpacing || MIN_OPENING_SPACING;
  const minCorner = rules.minCorner || MIN_CORNER_DISTANCE;
  
  let availableStart = minCorner;
  let availableEnd = wallLength - width - minCorner;
  
  // Adjust for existing openings
  const wallOpenings = existingElements.filter(e => e.wall === wall.id).sort((a, b) => a.pos - b.pos);
  for (const opening of wallOpenings) {
    if (opening.pos + opening.width + minSpacing < availableStart) continue;
    if (opening.pos > availableEnd) break;
    availableEnd = Math.min(availableEnd, opening.pos - width - minSpacing);
  }
  
  if (availableEnd <= availableStart) {
    return { valid: false, reason: "Kein Platz für Element auf Wand" };
  }
  
  // Position in available space
  const pos = availableStart + (availableEnd - availableStart) / 2 - width / 2;
  
  return { valid: true, pos: Math.max(availableStart, Math.min(availableEnd, pos)) };
}