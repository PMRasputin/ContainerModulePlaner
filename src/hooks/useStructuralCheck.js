/**
 * useStructuralCheck — Plausibility and structural pre-check for multi-level module buildings.
 * NOT a substitute for structural engineering — provides rule-based plausibility checks only.
 */
import { useMemo } from "react";
import { getModuleDef, GRID_UNIT } from "@/hooks/useModuleLayout";

function toGrid(val) { return Math.round(val / GRID_UNIT); }

// Max overhang ratio before warning (25%) and error (50%)
const MAX_OVERHANG_WARN  = 0.25;
const MAX_OVERHANG_ERROR = 0.50;
// Max span (length) before warning
const SPAN_WARN_M = 9.0;

/**
 * Get the X grid range [gxStart, gxEnd) of a module on its level.
 */
function moduleXRange(m) {
  const def = getModuleDef(m);
  return { gxStart: m.gx, gxEnd: m.gx + toGrid(def.length) };
}

/**
 * For a module on level > 0, compute what fraction of its footprint
 * is supported by modules directly on the level below.
 * Returns { supportedFraction, overlapGx } where overlapGx is the
 * number of grid cells supported.
 */
function computeSupport(module, modulesBelow) {
  const { gxStart, gxEnd } = moduleXRange(module);
  const mDef = getModuleDef(module);
  const mGh = toGrid(mDef.width);
  const mGy = module.gy;

  let supportedCells = 0;
  const totalCells = gxEnd - gxStart;

  for (let gx = gxStart; gx < gxEnd; gx++) {
    // Check if this cell column is covered by any module below
    const covered = modulesBelow.some(b => {
      const bDef = getModuleDef(b);
      const bGw = toGrid(bDef.length);
      const bGh = toGrid(bDef.width);
      // X overlap
      if (gx < b.gx || gx >= b.gx + bGw) return false;
      // Y overlap (same Y footprint band)
      const yOverlapStart = Math.max(mGy, b.gy);
      const yOverlapEnd   = Math.min(mGy + mGh, b.gy + bGh);
      return yOverlapEnd > yOverlapStart;
    });
    if (covered) supportedCells++;
  }

  return {
    supportedFraction: totalCells > 0 ? supportedCells / totalCells : 0,
    supportedCells,
    totalCells,
  };
}

/**
 * Check for overlapping modules on the SAME level.
 */
function findOverlaps(modules) {
  const issues = [];
  for (let i = 0; i < modules.length; i++) {
    for (let j = i + 1; j < modules.length; j++) {
      const a = modules[i], b = modules[j];
      if (a.level !== b.level) continue;
      const aDef = getModuleDef(a), bDef = getModuleDef(b);
      const aGw = toGrid(aDef.length), aGh = toGrid(aDef.width);
      const bGw = toGrid(bDef.length), bGh = toGrid(bDef.width);
      const ox = a.gx < b.gx + bGw && a.gx + aGw > b.gx;
      const oy = a.gy < b.gy + bGh && a.gy + aGh > b.gy;
      if (ox && oy) {
        issues.push({
          severity: "error",
          code: "OVERLAP",
          moduleIds: [a.id, b.id],
          message: `Modul ${a.id} und Modul ${b.id} überlappen sich in Ebene ${a.level ?? 0}.`,
        });
      }
    }
  }
  return issues;
}

/**
 * Main structural check. Returns { issues, moduleStatus }
 * moduleStatus: map of id → "ok" | "warning" | "error"
 */
export function runStructuralCheck(modules) {
  const issues = [];

  // Group modules by level
  const byLevel = {};
  for (const m of modules) {
    const lv = m.level ?? 0;
    if (!byLevel[lv]) byLevel[lv] = [];
    byLevel[lv].push(m);
  }

  const levels = Object.keys(byLevel).map(Number).sort((a, b) => a - b);
  const moduleStatus = {}; // id → "ok"|"warning"|"error"
  for (const m of modules) moduleStatus[m.id] = "ok";

  // ── Overlap check (same level) ───────────────────────────────────────────
  const overlaps = findOverlaps(modules);
  for (const issue of overlaps) {
    issues.push(issue);
    for (const id of issue.moduleIds) moduleStatus[id] = "error";
  }

  // ── Per-module checks ─────────────────────────────────────────────────────
  for (const m of modules) {
    const lv = m.level ?? 0;
    const def = getModuleDef(m);
    const idx = modules.indexOf(m) + 1; // human-readable index

    // ── Upper level support check ─────────────────────────────────────────
    if (lv > 0) {
      const below = byLevel[lv - 1] ?? [];
      if (below.length === 0) {
        issues.push({
          severity: "error",
          code: "NO_SUPPORT_LEVEL",
          moduleIds: [m.id],
          message: `Modul ${idx} (Level ${lv}): Keine Module in der Ebene darunter vorhanden.`,
        });
        moduleStatus[m.id] = "error";
      } else {
        const { supportedFraction, supportedCells, totalCells } = computeSupport(m, below);

        if (supportedFraction === 0) {
          issues.push({
            severity: "error",
            code: "FLOATING",
            moduleIds: [m.id],
            message: `Modul ${idx} (Level ${lv}): Schwebendes Modul — kein Auflager vorhanden.`,
          });
          moduleStatus[m.id] = "error";
        } else if (supportedFraction < (1 - MAX_OVERHANG_ERROR)) {
          const overhangPct = Math.round((1 - supportedFraction) * 100);
          issues.push({
            severity: "error",
            code: "OVERHANG_EXCESSIVE",
            moduleIds: [m.id],
            message: `Modul ${idx} (Level ${lv}): Überhang ${overhangPct}% — statisch nicht zulässig ohne Sondernachweis.`,
          });
          if (moduleStatus[m.id] !== "error") moduleStatus[m.id] = "error";
        } else if (supportedFraction < (1 - MAX_OVERHANG_WARN)) {
          const overhangPct = Math.round((1 - supportedFraction) * 100);
          issues.push({
            severity: "warning",
            code: "OVERHANG_LARGE",
            moduleIds: [m.id],
            message: `Modul ${idx} (Level ${lv}): Überhang ${overhangPct}% — statische Prüfung empfohlen.`,
          });
          if (moduleStatus[m.id] === "ok") moduleStatus[m.id] = "warning";
        }
      }
    }

    // ── Large span warning ────────────────────────────────────────────────
    if (def.length > SPAN_WARN_M) {
      issues.push({
        severity: "warning",
        code: "LARGE_SPAN",
        moduleIds: [m.id],
        message: `Modul ${idx}: Große Spannweite (${def.length} m) — Sonderstatik erforderlich.`,
      });
      if (moduleStatus[m.id] === "ok") moduleStatus[m.id] = "warning";
    }

    // ── Custom size warning ───────────────────────────────────────────────
    if (def.isCustom) {
      issues.push({
        severity: "warning",
        code: "CUSTOM_SIZE",
        moduleIds: [m.id],
        message: `Modul ${idx}: Sondermaß (${def.length}×${def.width} m) — technische Prüfung erforderlich.`,
      });
      if (moduleStatus[m.id] === "ok") moduleStatus[m.id] = "warning";
    }
  }

  // ── Overall plausibility ──────────────────────────────────────────────────
  const hasErrors   = issues.some(i => i.severity === "error");
  const hasWarnings = issues.some(i => i.severity === "warning");
  const overallStatus = hasErrors ? "error" : hasWarnings ? "warning" : "ok";

  return { issues, moduleStatus, overallStatus };
}

/**
 * React hook wrapper.
 */
export function useStructuralCheck(modules) {
  return useMemo(() => runStructuralCheck(modules), [modules]);
}