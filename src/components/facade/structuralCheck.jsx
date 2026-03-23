import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";

const CONTAINER_H = 2.59; // m

function getRealDims(config) {
  const MAP = { "10ft": { l: 2.99, w: 2.44 }, "20ft": { l: 6.06, w: 2.44 }, "40ft": { l: 12.19, w: 2.44 } };
  if (config.container_size === "sonder" && config.custom_length && config.custom_width)
    return { l: Number(config.custom_length), w: Number(config.custom_width) };
  return MAP[config.container_size] || MAP["20ft"];
}

/**
 * Runs a static structural pre-check on the facade configuration.
 * Returns an array of { level: "error"|"warning"|"info", message, detail }
 */
export function runStructuralCheck(config, elements = []) {
  const warnings = [];
  const { l, w } = getRealDims(config);
  const wallAreas = {
    top:    l * CONTAINER_H,
    bottom: l * CONTAINER_H,
    left:   w * CONTAINER_H,
    right:  w * CONTAINER_H,
  };
  const totalWallArea = Object.values(wallAreas).reduce((a, b) => a + b, 0);

  // ── Calculate total glass / opening area ──────────────────────────────────
  let totalGlassArea = 0;
  let totalOpeningArea = 0;
  const openingsByWall = { top: 0, bottom: 0, left: 0, right: 0 };

  for (const el of elements) {
    const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
    const elW = def.width_mm / 1000;
    const elH = el.kind === "window" ? 0.70 : 2.1; // m
    const area = elW * elH;
    totalOpeningArea += area;
    if (el.wall && openingsByWall[el.wall] !== undefined) {
      openingsByWall[el.wall] += area;
    }
    if (el.kind === "window") totalGlassArea += area;
  }

  // ── Rule 1: Total glass ratio ──────────────────────────────────────────────
  const glassRatio = totalGlassArea / totalWallArea;
  if (glassRatio > 0.35) {
    warnings.push({
      level: "error",
      message: "Kritischer Glasflächenanteil",
      detail: `Glasfläche ${(glassRatio * 100).toFixed(1)} % der Gesamtwandfläche (Grenzwert: 35 %). Statische Verstärkung erforderlich.`,
    });
  } else if (glassRatio > 0.22) {
    warnings.push({
      level: "warning",
      message: "Hoher Glasflächenanteil",
      detail: `Glasfläche ${(glassRatio * 100).toFixed(1)} % der Gesamtwandfläche. Wärmedämmung prüfen (EnEV).`,
    });
  }

  // ── Rule 2: Single-wall overload ──────────────────────────────────────────
  for (const [wall, openArea] of Object.entries(openingsByWall)) {
    const wallArea = wallAreas[wall] || 1;
    const ratio = openArea / wallArea;
    if (ratio > 0.5) {
      warnings.push({
        level: "error",
        message: `Wandschwächung ${wallLabel(wall)}`,
        detail: `Öffnungen belegen ${(ratio * 100).toFixed(1)} % der ${wallLabel(wall)}wand (max. 50 %). Tragende Struktur gefährdet.`,
      });
    } else if (ratio > 0.35) {
      warnings.push({
        level: "warning",
        message: `Hohe Öffnungsdichte ${wallLabel(wall)}`,
        detail: `Öffnungen: ${(ratio * 100).toFixed(1)} % der ${wallLabel(wall)}wand. Stahlrahmen empfohlen.`,
      });
    }
  }

  // ── Rule 3: Too many doors ────────────────────────────────────────────────
  const doorCount = elements.filter(e => e.kind === "door").length;
  if (doorCount > 3) {
    warnings.push({
      level: "warning",
      message: "Viele Türöffnungen",
      detail: `${doorCount} Türen im Grundriss. Ab 4 Türen empfiehlt sich eine statische Einzelberechnung.`,
    });
  }

  // ── Rule 4: Glass facade + no insulation ─────────────────────────────────
  if (config.wall_material === "glas" || config.facade_material === "glas") {
    if (!config.insulation || config.insulation === "keine") {
      warnings.push({
        level: "warning",
        message: "Glasfassade ohne Dämmung",
        detail: "Glasfassaden ohne Wärmedämmung verletzen EnEV-Anforderungen. Dämmung wählen.",
      });
    }
  }

  // ── Rule 5: Sonder size without proper checks ─────────────────────────────
  if (config.container_size === "sonder") {
    if (l > 14 || w > 4) {
      warnings.push({
        level: "error",
        message: "Sondermaße außerhalb Norm",
        detail: `Maße ${l} × ${w} m überschreiten übliche Modulgrenzen. Statiker-Zulassung erforderlich.`,
      });
    }
  }

  // ── Info: All ok ──────────────────────────────────────────────────────────
  if (warnings.length === 0) {
    warnings.push({
      level: "info",
      message: "Statische Vorabprüfung bestanden",
      detail: `Glasanteil ${(glassRatio * 100).toFixed(1)} %, alle Wandlastverhältnisse im Normbereich.`,
    });
  }

  return warnings;
}

function wallLabel(key) {
  return { top: "Rück", bottom: "Front", left: "Links", right: "Rechts" }[key] || key;
}