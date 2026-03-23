/**
 * Converts floorplan data to SVG rendering instructions
 * Renders walls, rooms, doors, and windows
 */

export function generateFloorplanSVG(floorplan, containerWidth, containerHeight, scale = 50) {
  if (!floorplan) return null;

  const { rooms = [], walls = [] } = floorplan;
  const svgWidth = (floorplan.containerLength || 6) * scale;
  const svgHeight = (floorplan.containerWidth || 2.5) * scale;

  const elements = [];

  // Render rooms with light background
  rooms.forEach((room) => {
    const x = room.x * scale;
    const y = room.y * scale;
    const width = room.width * scale;
    const height = room.height * scale;

    elements.push({
      type: 'rect',
      x,
      y,
      width,
      height,
      fill: getRoomColor(room.type),
      stroke: '#94a3b8',
      strokeWidth: 1,
      opacity: 0.3,
    });

    // Room label
    elements.push({
      type: 'text',
      x: x + width / 2,
      y: y + height / 2,
      text: room.name,
      fontSize: 10,
      fill: '#64748b',
      textAnchor: 'middle',
      dominantBaseline: 'middle',
    });

    // Room dimensions
    elements.push({
      type: 'text',
      x: x + width / 2,
      y: y + height / 2 + 12,
      text: `${room.area} m²`,
      fontSize: 8,
      fill: '#94a3b8',
      textAnchor: 'middle',
      dominantBaseline: 'middle',
    });
  });

  // Render walls
  walls.forEach((wall, idx) => {
    const x1 = wall.x1 * scale;
    const y1 = wall.y1 * scale;
    const x2 = wall.x2 * scale;
    const y2 = wall.y2 * scale;

    const isOuter = wall.type === 'outer';
    const strokeWidth = isOuter ? 3 : 2;
    const stroke = isOuter ? '#1e293b' : '#475569';

    elements.push({
      type: 'line',
      x1,
      y1,
      x2,
      y2,
      stroke,
      strokeWidth,
    });
  });

  return {
    width: svgWidth,
    height: svgHeight,
    elements,
  };
}

/**
 * Get color for room type
 */
function getRoomColor(roomType) {
  const colorMap = {
    büro: '#3b82f6',
    'büro & verwaltung': '#3b82f6',
    sanitär: '#8b5cf6',
    küche: '#f59e0b',
    wohnbereich: '#10b981',
    unterkunft: '#10b981',
    'aufenthaltsraum': '#ec4899',
    technik: '#6b7280',
    baustelle: '#ef4444',
    lager: '#6b7280',
    default: '#94a3b8',
  };

  return colorMap[roomType?.toLowerCase()] || colorMap.default;
}

/**
 * Generate placement points for doors and windows based on walls and rooms
 */
export function generateOpeningsFromFloorplan(floorplan) {
  if (!floorplan) return { doors: [], windows: [] };

  const { rooms = [], walls = [] } = floorplan;
  const doors = [];
  const windows = [];

  // Add door to each room (at entrance)
  rooms.forEach((room, idx) => {
    if (idx === 0) {
      // First room gets entrance door on left wall
      doors.push({
        id: `door_entrance_${idx}`,
        x: room.x + 0.1,
        y: room.y,
        kind: 'door',
        width: 0.9,
        position: 'bottom',
      });
    }

    // Add windows on outer walls
    if (room.x === 0) {
      // Left wall
      windows.push({
        id: `window_left_${idx}`,
        x: room.x,
        y: room.y + room.height / 2,
        kind: 'window',
        width: 1.2,
        position: 'left',
      });
    }

    if (room.x + room.width >= (floorplan.containerLength || 6) - 0.1) {
      // Right wall
      windows.push({
        id: `window_right_${idx}`,
        x: room.x + room.width - 0.1,
        y: room.y + room.height / 2,
        kind: 'window',
        width: 1.2,
        position: 'right',
      });
    }
  });

  return { doors, windows };
}

/**
 * Convert floorplan to 3D geometries for module rendering
 */
export function floorplanTo3DGeometry(floorplan, modules = []) {
  if (!floorplan) return { walls: [], rooms: [] };

  const { rooms = [], walls = [], containerLength = 6, containerWidth = 2.5 } = floorplan;

  // Convert walls to 3D positions
  const wallGeometries = walls.map((wall) => ({
    id: wall.id,
    type: wall.type,
    start: { x: wall.x1, y: 0, z: wall.y1 },
    end: { x: wall.x2, y: 0, z: wall.y2 },
    height: wall.type === 'outer' ? 2.7 : 2.4,
  }));

  // Convert rooms to 3D boxes
  const roomGeometries = rooms.map((room) => ({
    id: room.id,
    type: 'room',
    position: { x: room.x + room.width / 2, y: 0, z: room.y + room.height / 2 },
    dimensions: { width: room.width, height: 2.4, depth: room.height },
    label: room.name,
  }));

  // Add module positions
  const moduleGeometries = (modules || []).map((mod) => ({
    id: mod.id,
    type: 'module',
    position: { x: mod.position_x, y: mod.level * 2.5, z: mod.position_y },
    dimensions: { width: 6, height: 2.5, depth: 2.5 },
    rotation: mod.rotation,
  }));

  return {
    walls: wallGeometries,
    rooms: roomGeometries,
    modules: moduleGeometries,
    containerDims: { length: containerLength, width: containerWidth },
  };
}