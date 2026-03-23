/**
 * Intelligenter Grundriss-Generator aus Modulkombinationen
 * Erzeugt logisch angeordnete Räume mit Funktionstrennung
 */

const ROOM_TYPES = {
  entry: { label: "Eingang", minArea: 8, priority: 1 },
  office: { label: "Büro", minArea: 15, priority: 2 },
  meeting: { label: "Besprechung", minArea: 20, priority: 2 },
  storage: { label: "Lager", minArea: 12, priority: 3 },
  bathroom: { label: "Sanitär", minArea: 6, priority: 1 },
  kitchen: { label: "Küche", minArea: 10, priority: 3 },
  break: { label: "Pause", minArea: 15, priority: 4 },
  workshop: { label: "Werkstatt", minArea: 25, priority: 3 },
};

export const generateFloorplan = (combinationId, totalArea) => {
  // Bestimme Raumaufteilung basierend auf Gesamtfläche und Nutzungstyp
  const rooms = [];
  let usedArea = 0;

  // Basis: Immer einen Eingangsbereich
  rooms.push({
    id: "room_entry",
    type: "entry",
    name: "Eingang",
    x: 0,
    y: 0,
    width: 3,
    height: 3,
    area: 9,
    hasWindow: true,
    hasDoor: true,
    wallColor: "neutral",
  });
  usedArea += 9;

  // Haupträume basierend auf verfügbarer Fläche
  const remainingArea = totalArea - usedArea;

  if (remainingArea > 20) {
    rooms.push({
      id: "room_office_1",
      type: "office",
      name: "Büro 1",
      x: 3,
      y: 0,
      width: 4,
      height: 4,
      area: 16,
      hasWindow: true,
      hasDoor: true,
      wallColor: "light",
    });
    usedArea += 16;
  }

  if (totalArea > 50) {
    rooms.push({
      id: "room_office_2",
      type: "office",
      name: "Büro 2",
      x: 0,
      y: 3.5,
      width: 3.5,
      height: 4,
      area: 14,
      hasWindow: true,
      hasDoor: true,
      wallColor: "light",
    });
    usedArea += 14;
  }

  if (totalArea > 40) {
    rooms.push({
      id: "room_bathroom",
      type: "bathroom",
      name: "Sanitär",
      x: 7,
      y: 0,
      width: 2.5,
      height: 2.5,
      area: 6.25,
      hasWindow: false,
      hasDoor: true,
      wallColor: "neutral",
    });
    usedArea += 6.25;
  }

  if (totalArea > 60) {
    rooms.push({
      id: "room_break",
      type: "break",
      name: "Pausenraum",
      x: 3.5,
      y: 4.5,
      width: 3.5,
      height: 3,
      area: 10.5,
      hasWindow: true,
      hasDoor: true,
      wallColor: "light",
    });
    usedArea += 10.5;
  }

  if (totalArea > 80) {
    rooms.push({
      id: "room_storage",
      type: "storage",
      name: "Lager",
      x: 7,
      y: 3,
      width: 3,
      height: 4,
      area: 12,
      hasWindow: false,
      hasDoor: true,
      wallColor: "neutral",
    });
    usedArea += 12;
  }

  // Generiere Wände basierend auf Raumanordnung
  const walls = generateWalls(rooms);

  // Platziere automatisch Fenster und Türen
  const openings = generateOpenings(rooms);

  return {
    rooms,
    walls,
    openings,
    metadata: {
      generatedFrom: combinationId,
      totalArea,
      usedArea,
      timestamp: new Date().toISOString(),
    },
  };
};

const generateWalls = (rooms) => {
  const walls = [];

  // Außenwände
  let minX = Math.min(...rooms.map((r) => r.x));
  let maxX = Math.max(...rooms.map((r) => r.x + r.width));
  let minY = Math.min(...rooms.map((r) => r.y));
  let maxY = Math.max(...rooms.map((r) => r.y + r.height));

  walls.push({
    id: "wall_top",
    x1: minX,
    y1: minY,
    x2: maxX,
    y2: minY,
    type: "exterior",
    thickness: 0.2,
  });
  walls.push({
    id: "wall_bottom",
    x1: minX,
    y1: maxY,
    x2: maxX,
    y2: maxY,
    type: "exterior",
    thickness: 0.2,
  });
  walls.push({
    id: "wall_left",
    x1: minX,
    y1: minY,
    x2: minX,
    y2: maxY,
    type: "exterior",
    thickness: 0.2,
  });
  walls.push({
    id: "wall_right",
    x1: maxX,
    y1: minY,
    x2: maxX,
    y2: maxY,
    type: "exterior",
    thickness: 0.2,
  });

  // Innenwände
  rooms.forEach((room, idx) => {
    const isLastRoom = idx === rooms.length - 1;
    if (!isLastRoom) {
      walls.push({
        id: `wall_room_${room.id}`,
        x1: room.x + room.width,
        y1: room.y,
        x2: room.x + room.width,
        y2: room.y + room.height,
        type: "interior",
        thickness: 0.1,
        separatesRooms: [room.id],
      });
    }
  });

  return walls;
};

const generateOpenings = (rooms) => {
  const openings = [];

  rooms.forEach((room) => {
    // Türen in der Mitte der Raumkante
    if (room.hasDoor) {
      openings.push({
        id: `door_${room.id}`,
        type: "door",
        room_id: room.id,
        x: room.x + room.width / 2,
        y: room.y,
        width: 0.9,
        height: 2.1,
        direction: "up",
        swing: "left",
      });
    }

    // Fenster wenn vorhanden
    if (room.hasWindow) {
      openings.push({
        id: `window_${room.id}`,
        type: "window",
        room_id: room.id,
        x: room.x + room.width / 4,
        y: room.y,
        width: 1.2,
        height: 1,
      });
    }
  });

  return openings;
};

export const calculateFloorplanArea = (rooms) => {
  return rooms.reduce((sum, room) => sum + room.area, 0);
};

export const updateFloorplanRoom = (rooms, roomId, updates) => {
  return rooms.map((room) =>
    room.id === roomId ? { ...room, ...updates } : room
  );
};