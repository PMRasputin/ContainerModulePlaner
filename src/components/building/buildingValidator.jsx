import { MODULE_TYPES, CONNECTION_SIDES, GRID_SIZE, getModuleBounds } from "./moduleDefinitions";

/**
 * Validierungs-Engine für Gebäudestrukturen
 */

/**
 * Prüfe, ob zwei Module sich überlappen (X-Y Ebene)
 */
export function checkOverlap(module1, module2) {
  const bounds1 = getModuleBounds(module1.position_x, module1.position_y, module1.module_type);
  const bounds2 = getModuleBounds(module2.position_x, module2.position_y, module2.module_type);

  const overlapX = !(bounds1.maxX <= bounds2.minX || bounds2.maxX <= bounds1.minX);
  const overlapY = !(bounds1.maxY <= bounds2.minY || bounds2.maxY <= bounds1.minY);

  return overlapX && overlapY;
}

/**
 * Prüfe, ob Module auf gleicher Ebene (level) räumlich kollidieren
 */
export function checkCollisionsOnLevel(modules, level) {
  for (let i = 0; i < modules.length; i++) {
    for (let j = i + 1; j < modules.length; j++) {
      if (
        modules[i].level === level &&
        modules[j].level === level &&
        checkOverlap(modules[i], modules[j])
      ) {
        return {
          valid: false,
          message: `Module ${i + 1} und ${j + 1} auf Ebene ${level} überlappen`,
          modules: [modules[i].id, modules[j].id],
        };
      }
    }
  }
  return { valid: true };
}

/**
 * Prüfe Raster-Ausrichtung (alle Positionen müssen auf 3m-Raster liegen)
 */
export function checkGridAlignment(modules) {
  const issues = [];
  modules.forEach((m, idx) => {
    const { gridX, gridY } = globalToGridPos(m.position_x, m.position_y);
    const { x: alignedX, y: alignedY } = gridToGlobalPos(gridX, gridY);
    if (Math.abs(m.position_x - alignedX) > 0.01 || Math.abs(m.position_y - alignedY) > 0.01) {
      issues.push(`Modul ${idx + 1}: Nicht auf 3m-Raster ausgerichtet`);
    }
  });
  return issues.length === 0 ? { valid: true } : { valid: false, message: issues.join("; ") };
}

/**
 * Prüfe Modul-Verbindbarkeit: Module müssen an den Seiten vollflächig anschließen
 */
export function checkConnectivity(modules) {
  const issues = [];

  for (let i = 0; i < modules.length; i++) {
    const m = modules[i];
    const dims = MODULE_TYPES[m.module_type];

    // Prüfe nur auf gleicher Ebene
    const sameLevelModules = modules.filter((x) => x.level === m.level && x.id !== m.id);

    // Prüfe Nachbarn
    sameLevelModules.forEach((neighbor) => {
      const nDims = MODULE_TYPES[neighbor.module_type];

      // Rechts
      if (Math.abs(m.position_x + dims.length - neighbor.position_x) < 0.1) {
        // Längsseiten müssen übereinstimmen (Breite & Y-Position)
        if (Math.abs(m.position_y - neighbor.position_y) > 0.01 || Math.abs(dims.width - nDims.width) > 0.01) {
          issues.push(`Modul ${i + 1} und ${modules.indexOf(neighbor) + 1}: Verbindung nicht bündig`);
        }
      }

      // Hinten
      if (Math.abs(m.position_y + dims.width - neighbor.position_y) < 0.1) {
        // Stirnseiten müssen übereinstimmen (Länge & X-Position)
        if (Math.abs(m.position_x - neighbor.position_x) > 0.01 || Math.abs(dims.length - nDims.length) > 0.01) {
          issues.push(`Modul ${i + 1} und ${modules.indexOf(neighbor) + 1}: Stirnseite nicht bündig`);
        }
      }
    });
  }

  return issues.length === 0 ? { valid: true } : { valid: false, message: issues.join("; ") };
}

/**
 * Prüfe statische Plausibilität mit detaillierter Analyse
 */
export function checkStaticValidity(modules) {
  const issues = [];
  const warnings = [];

  if (modules.length === 0) return { valid: true, issues: [], warnings: [] };

  const maxLevel = Math.max(...modules.map((m) => m.level), 0);

  // ════ 1. FUNDAMENTIERUNG (Geschoss 0) ════
  const groundModules = modules.filter((m) => m.level === 0);
  if (groundModules.length === 0 && modules.length > 0) {
    issues.push("Gebäude: Mindestens ein Modul im Erdgeschoss erforderlich");
  }

  // ════ 2. OBERGESCHOSSE - AUFLAGERUNG & STABILITÄT ════
  for (let level = 1; level <= maxLevel; level++) {
    const upperModules = modules.filter((m) => m.level === level);
    const lowerModules = modules.filter((m) => m.level === level - 1);

    if (upperModules.length === 0) continue;
    if (lowerModules.length === 0) {
      issues.push(`Geschoss ${level}: Keine tragenden Module im Geschoss ${level - 1} vorhanden`);
      continue;
    }

    // Prüfe für jedes Modul im Obergeschoss
    upperModules.forEach((upper, idx) => {
      const upperDims = MODULE_TYPES[upper.module_type];
      const upperFootprint = {
        minX: upper.position_x,
        maxX: upper.position_x + upperDims.length,
        minY: upper.position_y,
        maxY: upper.position_y + upperDims.width,
      };

      // Berechne Stützflächenüberdeckung
      let totalSupportArea = 0;
      const supportingModules = [];

      lowerModules.forEach((lower) => {
        const lowerDims = MODULE_TYPES[lower.module_type];
        const lowerFootprint = {
          minX: lower.position_x,
          maxX: lower.position_x + lowerDims.length,
          minY: lower.position_y,
          maxY: lower.position_y + lowerDims.width,
        };

        // Berechne Überschneidung
        const overlapMinX = Math.max(upperFootprint.minX, lowerFootprint.minX);
        const overlapMaxX = Math.min(upperFootprint.maxX, lowerFootprint.maxX);
        const overlapMinY = Math.max(upperFootprint.minY, lowerFootprint.minY);
        const overlapMaxY = Math.min(upperFootprint.maxY, lowerFootprint.maxY);

        if (overlapMaxX > overlapMinX && overlapMaxY > overlapMinY) {
          const overlapArea = (overlapMaxX - overlapMinX) * (overlapMaxY - overlapMinY);
          totalSupportArea += overlapArea;
          supportingModules.push(lower.id);
        }
      });

      const upperArea = upperDims.length * upperDims.width;
      const supportRatio = (totalSupportArea / upperArea) * 100;
      const minSupportRatio = 75; // mindestens 75% überdeckt

      // Kritische Fehler
      if (supportingModules.length === 0) {
        issues.push(
          `Geschoss ${level}, Modul ${idx + 1}: Schwebt frei - keine Stütze vorhanden`
        );
      } else if (supportRatio < minSupportRatio) {
        issues.push(
          `Geschoss ${level}, Modul ${idx + 1}: Nur ${supportRatio.toFixed(0)}% unterstützt (min. ${minSupportRatio}%)`
        );
      } else if (supportRatio < 90) {
        warnings.push(
          `Geschoss ${level}, Modul ${idx + 1}: ${supportRatio.toFixed(0)}% unterstützt - Kipp-Risiko`
        );
      }

      // Auskragung prüfen (max 30cm an den Seiten)
      const maxCantilever = 0.3;
      const leftCantilever = Math.max(0, lowerModules[0]?.position_x - upperFootprint.minX);
      const rightCantilever = Math.max(0, upperFootprint.maxX - (Math.max(...lowerModules.map((m) => m.position_x + MODULE_TYPES[m.module_type].length))));

      if (leftCantilever > maxCantilever || rightCantilever > maxCantilever) {
        warnings.push(
          `Geschoss ${level}, Modul ${idx + 1}: Auskragung bis ${Math.max(leftCantilever, rightCantilever).toFixed(2)}m`
        );
      }
    });
  }

  // ════ 3. HORIZONTALE STABILITÄT ════
  for (let level = 0; level <= maxLevel; level++) {
    const levelModules = modules.filter((m) => m.level === level);
    if (levelModules.length < 2) continue;

    // Sortiere nach X-Position
    const sorted = [...levelModules].sort((a, b) => a.position_x - b.position_x);

    // Prüfe Lücken zwischen Modulen
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];
      const currentDims = MODULE_TYPES[current.module_type];
      const gap = next.position_x - (current.position_x + currentDims.length);

      if (gap > 0.1) {
        warnings.push(
          `Geschoss ${level}: Lücke von ${gap.toFixed(2)}m zwischen Modul ${i + 1} und ${i + 2}`
        );
      }
    }
  }

  // ════ 4. VERTIKALE STABILITÄT (Flucht der Unterstützung) ════
  if (maxLevel > 0) {
    for (let level = 0; level < maxLevel; level++) {
      const currentLevel = modules.filter((m) => m.level === level);
      const nextLevel = modules.filter((m) => m.level === level + 1);

      // Prüfe, ob jedes Modul oben min. ein Modul unten hat
      nextLevel.forEach((upper, idx) => {
        const upperDims = MODULE_TYPES[upper.module_type];
        const hasSupport = currentLevel.some((lower) => {
          const lowerDims = MODULE_TYPES[lower.module_type];
          return (
            upper.position_x < lower.position_x + lowerDims.length &&
            upper.position_x + upperDims.length > lower.position_x
          );
        });

        if (!hasSupport) {
          issues.push(
            `Geschoss ${level + 1}, Modul ${idx + 1}: Keine durchgehende Stützkette`
          );
        }
      });
    }
  }

  // ════ 5. GEWICHTVERTEILUNG ════
  for (let level = 0; level < maxLevel; level++) {
    const currentLevel = modules.filter((m) => m.level === level);
    const nextLevel = modules.filter((m) => m.level === level + 1);

    if (currentLevel.length === 0 || nextLevel.length === 0) continue;

    const totalWeightAbove = nextLevel.reduce(
      (sum, m) => sum + (MODULE_TYPES[m.module_type].weight || 2500),
      0
    );
    const totalCapacity = currentLevel.reduce(
      (sum, m) => sum + (MODULE_TYPES[m.module_type].loadCapacity || 5),
      0
    );

    const capacityRatio = (totalWeightAbove / (totalCapacity * 1000)) * 100;
    if (capacityRatio > 100) {
      issues.push(
        `Ebene ${level}: Traglast überschritten (${capacityRatio.toFixed(0)}% der Kapazität)`
      );
    } else if (capacityRatio > 85) {
      warnings.push(
        `Ebene ${level}: Hohe Auslastung (${capacityRatio.toFixed(0)}% der Kapazität)`
      );
    }
  }

  // ════ 6. GESCHOSSANZAHL ════
  if (maxLevel > 1) {
    issues.push(`Gebäude: Maximal 2 Geschosse zulässig (vorhanden: ${maxLevel + 1})`);
  }

  return {
    valid: issues.length === 0,
    issues,
    warnings,
    message: [...issues, ...warnings].join(" | "),
  };
}

/**
 * Hauptvalidierungsfunktion
 */
export function validateBuilding(modules) {
  if (modules.length === 0) {
    return { valid: true, status: "valid", message: "", issues: [], warnings: [], details: {} };
  }

  const collectedIssues = [];
  const collectedWarnings = [];
  let status = "valid"; // valid, warning, invalid

  // 1. Raster-Ausrichtung
  const gridCheck = checkGridAlignment(modules);
  if (!gridCheck.valid) {
    collectedIssues.push(gridCheck.message);
    status = "invalid";
  }

  // 2. Überlappungen pro Ebene
  const maxLevel = Math.max(...modules.map((m) => m.level), -1);
  for (let level = 0; level <= maxLevel; level++) {
    const overlapCheck = checkCollisionsOnLevel(modules, level);
    if (!overlapCheck.valid) {
      collectedIssues.push(overlapCheck.message);
      status = "invalid";
    }
  }

  // 3. Verbindbarkeit (Warning, nicht Error)
  const connCheck = checkConnectivity(modules);
  if (!connCheck.valid) {
    collectedWarnings.push(connCheck.message);
    if (status !== "invalid") status = "warning";
  }

  // 4. Statische Plausibilität (neu: detailliert)
  const staticCheck = checkStaticValidity(modules);
  if (!staticCheck.valid) {
    collectedIssues.push(...staticCheck.issues);
    status = "invalid";
  }
  if (staticCheck.warnings && staticCheck.warnings.length > 0) {
    collectedWarnings.push(...staticCheck.warnings);
    if (status !== "invalid") status = "warning";
  }

  return {
    valid: status === "valid",
    status,
    message: [...collectedIssues, ...collectedWarnings].join(" | "),
    issues: collectedIssues,
    warnings: collectedWarnings,
    details: {
      totalModules: modules.length,
      levels: maxLevel + 1,
      groundModules: modules.filter((m) => m.level === 0).length,
    },
  };
}

// Helper imports
function globalToGridPos(x, y) {
  return {
    gridX: Math.round(x / GRID_SIZE),
    gridY: Math.round(y / GRID_SIZE),
  };
}

function gridToGlobalPos(gridX, gridY) {
  return {
    x: gridX * GRID_SIZE,
    y: gridY * GRID_SIZE,
  };
}