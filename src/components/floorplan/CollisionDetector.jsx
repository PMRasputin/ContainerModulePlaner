/**
 * Automatische Kollisionsprüfung für Öffnungen und bauliche Anforderungen
 */

/**
 * Prüfe Überschneidung zweier Öffnungen auf gleicher Wand
 */
export function checkOpeningCollision(opening1, opening2) {
  if (opening1.wall !== opening2.wall) return false; // Unterschiedliche Wände

  const start1 = opening1.position;
  const end1 = opening1.position + opening1.width;
  const start2 = opening2.position;
  const end2 = opening2.position + opening2.width;

  // Überlappung: start1 < end2 && start2 < end1
  return !(end1 <= start2 || end2 <= start1);
}

/**
 * Prüfe Mindestabstand zwischen Öffnungen (15cm)
 */
export function checkOpeningMinDistance(opening1, opening2, minDistance = 0.15) {
  if (opening1.wall !== opening2.wall) return true; // OK, unterschiedliche Wände

  const start1 = opening1.position;
  const end1 = opening1.position + opening1.width;
  const start2 = opening2.position;
  const end2 = opening2.position + opening2.width;

  // Berechne Abstand
  const distanceBetween = start2 > end1 ? start2 - end1 : start1 - end2;
  return distanceBetween >= minDistance;
}

/**
 * Prüfe Öffnung ist nicht am Rand (min. 30cm Abstand zu Modulgrenzen)
 */
export function checkOpeningMargin(opening, containerLength = 6.06, minMargin = 0.3) {
  const marginLeft = opening.position;
  const marginRight = containerLength - (opening.position + opening.width);

  if (marginLeft < minMargin || marginRight < minMargin) {
    const side = marginLeft < minMargin ? "links" : "rechts";
    return {
      valid: false,
      message: `Öffnung zu nah am ${side}en Rand (min. ${minMargin}m erforderlich)`,
    };
  }
  return { valid: true };
}

/**
 * Prüfe Türen-Konflikte: Türen auf gleicher Wand sollten nicht nebeneinander sein
 */
export function checkDoorPlacement(doors, containerLength = 6.06) {
  const issues = [];

  // Gruppiere nach Wand
  const doorsByWall = {};
  doors.forEach((door, idx) => {
    if (!doorsByWall[door.wall]) doorsByWall[door.wall] = [];
    doorsByWall[door.wall].push({ ...door, index: idx });
  });

  // Prüfe jede Wand
  Object.entries(doorsByWall).forEach(([wall, wallDoors]) => {
    if (wallDoors.length <= 1) return;

    // Sortiere nach Position
    const sorted = [...wallDoors].sort((a, b) => a.position - b.position);

    // Prüfe Abstände
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];

      if (!checkOpeningMinDistance(current, next, 0.5)) {
        // 50cm min. zwischen Türen
        issues.push({
          severity: "warning",
          message: `Tür ${current.index + 1} und ${next.index + 1}: Mindestabstand unterschritten (min. 50cm)`,
          openings: [current.index, next.index],
        });
      }
    }
  });

  return issues;
}

/**
 * Prüfe Fenster-Anordnung: Sollten symmetrisch oder gleichmäßig verteilt sein
 */
export function checkWindowDistribution(windows, containerLength = 6.06) {
  const issues = [];

  if (windows.length < 2) return issues;

  // Gruppiere nach Wand
  const windowsByWall = {};
  windows.forEach((win, idx) => {
    if (!windowsByWall[win.wall]) windowsByWall[win.wall] = [];
    windowsByWall[win.wall].push({ ...win, index: idx });
  });

  Object.entries(windowsByWall).forEach(([wall, wallWindows]) => {
    if (wallWindows.length <= 2) return;

    // Berechne Abstände zwischen Fenstern
    const sorted = [...wallWindows].sort((a, b) => a.position - b.position);
    const distances = [];

    for (let i = 0; i < sorted.length - 1; i++) {
      const gap = sorted[i + 1].position - (sorted[i].position + sorted[i].width);
      distances.push(gap);
    }

    // Prüfe Gleichmäßigkeit (Standardabweichung)
    const avgDistance = distances.reduce((a, b) => a + b) / distances.length;
    const variance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
    const stdDev = Math.sqrt(variance);

    if (stdDev > 0.3) {
      // > 30cm Abweichung
      issues.push({
        severity: "info",
        message: `Fenster auf Wand ${wall}: Ungleichmäßige Verteilung erkannt - Erwägen Sie Anpassung für bessere Ästhetik`,
        wall,
      });
    }
  });

  return issues;
}

/**
 * Prüfe Öffnungen in Relation zu strukturellen Anforderungen
 */
export function checkOpeningStructure(openings, containerLength = 6.06) {
  const issues = [];

  // Berechne Gesamtöffnungsfläche
  const totalOpeningWidth = openings.reduce((sum, op) => sum + op.width, 0);
  const maxAllowedWidth = containerLength * 0.6; // max. 60% der Länge

  if (totalOpeningWidth > maxAllowedWidth) {
    issues.push({
      severity: "error",
      message: `Zu viele Öffnungen: ${(totalOpeningWidth).toFixed(2)}m / ${(maxAllowedWidth).toFixed(2)}m max. (Strukturelle Stabilität gefährdet)`,
    });
  }

  // Prüfe einzelne Öffnungen
  openings.forEach((opening, idx) => {
    const marginCheck = checkOpeningMargin(opening, containerLength);
    if (!marginCheck.valid) {
      issues.push({
        severity: "warning",
        message: marginCheck.message,
        index: idx,
      });
    }
  });

  return issues;
}

/**
 * Hauptvalidierungsfunktion für Öffnungen
 */
export function validateFloorplanElements(config, elements = []) {
  const issues = [];
  const warnings = [];
  const infos = [];

  if (!elements || elements.length === 0) {
    return { valid: true, issues, warnings, infos, hasCollisions: false };
  }

  // Gruppiere Elemente nach Typ
  const doors = elements.filter((el) => el.type === "door");
  const windows = elements.filter((el) => el.type === "window");
  const allOpenings = [...doors, ...windows];

  // 1. Prüfe Öffnungs-Kollisionen
  for (let i = 0; i < allOpenings.length; i++) {
    for (let j = i + 1; j < allOpenings.length; j++) {
      if (checkOpeningCollision(allOpenings[i], allOpenings[j])) {
        issues.push({
          type: "collision",
          severity: "error",
          message: `${allOpenings[i].type === "door" ? "Tür" : "Fenster"} ${i + 1} und ${allOpenings[j].type === "door" ? "Tür" : "Fenster"} ${j + 1} überschneiden sich`,
          elements: [i, j],
        });
      }
    }
  }

  // 2. Prüfe Öffnungs-Abstände
  const minDistanceIssues = [];
  for (let i = 0; i < allOpenings.length; i++) {
    for (let j = i + 1; j < allOpenings.length; j++) {
      if (!checkOpeningMinDistance(allOpenings[i], allOpenings[j])) {
        if (allOpenings[i].wall === allOpenings[j].wall) {
          minDistanceIssues.push({
            type: "spacing",
            severity: "warning",
            message: `Zu geringer Abstand zwischen Öffnung ${i + 1} und ${j + 1} (min. 15cm)`,
            elements: [i, j],
          });
        }
      }
    }
  }
  warnings.push(...minDistanceIssues);

  // 3. Prüfe Tür-Platzierung
  const doorIssues = checkDoorPlacement(doors, config.custom_length || 6.06);
  warnings.push(...doorIssues);

  // 4. Prüfe Fenster-Verteilung
  const windowIssues = checkWindowDistribution(windows, config.custom_length || 6.06);
  infos.push(...windowIssues);

  // 5. Prüfe strukturelle Anforderungen
  const structureIssues = checkOpeningStructure(allOpenings, config.custom_length || 6.06);
  issues.push(...structureIssues);

  return {
    valid: issues.length === 0,
    issues,
    warnings,
    infos,
    hasCollisions: issues.some((i) => i.type === "collision"),
    summary: {
      totalOpenings: allOpenings.length,
      doors: doors.length,
      windows: windows.length,
      collisions: issues.filter((i) => i.type === "collision").length,
      spacingWarnings: warnings.filter((w) => w.type === "spacing").length,
    },
  };
}