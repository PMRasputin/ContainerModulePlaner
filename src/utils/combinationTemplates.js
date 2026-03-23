/**
 * Intelligente Grundriss-Templates basierend auf Kombinationstyp
 * Erzeugt sinnvolle, funktionale Layouts für verschiedene Nutzungsszenarien
 */

// Template-Definitionen mit spezifischen Raumanordnungen
const TEMPLATES = {
  // GROSSRAUMBÜRO
  openOffice: {
    pattern: "3_to_6_modules",
    description: "Großraumbüro mit offener Raumstruktur",
    generateLayout: (modules, totalArea) => {
      const gridWidth = totalArea / 3;
      return {
        rooms: [
          {
            id: "room_entry",
            type: "entry",
            name: "Eingangszone",
            x: 0,
            y: 0,
            width: gridWidth * 0.3,
            height: gridWidth * 0.3,
            area: gridWidth * gridWidth * 0.09,
            hasWindow: true,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
          {
            id: "room_openoffice",
            type: "office",
            name: "Großraumbüro",
            x: gridWidth * 0.3,
            y: 0,
            width: gridWidth * 2.7,
            height: gridWidth * 0.6,
            area: gridWidth * gridWidth * 1.62,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            windowCount: 4,
            priority: 2,
          },
          {
            id: "room_meeting",
            type: "meeting",
            name: "Besprechungsraum",
            x: gridWidth * 0.3,
            y: gridWidth * 0.6,
            width: gridWidth * 1.35,
            height: gridWidth * 0.4,
            area: gridWidth * gridWidth * 0.54,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            priority: 2,
          },
          {
            id: "room_break",
            type: "break",
            name: "Pausenbereich",
            x: gridWidth * 1.65,
            y: gridWidth * 0.6,
            width: gridWidth * 1.35,
            height: gridWidth * 0.4,
            area: gridWidth * gridWidth * 0.54,
            hasWindow: false,
            hasDoor: true,
            wallColor: "light",
            priority: 3,
          },
        ],
      };
    },
  },

  // BÜRO + BESPRECHUNG
  officeWithMeeting: {
    pattern: "4_modules",
    description: "Zwei Bürobereiche mit Besprechungsraum",
    generateLayout: (modules, totalArea) => {
      const unitSize = Math.sqrt(totalArea / 4);
      return {
        rooms: [
          {
            id: "room_entry",
            type: "entry",
            name: "Eingang & Flur",
            x: 0,
            y: 0,
            width: unitSize * 0.8,
            height: unitSize * 2,
            area: unitSize * unitSize * 1.6,
            hasWindow: true,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
          {
            id: "room_office_1",
            type: "office",
            name: "Büro 1",
            x: unitSize * 0.8,
            y: 0,
            width: unitSize * 1.1,
            height: unitSize,
            area: unitSize * unitSize * 1.1,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            priority: 2,
          },
          {
            id: "room_office_2",
            type: "office",
            name: "Büro 2",
            x: unitSize * 0.8,
            y: unitSize,
            width: unitSize * 1.1,
            height: unitSize,
            area: unitSize * unitSize * 1.1,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            priority: 2,
          },
          {
            id: "room_meeting",
            type: "meeting",
            name: "Konferenz",
            x: unitSize * 1.9,
            y: 0,
            width: unitSize * 0.9,
            height: unitSize * 2,
            area: unitSize * unitSize * 1.8,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            priority: 2,
          },
          {
            id: "room_bathroom",
            type: "bathroom",
            name: "Sanitär",
            x: unitSize * 2.8,
            y: 0,
            width: unitSize * 0.6,
            height: unitSize * 0.8,
            area: unitSize * unitSize * 0.48,
            hasWindow: false,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
        ],
      };
    },
  },

  // SCHULCONTAINER
  schoolClassroom: {
    pattern: "6_modules",
    description: "Klassenraumstruktur mit Flur und Nebenräumen",
    generateLayout: (modules, totalArea) => {
      const unitSize = Math.sqrt(totalArea / 6);
      return {
        rooms: [
          {
            id: "room_corridor",
            type: "entry",
            name: "Flur",
            x: 0,
            y: 0,
            width: unitSize * 0.8,
            height: unitSize * 3,
            area: unitSize * unitSize * 2.4,
            hasWindow: true,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
          {
            id: "room_classroom_1",
            type: "office",
            name: "Klassenzimmer 1",
            x: unitSize * 0.8,
            y: 0,
            width: unitSize * 1.5,
            height: unitSize * 1.5,
            area: unitSize * unitSize * 2.25,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            windowCount: 3,
            priority: 2,
          },
          {
            id: "room_classroom_2",
            type: "office",
            name: "Klassenzimmer 2",
            x: unitSize * 0.8,
            y: unitSize * 1.5,
            width: unitSize * 1.5,
            height: unitSize * 1.5,
            area: unitSize * unitSize * 2.25,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            windowCount: 3,
            priority: 2,
          },
          {
            id: "room_prep",
            type: "storage",
            name: "Vorbereitung",
            x: unitSize * 2.3,
            y: 0,
            width: unitSize,
            height: unitSize * 0.8,
            area: unitSize * unitSize * 0.8,
            hasWindow: false,
            hasDoor: true,
            wallColor: "neutral",
            priority: 3,
          },
          {
            id: "room_bathroom",
            type: "bathroom",
            name: "Sanitär",
            x: unitSize * 2.3,
            y: unitSize * 0.8,
            width: unitSize,
            height: unitSize * 0.8,
            area: unitSize * unitSize * 0.8,
            hasWindow: false,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
          {
            id: "room_storage",
            type: "storage",
            name: "Materialraum",
            x: unitSize * 2.3,
            y: unitSize * 1.6,
            width: unitSize,
            height: unitSize * 1.4,
            area: unitSize * unitSize * 1.4,
            hasWindow: false,
            hasDoor: true,
            wallColor: "neutral",
            priority: 3,
          },
        ],
      };
    },
  },

  // UNTERKUNFT
  accommodation: {
    pattern: "4_to_8_modules",
    description: "Wohncontainer mit Schlafräumen und Gemeinschaftsbereichen",
    generateLayout: (modules, totalArea) => {
      const unitSize = Math.sqrt(totalArea / 5);
      return {
        rooms: [
          {
            id: "room_entry",
            type: "entry",
            name: "Eingang",
            x: 0,
            y: 0,
            width: unitSize * 0.6,
            height: unitSize * 0.6,
            area: unitSize * unitSize * 0.36,
            hasWindow: false,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
          {
            id: "room_common",
            type: "break",
            name: "Gemeinschaftsbereich",
            x: unitSize * 0.6,
            y: 0,
            width: unitSize * 1.4,
            height: unitSize * 1.2,
            area: unitSize * unitSize * 1.68,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            windowCount: 2,
            priority: 2,
          },
          {
            id: "room_bedroom_1",
            type: "office",
            name: "Schlafzimmer 1",
            x: 0,
            y: unitSize * 0.6,
            width: unitSize * 0.9,
            height: unitSize,
            area: unitSize * unitSize * 0.9,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            priority: 2,
          },
          {
            id: "room_bedroom_2",
            type: "office",
            name: "Schlafzimmer 2",
            x: 0,
            y: unitSize * 1.6,
            width: unitSize * 0.9,
            height: unitSize,
            area: unitSize * unitSize * 0.9,
            hasWindow: true,
            hasDoor: true,
            wallColor: "light",
            priority: 2,
          },
          {
            id: "room_bathroom",
            type: "bathroom",
            name: "Sanitär & WC",
            x: unitSize * 0.9,
            y: unitSize * 1.2,
            width: unitSize * 1.1,
            height: unitSize * 0.8,
            area: unitSize * unitSize * 0.88,
            hasWindow: false,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
        ],
      };
    },
  },

  // WERKSTATT
  workshop: {
    pattern: "6_to_8_modules",
    description: "Werkstatt mit Arbeitsbereichen und Materiallagern",
    generateLayout: (modules, totalArea) => {
      const gridWidth = totalArea / 2;
      return {
        rooms: [
          {
            id: "room_entry",
            type: "entry",
            name: "Eingang & Büro",
            x: 0,
            y: 0,
            width: gridWidth * 0.25,
            height: gridWidth * 0.3,
            area: gridWidth * gridWidth * 0.075,
            hasWindow: true,
            hasDoor: true,
            wallColor: "neutral",
            priority: 1,
          },
          {
            id: "room_workshop",
            type: "workshop",
            name: "Arbeitsfläche",
            x: 0,
            y: gridWidth * 0.3,
            width: gridWidth,
            height: gridWidth * 0.7,
            area: gridWidth * gridWidth * 0.7,
            hasWindow: true,
            hasDoor: true,
            wallColor: "neutral",
            windowCount: 4,
            priority: 2,
          },
          {
            id: "room_storage_main",
            type: "storage",
            name: "Materiallager",
            x: gridWidth * 0.25,
            y: 0,
            width: gridWidth * 0.75,
            height: gridWidth * 0.3,
            area: gridWidth * gridWidth * 0.225,
            hasWindow: false,
            hasDoor: true,
            wallColor: "neutral",
            priority: 3,
          },
        ],
      };
    },
  },

  // LAGERCONTAINER
  storage: {
    pattern: "any",
    description: "Reine Lagerfläche mit optionalen Bürobereichen",
    generateLayout: (modules, totalArea) => {
      const officeFraction = totalArea > 40 ? 0.15 : 0;
      const storageFraction = 1 - officeFraction;

      const rooms = [
        {
          id: "room_storage",
          type: "storage",
          name: "Lagerfläche",
          x: 0,
          y: 0,
          width: Math.sqrt(totalArea * storageFraction),
          height: Math.sqrt(totalArea * storageFraction),
          area: totalArea * storageFraction,
          hasWindow: false,
          hasDoor: true,
          wallColor: "neutral",
          priority: 2,
        },
      ];

      if (officeFraction > 0) {
        rooms.push({
          id: "room_office",
          type: "office",
          name: "Büro",
          x: Math.sqrt(totalArea * storageFraction),
          y: 0,
          width: Math.sqrt(totalArea * officeFraction),
          height: Math.sqrt(totalArea * officeFraction),
          area: totalArea * officeFraction,
          hasWindow: true,
          hasDoor: true,
          wallColor: "light",
          priority: 2,
        });
      }

      return { rooms };
    },
  },
};

// Bestimme Template basierend auf Kombinations-Charakteristiken
export const getTemplateForCombination = (combinationId, modulesCount, usageType) => {
  // Spezifische Kombinationen
  if (combinationId === "office_conference_4_modules") {
    return TEMPLATES.officeWithMeeting;
  }
  if (combinationId === "school_container_6") {
    return TEMPLATES.schoolClassroom;
  }
  if (combinationId === "accommodation_workers" || usageType === "wohnen") {
    return TEMPLATES.accommodation;
  }
  if (usageType === "technik" || combinationId?.includes("workshop")) {
    return TEMPLATES.workshop;
  }
  if (usageType === "lager" || combinationId?.includes("storage")) {
    return TEMPLATES.storage;
  }

  // Automatisch basierend auf Modulanzahl
  if (modulesCount <= 2) {
    return TEMPLATES.storage;
  }
  if (modulesCount === 3) {
    return TEMPLATES.openOffice;
  }
  if (modulesCount === 4) {
    return TEMPLATES.officeWithMeeting;
  }
  if (modulesCount === 6) {
    return TEMPLATES.schoolClassroom;
  }

  // Default
  return TEMPLATES.openOffice;
};

// Generiere Grundriss aus Template
export const generateFloorplanFromTemplate = (template, modules, totalArea) => {
  const layoutData = template.generateLayout(modules, totalArea);

  // Generiere Wände basierend auf Raumanordnung
  const walls = generateWallsFromRooms(layoutData.rooms);

  // Platziere automatisch Fenster und Türen
  const openings = generateOpeningsFromRooms(layoutData.rooms);

  return {
    rooms: layoutData.rooms,
    walls,
    openings,
    metadata: {
      template: template.description,
      totalArea,
      usedArea: layoutData.rooms.reduce((sum, r) => sum + r.area, 0),
      timestamp: new Date().toISOString(),
    },
  };
};

// Wände aus Raumstruktur erzeugen
const generateWallsFromRooms = (rooms) => {
  const walls = [];

  if (rooms.length === 0) return walls;

  // Berechne Außenwand-Grenzen
  let minX = Math.min(...rooms.map((r) => r.x));
  let maxX = Math.max(...rooms.map((r) => r.x + r.width));
  let minY = Math.min(...rooms.map((r) => r.y));
  let maxY = Math.max(...rooms.map((r) => r.y + r.height));

  // Äußere Wände
  walls.push(
    { id: "wall_exterior_top", x1: minX, y1: minY, x2: maxX, y2: minY, type: "exterior", thickness: 0.2 },
    { id: "wall_exterior_bottom", x1: minX, y1: maxY, x2: maxX, y2: maxY, type: "exterior", thickness: 0.2 },
    { id: "wall_exterior_left", x1: minX, y1: minY, x2: minX, y2: maxY, type: "exterior", thickness: 0.2 },
    { id: "wall_exterior_right", x1: maxX, y1: minY, x2: maxX, y2: maxY, type: "exterior", thickness: 0.2 }
  );

  // Innenwände zwischen Räumen
  rooms.forEach((room, idx) => {
    // Rechts-Grenze
    const rightX = room.x + room.width;
    const adjacentRoom = rooms.find((r) => Math.abs(r.x - rightX) < 0.01 && r.id !== room.id);

    if (adjacentRoom && room.id < adjacentRoom.id) {
      walls.push({
        id: `wall_interior_${room.id}_${adjacentRoom.id}`,
        x1: rightX,
        y1: Math.max(room.y, adjacentRoom.y),
        x2: rightX,
        y2: Math.min(room.y + room.height, adjacentRoom.y + adjacentRoom.height),
        type: "interior",
        thickness: 0.1,
        rooms: [room.id, adjacentRoom.id],
      });
    }

    // Unter-Grenze
    const bottomY = room.y + room.height;
    const belowRoom = rooms.find((r) => Math.abs(r.y - bottomY) < 0.01 && r.id !== room.id);

    if (belowRoom && room.id < belowRoom.id) {
      walls.push({
        id: `wall_interior_${room.id}_${belowRoom.id}`,
        x1: Math.max(room.x, belowRoom.x),
        y1: bottomY,
        x2: Math.min(room.x + room.width, belowRoom.x + belowRoom.width),
        y2: bottomY,
        type: "interior",
        thickness: 0.1,
        rooms: [room.id, belowRoom.id],
      });
    }
  });

  return walls;
};

// Öffnungen intelligente platzieren
const generateOpeningsFromRooms = (rooms) => {
  const openings = [];

  rooms.forEach((room) => {
    // Türen
    if (room.hasDoor) {
      openings.push({
        id: `door_${room.id}`,
        type: "door",
        room_id: room.id,
        x: room.x + room.width * 0.5,
        y: room.y,
        width: 0.9,
        height: 2.1,
        direction: "up",
        swing: "left",
      });
    }

    // Fenster (basierend auf Raumtyp und Größe)
    if (room.hasWindow) {
      const windowCount = room.windowCount || Math.max(1, Math.floor(room.width / 2));
      const windowSpacing = room.width / (windowCount + 1);

      for (let i = 1; i <= windowCount; i++) {
        openings.push({
          id: `window_${room.id}_${i}`,
          type: "window",
          room_id: room.id,
          x: room.x + windowSpacing * i - 0.6,
          y: room.y,
          width: 1.2,
          height: 1,
        });
      }
    }
  });

  return openings;
};