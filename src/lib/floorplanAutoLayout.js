/**
 * Floor plan auto-layout engine for clean, organized placement
 */

import {
  snapToGrid,
  validateOpeningPlacement,
  checkOpeningCollisions,
  validateInteriorWallPlacement
} from "./floorplanConstraints";

/**
 * Auto-layout dimensions in clean chains
 */
export function layoutDimensions(elements, walls, modules) {
  const dimensions = {
    outer: [],    // Overall building dimensions
    walls: [],    // Individual wall dimensions
    openings: []  // Opening dimensions
  };

  // Outer dimensions (outside building perimeter)
  const bbox = calculateBoundingBox(modules);
  dimensions.outer = [
    {
      type: "overall_x",
      label: `${((bbox.maxX - bbox.minX) * 1000).toFixed(0)} mm`,
      x1: bbox.minX,
      x2: bbox.maxX,
      y: bbox.minY - 0.6, // Outside by 60cm
      isHorizontal: true,
      priority: 1
    },
    {
      type: "overall_y",
      label: `${((bbox.maxY - bbox.minY) * 1000).toFixed(0)} mm`,
      y1: bbox.minY,
      y2: bbox.maxY,
      x: bbox.minX - 0.6, // Outside by 60cm
      isHorizontal: false,
      priority: 1
    }
  ];

  // Wall dimensions (aligned with walls, no overlaps)
  const wallDims = new Map();
  
  for (const wall of walls) {
    const wallKey = `${wall.start_x.toFixed(1)}_${wall.start_y.toFixed(1)}_${wall.end_x.toFixed(1)}_${wall.end_y.toFixed(1)}`;
    const length = Math.sqrt((wall.end_x - wall.start_x) ** 2 + (wall.end_y - wall.start_y) ** 2);
    
    wallDims.set(wallKey, {
      type: "wall",
      label: `${(length * 1000).toFixed(0)} mm`,
      start_x: wall.start_x,
      start_y: wall.start_y,
      end_x: wall.end_x,
      end_y: wall.end_y,
      isHorizontal: Math.abs(wall.end_y - wall.start_y) < 0.05,
      priority: 2,
      offset: 0.4 // Offset from wall
    });
  }
  
  dimensions.walls = Array.from(wallDims.values());

  // Opening dimensions (aligned with openings)
  const openingsByWall = groupOpeningsByWall(elements);
  
  for (const [wallId, openings] of openingsByWall) {
    for (const opening of openings) {
      const width = opening.width_mm ? opening.width_mm / 1000 : 0.875;
      
      dimensions.openings.push({
        type: "opening",
        subtype: opening.kind,
        label: `${(width * 1000).toFixed(0)} mm`,
        start: opening.pos,
        end: opening.pos + width,
        wallId,
        isHorizontal: true,
        priority: 3,
        offset: 0.2
      });
    }
  }

  return dimensions;
}

/**
 * Auto-position all openings on walls
 */
export function layoutOpenings(elements, walls) {
  const positioned = [];
  const byWall = groupOpeningsByWall(elements);

  for (const wall of walls) {
    const wallId = wall.id;
    const wallLength = Math.sqrt((wall.end_x - wall.start_x) ** 2 + (wall.end_y - wall.start_y) ** 2);
    const openingsOnWall = byWall.get(wallId) || [];

    // Sort by type (doors first, then windows)
    const sorted = openingsOnWall
      .sort((a, b) => {
        const typePriority = { door: 1, window: 2 };
        return (typePriority[a.kind] || 3) - (typePriority[b.kind] || 3);
      });

    // Distribute openings evenly
    let currentPos = 0.3; // Start 30cm from corner
    const spacing = 0.2; // 20cm between openings
    const maxPos = wallLength - 0.3; // End 30cm from corner

    for (const opening of sorted) {
      const width = opening.width_mm ? opening.width_mm / 1000 : 0.875;
      
      // Check if fits in remaining space
      if (currentPos + width + spacing > maxPos) {
        // Move to next available position or skip
        currentPos = maxPos - width - 0.1;
      }

      const validation = validateOpeningPlacement(currentPos, width, wallLength);
      
      if (validation.valid) {
        positioned.push({
          ...opening,
          wall: wallId,
          pos: snapToGrid(currentPos),
          validated: true
        });
        currentPos += width + spacing;
      } else {
        positioned.push({
          ...opening,
          wall: wallId,
          pos: opening.pos || 0,
          validated: false,
          validationError: validation.reason
        });
      }
    }
  }

  return positioned;
}

/**
 * Auto-position interior walls with snapping
 */
export function layoutInteriorWalls(walls, modules) {
  const positioned = [];

  for (const wall of walls) {
    // Snap wall endpoints to grid
    const snapped = {
      ...wall,
      start_x: snapToGrid(wall.start_x),
      start_y: snapToGrid(wall.start_y),
      end_x: snapToGrid(wall.end_x),
      end_y: snapToGrid(wall.end_y)
    };

    // Validate placement
    const validation = validateInteriorWallPlacement(snapped, modules, positioned);

    positioned.push({
      ...snapped,
      validated: validation.valid,
      validationError: validation.reason
    });
  }

  return positioned;
}

/**
 * Auto-position labels avoiding collisions
 */
export function layoutLabels(modules, rooms, elements) {
  const labels = [];

  // Room labels (centered in rooms)
  for (const room of rooms) {
    const label = {
      type: "room",
      text: room.name,
      x: room.center_x || 0,
      y: room.center_y || 0,
      size: 14,
      anchor: "center",
      validated: true
    };
    
    // Adjust position if collides with elements
    const adjustedPos = findLabelPosition(label, elements, labels);
    labels.push({ ...label, ...adjustedPos });
  }

  // Module grid labels
  for (const mod of modules) {
    const label = {
      type: "module",
      text: `${mod.module_type}`,
      x: mod.position_x,
      y: mod.position_y,
      size: 11,
      anchor: "center",
      opacity: 0.6,
      validated: true
    };
    labels.push(label);
  }

  return labels;
}

/**
 * Group elements by wall
 */
function groupOpeningsByWall(elements) {
  const map = new Map();
  
  for (const el of elements) {
    if (!el.wall) continue;
    if (!map.has(el.wall)) map.set(el.wall, []);
    map.get(el.wall).push(el);
  }
  
  return map;
}

/**
 * Calculate bounding box of modules
 */
function calculateBoundingBox(modules) {
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const mod of modules) {
    const px = mod.position_x || mod.gx || 0;
    const py = mod.position_y || mod.gy || 0;
    
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }

  return { minX, maxX, minY, maxY };
}

/**
 * Find valid label position avoiding collisions
 */
function findLabelPosition(label, elements, existingLabels) {
  const candidateOffsets = [
    { x: 0, y: 0 },      // center
    { x: 0.3, y: 0 },    // right
    { x: -0.3, y: 0 },   // left
    { x: 0, y: 0.3 },    // up
    { x: 0, y: -0.3 },   // down
    { x: 0.3, y: 0.3 },  // diag up-right
    { x: -0.3, y: -0.3 } // diag down-left
  ];

  for (const offset of candidateOffsets) {
    const candidate = {
      x: label.x + offset.x,
      y: label.y + offset.y
    };

    // Check collision with elements and labels
    let hasCollision = false;
    
    for (const existing of existingLabels) {
      if (Math.hypot(candidate.x - existing.x, candidate.y - existing.y) < 0.25) {
        hasCollision = true;
        break;
      }
    }

    if (!hasCollision) {
      return candidate;
    }
  }

  return { x: label.x, y: label.y };
}

/**
 * Clean up and validate entire floor plan
 */
export function cleanupFloorplan(config) {
  const result = {
    valid: true,
    errors: [],
    warnings: [],
    elements: layoutOpenings(config.elements, config.walls),
    walls: layoutInteriorWalls(config.walls, config.modules),
    dimensions: layoutDimensions(config.elements, config.walls, config.modules),
    labels: layoutLabels(config.modules, config.rooms || [], config.elements)
  };

  // Collect validation errors
  if (result.elements.some(e => !e.validated)) {
    result.warnings.push("Einige Öffnungen konnten nicht optimal platziert werden");
  }
  
  if (result.walls.some(w => !w.validated)) {
    result.errors.push("Einige Innenwände haben Platzierungsprobleme");
    result.valid = false;
  }

  return result;
}