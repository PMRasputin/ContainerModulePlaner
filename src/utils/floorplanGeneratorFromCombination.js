/**
 * Generates floor plan structure from module combination data
 * Creates room structure with walls based on combination layout
 */

export function generateFloorplanFromCombination(combinationData) {
  if (!combinationData || !combinationData.space_distribution) {
    return null;
  }

  const { space_distribution, module_count, floor_area } = combinationData;
  const containerLength = 6; // Standard 6m
  const containerWidth = 2.5; // Standard width

  // Generate rooms from space_distribution
  const rooms = (space_distribution.rooms || []).map((room, idx) => {
    // Parse room size (e.g., "15-20 m²" -> use average)
    const sizeMatch = room.size.match(/(\d+)-?(\d*)/);
    const roomSize = sizeMatch ? parseFloat(sizeMatch[1]) : 10;

    // Distribute rooms across container
    const roomsPerRow = Math.ceil(Math.sqrt(space_distribution.rooms.length));
    const row = Math.floor(idx / roomsPerRow);
    const col = idx % roomsPerRow;

    const roomWidth = (containerLength / roomsPerRow);
    const roomHeight = (containerWidth / Math.ceil(space_distribution.rooms.length / roomsPerRow));

    return {
      id: `room_${idx}`,
      name: room.name,
      type: room.name.toLowerCase(),
      area: roomSize,
      x: col * roomWidth,
      y: row * roomHeight,
      width: roomWidth,
      height: roomHeight,
      description: room.description,
    };
  });

  // Generate basic wall structure
  const walls = generateWallsFromRooms(rooms, containerLength, containerWidth);

  return {
    rooms,
    walls,
    totalArea: floor_area || rooms.reduce((sum, r) => sum + r.area, 0),
    containerLength,
    containerWidth,
    metadata: {
      source: 'combination',
      combinationId: combinationData.id,
      combinationName: combinationData.name,
    },
  };
}

/**
 * Generates basic wall structure from room layout
 */
function generateWallsFromRooms(rooms, containerLength, containerWidth) {
  const walls = [];
  const gridSize = 0.1; // Snap to 10cm grid

  // Outer perimeter walls
  walls.push({
    id: 'outer_front',
    type: 'outer',
    x1: 0,
    y1: 0,
    x2: containerLength,
    y2: 0,
  });
  walls.push({
    id: 'outer_back',
    type: 'outer',
    x1: 0,
    y1: containerWidth,
    x2: containerLength,
    y2: containerWidth,
  });
  walls.push({
    id: 'outer_left',
    type: 'outer',
    x1: 0,
    y1: 0,
    x2: 0,
    y2: containerWidth,
  });
  walls.push({
    id: 'outer_right',
    type: 'outer',
    x1: containerLength,
    y1: 0,
    x2: containerLength,
    y2: containerWidth,
  });

  // Interior walls between rooms
  const uniqueXPositions = new Set();
  const uniqueYPositions = new Set();

  rooms.forEach((room) => {
    uniqueXPositions.add(Math.round(room.x / gridSize) * gridSize);
    uniqueXPositions.add(Math.round((room.x + room.width) / gridSize) * gridSize);
    uniqueYPositions.add(Math.round(room.y / gridSize) * gridSize);
    uniqueYPositions.add(Math.round((room.y + room.height) / gridSize) * gridSize);
  });

  // Vertical walls
  Array.from(uniqueXPositions)
    .filter((x) => x > 0 && x < containerLength)
    .forEach((x, idx) => {
      walls.push({
        id: `wall_v_${idx}`,
        type: 'interior',
        x1: x,
        y1: 0,
        x2: x,
        y2: containerWidth,
      });
    });

  // Horizontal walls
  Array.from(uniqueYPositions)
    .filter((y) => y > 0 && y < containerWidth)
    .forEach((y, idx) => {
      walls.push({
        id: `wall_h_${idx}`,
        type: 'interior',
        x1: 0,
        y1: y,
        x2: containerLength,
        y2: y,
      });
    });

  return walls;
}

/**
 * Generates module layout from combination
 */
export function generateModulesFromCombination(combinationData) {
  if (!combinationData || !combinationData.modules) {
    return [];
  }

  return (combinationData.modules || []).map((module, idx) => ({
    id: `mod_${idx}`,
    type: module.type || '6m',
    position_x: module.position_x || 0,
    position_y: module.position_y || idx * 6,
    level: module.level || 0,
    rotation: module.rotation || 0,
    is_supporting: module.is_supporting !== false,
  }));
}