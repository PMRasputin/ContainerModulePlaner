/**
 * assemblyTimeCalculator.js
 * Deterministic, rule-based assembly time calculator for modular container buildings.
 * Accounts for module count, stacking levels, special sizes, and structural complexity.
 */

import { getModuleDef } from "@/hooks/useModuleLayout";

// ── Base hours per task type per module ───────────────────────────────────────
const BASE_HOURS = {
  transport_setup:    2.0,  // per module: crane setup + transport positioning
  foundation_anchor:  1.5,  // per module on EG
  lifting_crane:      3.0,  // per module: crane lift + alignment
  module_connection:  2.5,  // per inter-module connection seam
  roof_seal:          1.5,  // per module roof
  electrics:          4.0,  // per module if electrics enabled
  plumbing:           5.0,  // per module if plumbing enabled
  climate:            3.0,  // per module if climate enabled
  interior_finish:    6.0,  // per module
  final_inspection:   1.5,  // per module
};

// ── Level difficulty multipliers ──────────────────────────────────────────────
// Each upper floor adds difficulty due to crane height, safety, access
const LEVEL_MULTIPLIERS = {
  0: 1.0,
  1: 1.35,  // 1st floor: +35%
  2: 1.70,  // 2nd floor: +70%
};

// ── Special size surcharge ────────────────────────────────────────────────────
// Custom modules (non-standard dimensions) need extra alignment + sealing work
const CUSTOM_SIZE_SURCHARGE_H = 2.5; // additional hours per custom module

// ── Seam connections: horizontal vs vertical stacking ────────────────────────
// Vertical seams (same level, side-by-side) take less time than stacking
const VERTICAL_SEAM_H  = 1.2; // hours per horizontal (side-by-side) seam
const STACKING_SEAM_H  = 3.5; // hours per stacking (level-to-level) seam

// ── Workers model ─────────────────────────────────────────────────────────────
const WORKERS_BY_LEVEL = { 0: 3, 1: 4, 2: 5 };
const WORKING_HOURS_PER_DAY = 8;

// ── Complexity scoring ────────────────────────────────────────────────────────
function getComplexityScore(modules, config) {
  let score = 0;
  const levels = new Set(modules.map(m => m.level ?? 0));
  const numLevels = levels.size;

  if (numLevels >= 2) score += 20; // multi-storey
  if (numLevels >= 3) score += 15; // 3 storeys: additional
  if (modules.some(m => m.type === "custom")) score += 15; // custom sizes
  if (modules.some(m => getModuleDef(m).length > 9)) score += 10; // large spans
  if (config?.has_plumbing)        score += 10;
  if (config?.has_climate)         score += 8;
  if (config?.has_electrics)       score += 6;
  if (config?.has_fire_protection) score += 8;
  if (config?.roof_type === "satteldach" || config?.roof_type === "begruenung") score += 10;
  if ((config?.inner_walls_count || 0) > 2) score += 5;

  const totalModules = modules.length;
  if (totalModules > 6)  score += 5;
  if (totalModules > 12) score += 10;

  return score; // 0–100 range roughly
}

function complexityLabel(score) {
  if (score < 20) return { label: "Einfach",  color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30" };
  if (score < 45) return { label: "Mittel",   color: "text-amber-400",   bg: "bg-amber-500/10 border-amber-500/30"   };
  if (score < 70) return { label: "Komplex",  color: "text-orange-400",  bg: "bg-orange-500/10 border-orange-500/30" };
  return             { label: "Sehr komplex", color: "text-rose-400",    bg: "bg-rose-500/10 border-rose-500/30"     };
}

// ── Count side-by-side seams on the same level ───────────────────────────────
function countHorizontalSeams(modules) {
  let seams = 0;
  const byLevel = {};
  for (const m of modules) {
    const lv = m.level ?? 0;
    if (!byLevel[lv]) byLevel[lv] = [];
    byLevel[lv].push(m);
  }
  for (const lvMods of Object.values(byLevel)) {
    // Each pair of adjacent modules shares 1 seam
    seams += Math.max(0, lvMods.length - 1);
  }
  return seams;
}

// ── Count stacking seams (modules above supported by modules below) ──────────
function countStackingSeams(modules) {
  const levels = [...new Set(modules.map(m => m.level ?? 0))].sort();
  let seams = 0;
  for (let i = 1; i < levels.length; i++) {
    const above = modules.filter(m => (m.level ?? 0) === levels[i]);
    seams += above.length; // each upper-level module has a stacking seam
  }
  return seams;
}

// ── Per-row breakdown ─────────────────────────────────────────────────────────
function buildRows(modules, config) {
  const rows = [];

  for (const m of modules) {
    const lv     = m.level ?? 0;
    const def    = getModuleDef(m);
    const lvMul  = LEVEL_MULTIPLIERS[lv] ?? 1.8;
    const isCustom = m.type === "custom";
    const levelLabel = ["EG", "1. OG", "2. OG"][lv] ?? `L${lv}`;

    let hours = 0;
    const breakdown = [];

    // Transport & positioning
    const transportH = BASE_HOURS.transport_setup * lvMul;
    hours += transportH;
    breakdown.push({ task: "Transport & Aufstellung", h: transportH });

    // Foundation (only EG)
    if (lv === 0) {
      hours += BASE_HOURS.foundation_anchor;
      breakdown.push({ task: "Fundamentanbindung", h: BASE_HOURS.foundation_anchor });
    }

    // Crane lift
    const craneH = BASE_HOURS.lifting_crane * lvMul;
    hours += craneH;
    breakdown.push({ task: "Kranmontagee & Ausrichtung", h: craneH });

    // Roof sealing
    hours += BASE_HOURS.roof_seal;
    breakdown.push({ task: "Dachabdichtung", h: BASE_HOURS.roof_seal });

    // Custom surcharge
    if (isCustom) {
      hours += CUSTOM_SIZE_SURCHARGE_H;
      breakdown.push({ task: "Sondermaß-Zusatzaufwand", h: CUSTOM_SIZE_SURCHARGE_H });
    }

    // Large span surcharge
    if (def.length > 9) {
      const spanH = (def.length - 9) * 0.5 * lvMul;
      hours += spanH;
      breakdown.push({ task: "Großspannweite-Zusatz", h: spanH });
    }

    // MEP (if enabled in config)
    if (config?.has_electrics) {
      const h = BASE_HOURS.electrics * lvMul;
      hours += h;
      breakdown.push({ task: "Elektroinstallation", h });
    }
    if (config?.has_plumbing) {
      const h = BASE_HOURS.plumbing * lvMul;
      hours += h;
      breakdown.push({ task: "Sanitärinstallation", h });
    }
    if (config?.has_climate) {
      const h = BASE_HOURS.climate * lvMul;
      hours += h;
      breakdown.push({ task: "Klimaanlage", h });
    }

    // Interior finish
    const interiorH = BASE_HOURS.interior_finish * (1 + (lv * 0.1));
    hours += interiorH;
    breakdown.push({ task: "Innenausbau", h: interiorH });

    // Final inspection
    hours += BASE_HOURS.final_inspection;
    breakdown.push({ task: "Abnahme & Kontrolle", h: BASE_HOURS.final_inspection });

    const workers = WORKERS_BY_LEVEL[lv] ?? 5;
    const days = Math.ceil(hours / (workers * WORKING_HOURS_PER_DAY));

    rows.push({
      moduleId: m.id,
      type: isCustom ? `Custom (${def.length}×${def.width} m)` : `${def.length} m`,
      level: levelLabel,
      levelNum: lv,
      levelMultiplier: lvMul,
      isCustom,
      hours: Math.round(hours * 10) / 10,
      workers,
      days,
      breakdown,
    });
  }

  return rows;
}

// ── Main export ───────────────────────────────────────────────────────────────
export function calculateAssemblyTime(modules, config) {
  if (!modules || modules.length === 0) {
    return { rows: [], seams: { horizontal: 0, stacking: 0 }, totals: {}, complexity: complexityLabel(0), complexityScore: 0 };
  }

  const rows = buildRows(modules, config);
  const horizontalSeams = countHorizontalSeams(modules);
  const stackingSeams   = countStackingSeams(modules);

  const seamHoursH = horizontalSeams * VERTICAL_SEAM_H;
  const seamHoursS = stackingSeams   * STACKING_SEAM_H;
  const totalSeamHours = seamHoursH + seamHoursS;

  const totalModuleHours = rows.reduce((s, r) => s + r.hours, 0);
  const totalHours = totalModuleHours + totalSeamHours;
  const peakWorkers = Math.max(...rows.map(r => r.workers));
  const totalDays = Math.ceil(totalHours / (peakWorkers * WORKING_HOURS_PER_DAY));
  const calendarDays = Math.ceil(totalDays * 1.25); // ~25% buffer for weather/logistics

  const complexityScore = getComplexityScore(modules, config);

  return {
    rows,
    seams: {
      horizontal: horizontalSeams,
      stacking:   stackingSeams,
      hoursHorizontal: Math.round(seamHoursH * 10) / 10,
      hoursStacking:   Math.round(seamHoursS * 10) / 10,
      totalHours:      Math.round(totalSeamHours * 10) / 10,
    },
    totals: {
      moduleHours:  Math.round(totalModuleHours * 10) / 10,
      seamHours:    Math.round(totalSeamHours   * 10) / 10,
      totalHours:   Math.round(totalHours * 10) / 10,
      peakWorkers,
      totalDays,
      calendarDays,
    },
    complexity: complexityLabel(complexityScore),
    complexityScore,
  };
}