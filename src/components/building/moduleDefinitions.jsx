/**
 * Modul-Basisbibliothek mit festen Abmessungen und Eigenschaften
 */

export const MODULE_TYPES = {
  "3m": {
    key: "3m",
    label: "3m Modul",
    length: 3,      // m
    width: 2.44,    // Standard Container-Breite
    height: 2.6,    // Innenhöhe
    weight: 2500,   // kg (ungefährt)
    basePrice: 8000,
    maxOpeningRatio: 0.35,  // Max 35% Fenster/Türen pro Seite
    loadCapacity: 5,        // t - was kann oben drauf stehen
    maxCantiverLength: 0.5, // m - max Auskragung
  },
  "6m": {
    key: "6m",
    label: "6m Modul",
    length: 6,
    width: 2.44,
    height: 2.6,
    weight: 4200,
    basePrice: 14000,
    maxOpeningRatio: 0.35,
    loadCapacity: 8,
    maxCantiverLength: 0.8,
  },
  "12m": {
    key: "12m",
    label: "12m Modul",
    length: 12,
    width: 2.44,
    height: 2.6,
    weight: 7800,
    basePrice: 26000,
    maxOpeningRatio: 0.30,
    loadCapacity: 12,
    maxCantiverLength: 1.0,
  },
};

/**
 * Anschlussregeln: Definiert, welche Modulflächen verbunden werden können
 */
export const CONNECTION_SIDES = {
  FRONT: "front",    // y = 0 (vorne)
  BACK: "back",      // y = width (hinten)
  LEFT: "left",      // x = 0 (links)
  RIGHT: "right",    // x = length (rechts)
  TOP: "top",        // Geschossstapelung
  BOTTOM: "bottom",  // Basis
};

/**
 * Raster-Eigenschaften
 */
export const GRID_SIZE = 3; // Grundmodul = 3m, alles in 3m-Schritten

/**
 * Helper: Module in Rasterpositionen konvertieren
 */
export function globalToGridPos(x, y) {
  return {
    gridX: Math.round(x / GRID_SIZE),
    gridY: Math.round(y / GRID_SIZE),
  };
}

export function gridToGlobalPos(gridX, gridY) {
  return {
    x: gridX * GRID_SIZE,
    y: gridY * GRID_SIZE,
  };
}

/**
 * Helper: Dimensionen berechnen
 */
export function getModuleDimensions(moduleType) {
  return MODULE_TYPES[moduleType];
}

/**
 * Helper: Alle vier Ecken eines Moduls berechnen
 */
export function getModuleBounds(x, y, moduleType) {
  const dims = getModuleDimensions(moduleType);
  return {
    minX: x,
    maxX: x + dims.length,
    minY: y,
    maxY: y + dims.width,
  };
}