import React, { useState, useMemo } from "react";
import { ChevronDown, ChevronUp, ListChecks, Download } from "lucide-react";
import { getContainerArea } from "./costCalculator";
import { getWindowType, getDoorType } from "./windowDoorTypes";

// ── Pricing tables (mirror costCalculator) ────────────────────────────────────
const CONTAINER_H = 2.59;

const WALL_MAT = {
  standard_stahl:  { label: "Stahlwandverkleidung",  priceM2: 35,  unit: "m²" },
  sandwich_panel:  { label: "Sandwichpaneel",          priceM2: 75,  unit: "m²" },
  holzverkleidung: { label: "Holzverkleidung",         priceM2: 60,  unit: "m²" },
  gipskarton:      { label: "Gipskarton",              priceM2: 22,  unit: "m²" },
};
const INSUL = {
  keine:                 null,
  standard_mineralwolle: { label: "Mineralwolle-Dämmung",   priceM2: 18, unit: "m²" },
  premium_pu_schaum:     { label: "PU-Schaum Premium",       priceM2: 42, unit: "m²" },
  oeko_hanf:             { label: "Öko-Hanf-Dämmung",        priceM2: 58, unit: "m²" },
};
const FLOOR_MAT = {
  standard_sperrholz: { label: "Sperrholzboden",   priceM2: 28, unit: "m²" },
  vinyl:              { label: "Vinylboden",        priceM2: 38, unit: "m²" },
  epoxidharz:         { label: "Epoxidharz-Boden",  priceM2: 55, unit: "m²" },
  fliesen:            { label: "Fliesenbelag",      priceM2: 70, unit: "m²" },
};
const ROOF_MAT = {
  standard_flachdach: null,
  pultdach:           { label: "Pultdach",                cost: 800  },
  satteldach:         { label: "Satteldach",               cost: 1400 },
  begruenung:         { label: "Dachbegrünung",            cost: 2200 },
};
const COATING_MAT = {
  standard_pulver: null,
  premium_pulver:  { label: "Premium-Pulverbeschichtung", cost: 350 },
  duplex:          { label: "Duplex-Beschichtung",        cost: 950 },
  feuerverzinkt:   { label: "Feuerverzinkung",            cost: 700 },
  corten:          { label: "Cortenstahl-Optik",          cost: 1200 },
};
const EXTRAS_MAP = {
  has_electrics:       { label: "Elektroinstallation",    cost: 2200 },
  has_climate:         { label: "Klimaanlage",             cost: 3500 },
  has_plumbing:        { label: "Sanitärinstallation",     cost: 2800 },
  has_fire_protection: { label: "Brandschutzanlage",      cost: 1500 },
  has_alarm:           { label: "Alarmanlage",             cost: 1100 },
  has_solar:           { label: "Solaranlage",             cost: 4200 },
};
const DOOR_PRICES  = { standard: 450, breit: 550, doppel: 820, stahl: 950, glas: 780 };
const WINDOW_PRICES = { klein: 280, standard: 380, breit: 490, band: 720, bodentief: 650 };
const INNER_WALL_PRICE = 650;
const BASE_SHELL_M2 = 120;

const CATEGORIES = [
  { id: "struktur",  label: "Grundstruktur",     color: "#94a3b8" },
  { id: "wand",      label: "Wand & Fassade",    color: "#60a5fa" },
  { id: "daemmung",  label: "Dämmung",           color: "#34d399" },
  { id: "boden",     label: "Bodenbelag",        color: "#f59e0b" },
  { id: "dach",      label: "Dach",              color: "#a78bfa" },
  { id: "oeffnung",  label: "Öffnungen",        color: "#38bdf8" },
  { id: "extras",    label: "Sonderausstattung", color: "#fb923c" },
];

function fmt(n) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}
function fmtN(n, decimals = 1) {
  return n.toFixed(decimals).replace(".", ",");
}

function buildBOM(config, placedElements = []) {
  const { floor: floorArea, wall: wallArea } = getContainerArea(config);
  const items = [];

  // ── Struktur ────────────────────────────────────────────────────────────────
  items.push({
    cat: "struktur", pos: 1,
    description: "Stahlrahmen-Grundstruktur",
    qty: fmtN(floorArea), unit: "m²",
    unitPrice: BASE_SHELL_M2,
    total: Math.round(floorArea * BASE_SHELL_M2),
  });

  // ── Wandverkleidung ─────────────────────────────────────────────────────────
  const wm = WALL_MAT[config.wall_material];
  if (wm) {
    items.push({
      cat: "wand", pos: 2,
      description: wm.label,
      qty: fmtN(wallArea), unit: "m²",
      unitPrice: wm.priceM2,
      total: Math.round(wallArea * wm.priceM2),
    });
  }

  // Coating
  const cm = COATING_MAT[config.coating_type];
  if (cm) {
    items.push({
      cat: "wand", pos: 3,
      description: cm.label,
      qty: 1, unit: "Pauschal",
      unitPrice: cm.cost,
      total: cm.cost,
    });
  }

  // ── Dämmung ─────────────────────────────────────────────────────────────────
  const im = INSUL[config.insulation];
  if (im) {
    const area = floorArea + wallArea;
    items.push({
      cat: "daemmung", pos: 4,
      description: im.label,
      qty: fmtN(area), unit: "m²",
      unitPrice: im.priceM2,
      total: Math.round(area * im.priceM2),
    });
  }

  // ── Boden ───────────────────────────────────────────────────────────────────
  const fm = FLOOR_MAT[config.floor_material];
  if (fm) {
    items.push({
      cat: "boden", pos: 5,
      description: fm.label,
      qty: fmtN(floorArea), unit: "m²",
      unitPrice: fm.priceM2,
      total: Math.round(floorArea * fm.priceM2),
    });
  }

  // ── Dach ────────────────────────────────────────────────────────────────────
  const rm = ROOF_MAT[config.roof_type];
  if (rm) {
    items.push({
      cat: "dach", pos: 6,
      description: rm.label,
      qty: 1, unit: "Pauschal",
      unitPrice: rm.cost,
      total: rm.cost,
    });
  }

  // ── Öffnungen: Placed elements (from floorplan) ──────────────────────────
  let posIdx = 10;
  if (placedElements && placedElements.length > 0) {
    // Group by kind + type for compact BOM
    const groups = {};
    placedElements.forEach((el) => {
      const key = `${el.kind}__${el.type}`;
      if (!groups[key]) groups[key] = { kind: el.kind, type: el.type, count: 0 };
      groups[key].count++;
    });
    Object.values(groups).forEach((g) => {
      if (g.kind === "window") {
        const def = getWindowType(g.type);
        const unitPrice = WINDOW_PRICES[g.type] ?? 380;
        items.push({
          cat: "oeffnung", pos: posIdx++,
          description: `Fenster – ${def.label} (${def.width_mm}×${def.height_mm} mm)`,
          qty: g.count, unit: "Stk.",
          unitPrice,
          total: g.count * unitPrice,
        });
      } else {
        const def = getDoorType(g.type);
        const unitPrice = DOOR_PRICES[g.type] ?? 450;
        items.push({
          cat: "oeffnung", pos: posIdx++,
          description: `Tür – ${def.label} (${def.width_mm}×${def.height_mm} mm)`,
          qty: g.count, unit: "Stk.",
          unitPrice,
          total: g.count * unitPrice,
        });
      }
    });
  } else {
    // Fallback: use config counts
    if (config.windows_count > 0) {
      const unitPrice = WINDOW_PRICES[config.window_type] ?? 380;
      items.push({
        cat: "oeffnung", pos: posIdx++,
        description: `Fenster (Standard)`,
        qty: config.windows_count, unit: "Stk.",
        unitPrice,
        total: config.windows_count * unitPrice,
      });
    }
    if (config.doors_count > 0) {
      const unitPrice = DOOR_PRICES[config.door_type] ?? 450;
      items.push({
        cat: "oeffnung", pos: posIdx++,
        description: `Tür (Standard)`,
        qty: config.doors_count, unit: "Stk.",
        unitPrice,
        total: config.doors_count * unitPrice,
      });
    }
  }

  // Inner walls
  if (config.inner_walls_count > 0) {
    items.push({
      cat: "oeffnung", pos: posIdx++,
      description: "Innenwand mit Durchgang",
      qty: config.inner_walls_count, unit: "Stk.",
      unitPrice: INNER_WALL_PRICE,
      total: config.inner_walls_count * INNER_WALL_PRICE,
    });
  }

  // ── Extras ──────────────────────────────────────────────────────────────────
  Object.entries(EXTRAS_MAP).forEach(([key, ex]) => {
    if (config[key]) {
      items.push({
        cat: "extras", pos: posIdx++,
        description: ex.label,
        qty: 1, unit: "Pauschal",
        unitPrice: ex.cost,
        total: ex.cost,
      });
    }
  });

  return items;
}

// ── Row ───────────────────────────────────────────────────────────────────────
function BOMRow({ item }) {
  return (
    <tr className="border-b border-slate-800/60 hover:bg-slate-800/20 transition-colors">
      <td className="py-1.5 pl-2 pr-1 text-[10px] text-slate-600 font-mono w-6">{item.pos}</td>
      <td className="py-1.5 pr-2 text-xs text-slate-300">{item.description}</td>
      <td className="py-1.5 pr-2 text-xs text-right text-slate-400 font-mono tabular-nums whitespace-nowrap">{item.qty}</td>
      <td className="py-1.5 pr-2 text-[10px] text-slate-500 whitespace-nowrap">{item.unit}</td>
      <td className="py-1.5 pr-2 text-xs text-right text-slate-400 font-mono tabular-nums whitespace-nowrap">{fmt(item.unitPrice)}</td>
      <td className="py-1.5 pl-1 text-xs text-right font-semibold text-slate-200 font-mono tabular-nums whitespace-nowrap">{fmt(item.total)}</td>
    </tr>
  );
}

// ── Category section ──────────────────────────────────────────────────────────
function CategorySection({ cat, items }) {
  const [open, setOpen] = useState(true);
  const catTotal = items.reduce((s, i) => s + i.total, 0);
  const catDef = CATEGORIES.find(c => c.id === cat);

  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: catDef?.color ?? "#64748b" }} />
          <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">{catDef?.label ?? cat}</span>
          <span className="text-[10px] text-slate-600">({items.length} Pos.)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-300 font-mono">{fmt(catTotal)}</span>
          {open ? <ChevronUp className="w-3 h-3 text-slate-600" /> : <ChevronDown className="w-3 h-3 text-slate-600" />}
        </div>
      </button>
      {open && (
        <table className="w-full mt-0.5">
          <tbody>
            {items.map((item) => <BOMRow key={item.pos} item={item} />)}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ══ Main component ════════════════════════════════════════════════════════════
export default function BillOfMaterials({ config, elements = [] }) {
  const [expanded, setExpanded] = useState(false);

  const items = useMemo(() => buildBOM(config, elements), [config, elements]);

  const materialTotal = items.reduce((s, i) => s + i.total, 0);
  const byCategory = useMemo(() => {
    const map = {};
    items.forEach((item) => {
      if (!map[item.cat]) map[item.cat] = [];
      map[item.cat].push(item);
    });
    return map;
  }, [items]);

  const catOrder = CATEGORIES.map(c => c.id).filter(id => byCategory[id]);

  return (
    <div className="border border-slate-700/50 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-900/80 hover:bg-slate-800/60 transition-colors"
      >
        <div className="flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-300">Stückliste (BOM)</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{items.length} Pos.</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-amber-400 font-mono">{fmt(materialTotal)}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
        </div>
      </button>

      {expanded && (
        <div className="bg-slate-900/60 px-2 py-2">
          {/* Column headers */}
          <div className="flex text-[10px] text-slate-600 uppercase tracking-wider font-semibold px-2 mb-1 border-b border-slate-800 pb-1">
            <span className="w-6 shrink-0">Nr</span>
            <span className="flex-1">Bezeichnung</span>
            <span className="w-12 text-right pr-2">Menge</span>
            <span className="w-10">Einh.</span>
            <span className="w-16 text-right pr-2">EP</span>
            <span className="w-18 text-right">Gesamt</span>
          </div>

          {/* Category sections */}
          {catOrder.map(catId => (
            <CategorySection key={catId} cat={catId} items={byCategory[catId]} />
          ))}

          {/* Subtotal row */}
          <div className="mt-2 pt-2 border-t border-slate-700/60 px-2 flex items-center justify-between">
            <span className="text-xs text-slate-400 font-semibold">Materialkosten gesamt</span>
            <span className="text-sm font-bold text-amber-400 font-mono">{fmt(materialTotal)}</span>
          </div>
          <p className="text-[10px] text-slate-600 px-2 mt-1">
            Zzgl. Montage, Transport & Risikoaufschlag — siehe Kostenübersicht
          </p>
        </div>
      )}
    </div>
  );
}