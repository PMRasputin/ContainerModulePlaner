import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";

// ── Price tables (from user spec) ─────────────────────────────────────────────
const WINDOW_PRICES = { klein: 220, standard: 320, breit: 450, band: 690, bodentief: 850 };
const DOOR_PRICES   = { standard: 450, breit: 580, doppel: 950, stahl: 650, glas: 780 };

const WALL_M2  = { standard_stahl: 35, sandwich_panel: 65, holzverkleidung: 55, gipskarton: 30 };
const FLOOR_M2 = { standard_sperrholz: 28, vinyl: 28, epoxidharz: 48, fliesen: 32 };
const CEIL_M2  = 28; // Rasterdecke default

const TRANSPORT = { "10ft": 800, "20ft": 1200, "40ft": 1800, "sonder": 1400 };
const ASSEMBLY_RATE = 55; // €/h

// Container dims
const DIMS = {
  "10ft":  { l: 2.99, w: 2.44 },
  "20ft":  { l: 6.06, w: 2.44 },
  "40ft":  { l: 12.19, w: 2.44 },
};

function getDims(config) {
  if (config.container_size === "sonder" && config.custom_length && config.custom_width)
    return { l: Number(config.custom_length), w: Number(config.custom_width) };
  return DIMS[config.container_size] || DIMS["20ft"];
}

function fmt(v) {
  return v.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + " €";
}

function CostLine({ label, amount, sub, highlight }) {
  return (
    <div className={`flex items-start justify-between py-1.5 border-b border-slate-800/60 last:border-0 ${highlight ? "text-amber-300" : "text-slate-300"}`}>
      <div>
        <p className="text-xs">{label}</p>
        {sub && <p className="text-[10px] text-slate-500 mt-0.5">{sub}</p>}
      </div>
      <span className={`text-xs font-mono font-semibold shrink-0 ml-3 ${highlight ? "text-amber-300" : "text-slate-200"}`}>
        {fmt(amount)}
      </span>
    </div>
  );
}

function Section({ title, color, children, total }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-2">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg bg-slate-800/50 hover:bg-slate-800/80 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${color}`} />
          <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wide">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400">{fmt(total)}</span>
          {open ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
        </div>
      </button>
      {open && <div className="px-2 pt-1">{children}</div>}
    </div>
  );
}

export default function DetailedCostPanel({ config, elements }) {
  const costs = useMemo(() => {
    const dims = getDims(config);
    const floorArea = dims.l * dims.w;
    const wallArea  = 2 * (dims.l + dims.w) * 2.59;
    const innerWallArea = (config.inner_walls_count || 0) * dims.w * 2.59;

    // Steel structure
    const steel = Math.round(floorArea * 120);
    const steelH = floorArea * 1.5;

    // Facade / outer walls
    const facadeM2 = WALL_M2[config.wall_material] ?? 35;
    const facade = Math.round(wallArea * facadeM2);
    const facadeH = wallArea * 0.5;

    // Roof
    const ROOF_COST = { standard_flachdach: 0, pultdach: 800, satteldach: 1400, begruenung: 2200 };
    const ROOF_H    = { standard_flachdach: 2, pultdach: 5, satteldach: 9, begruenung: 14 };
    const roofCost  = ROOF_COST[config.roof_type] ?? 0;
    const roofH     = ROOF_H[config.roof_type] ?? 2;
    const roofBase  = Math.round(floorArea * 35); // base roof material
    const roof      = roofBase + roofCost;

    // Floor
    const floorM2 = FLOOR_M2[config.floor_material] ?? 28;
    const floor   = Math.round(floorArea * floorM2);
    const floorH  = floorArea * 0.5;

    // Ceiling
    const ceiling = Math.round(floorArea * CEIL_M2);
    const ceilingH = floorArea * 0.3;

    // Windows (use placed elements first, fall back to count)
    const windowEls = elements.filter(e => e.kind === "window");
    let windowCost = 0, windowH = 0;
    const windowDetails = [];
    if (windowEls.length > 0) {
      windowEls.forEach(e => {
        const def = getWindowType(e.type);
        const price = WINDOW_PRICES[e.type] ?? 320;
        windowCost += price;
        windowH += 2;
        windowDetails.push({ label: def.label, price });
      });
    } else {
      const cnt = config.windows_count || 0;
      const price = WINDOW_PRICES[config.window_type] ?? 320;
      windowCost = cnt * price;
      windowH = cnt * 2;
      if (cnt > 0) windowDetails.push({ label: `${cnt}× Standard`, price: windowCost });
    }

    // Doors
    const doorEls = elements.filter(e => e.kind === "door");
    let doorCost = 0, doorH = 0;
    const doorDetails = [];
    if (doorEls.length > 0) {
      doorEls.forEach(e => {
        const def = getDoorType(e.type);
        const price = DOOR_PRICES[e.type] ?? 450;
        doorCost += price;
        doorH += 3;
        doorDetails.push({ label: def.label, price });
      });
    } else {
      const cnt = config.doors_count || 0;
      const price = DOOR_PRICES[config.door_type] ?? 450;
      doorCost = cnt * price;
      doorH = cnt * 3;
      if (cnt > 0) doorDetails.push({ label: `${cnt}× Standard`, price: doorCost });
    }

    // Inner walls
    const innerWalls = Math.round((config.inner_walls_count || 0) * 650);
    const innerWallsH = (config.inner_walls_count || 0) * 4;

    // Electrics
    const elec     = config.has_electrics ? 2200 : 0;
    const elecH    = config.has_electrics ? 16 : 0;
    // Plumbing
    const plumb    = config.has_plumbing ? 2800 : 0;
    const plumbH   = config.has_plumbing ? 20 : 0;
    // Climate
    const climate  = config.has_climate ? 3500 : 0;
    const climateH = config.has_climate ? 12 : 0;
    // Fire protection + alarm
    const fire     = (config.has_fire_protection ? 1500 : 0) + (config.has_alarm ? 1100 : 0);
    const fireH    = (config.has_fire_protection ? 8 : 0) + (config.has_alarm ? 6 : 0);
    // Solar
    const solar    = config.has_solar ? 4200 : 0;
    const solarH   = config.has_solar ? 14 : 0;

    const totalInstall = elec + plumb + climate + fire + solar;

    // Transport
    const transport = TRANSPORT[config.container_size] ?? 1200;

    // Assembly
    const totalHours = steelH + facadeH + floorH + ceilingH + windowH + doorH + innerWallsH + elecH + plumbH + climateH + fireH + solarH + roofH;
    const assembly   = Math.round(totalHours * ASSEMBLY_RATE);

    const subtotal = steel + facade + roof + floor + ceiling + windowCost + doorCost + innerWalls + totalInstall + assembly + transport;
    const reserve  = Math.round(subtotal * 0.07);
    const total    = subtotal + reserve;

    return {
      steel, facade, roof, floor, ceiling,
      windowCost, windowDetails,
      doorCost, doorDetails,
      innerWalls,
      elec, plumb, climate, fire, solar, totalInstall,
      transport,
      assembly, totalHours: Math.round(totalHours * 10) / 10,
      subtotal, reserve, total,
      floorArea: Math.round(floorArea * 100) / 100,
    };
  }, [config, elements]);

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Kostenanalyse
        </h3>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full">
          <Info className="w-3 h-3" />
          Schätzung / Richtwert
        </div>
      </div>

      {/* Sections */}
      <Section title="Konstruktion" color="bg-slate-400" total={costs.steel + costs.facade + costs.roof}>
        <CostLine label="Stahlkonstruktion" amount={costs.steel} sub={`${costs.floorArea} m² Grundfläche × 120 €/m²`} />
        <CostLine label="Außenwände / Fassade" amount={costs.facade} sub={`Wandfläche × ${WALL_M2[config.wall_material] ?? 35} €/m²`} />
        <CostLine label="Dach" amount={costs.roof} />
      </Section>

      <Section title="Innenausbau" color="bg-blue-400" total={costs.floor + costs.ceiling + costs.innerWalls}>
        <CostLine label="Bodenaufbau" amount={costs.floor} sub={`${costs.floorArea} m² × ${FLOOR_M2[config.floor_material] ?? 28} €/m²`} />
        <CostLine label="Decke" amount={costs.ceiling} sub={`${costs.floorArea} m² × ${CEIL_M2} €/m²`} />
        {costs.innerWalls > 0 && <CostLine label="Innenwände" amount={costs.innerWalls} sub={`${config.inner_walls_count}× Trennwand`} />}
      </Section>

      <Section title="Öffnungen" color="bg-sky-400" total={costs.windowCost + costs.doorCost}>
        {costs.windowDetails.map((d, i) => (
          <CostLine key={i} label={`Fenster: ${d.label}`} amount={d.price} />
        ))}
        {costs.windowCost === 0 && <CostLine label="Fenster" amount={0} sub="Keine platziert" />}
        {costs.doorDetails.map((d, i) => (
          <CostLine key={i} label={`Tür: ${d.label}`} amount={d.price} />
        ))}
        {costs.doorCost === 0 && <CostLine label="Türen" amount={0} sub="Keine platziert" />}
      </Section>

      {(costs.totalInstall > 0) && (
        <Section title="Haustechnik" color="bg-purple-400" total={costs.totalInstall}>
          {costs.elec    > 0 && <CostLine label="Elektrik" amount={costs.elec} />}
          {costs.plumb   > 0 && <CostLine label="Sanitär" amount={costs.plumb} />}
          {costs.climate > 0 && <CostLine label="Klima / Lüftung" amount={costs.climate} />}
          {costs.fire    > 0 && <CostLine label="Brandschutz / Alarm" amount={costs.fire} />}
          {costs.solar   > 0 && <CostLine label="Photovoltaik" amount={costs.solar} />}
        </Section>
      )}

      <Section title="Montage & Transport" color="bg-emerald-400" total={costs.assembly + costs.transport}>
        <CostLine label="Montage" amount={costs.assembly} sub={`${costs.totalHours} Std. × ${ASSEMBLY_RATE} €/h`} />
        <CostLine label="Transport" amount={costs.transport} sub={`${config.container_size} Modul`} />
      </Section>

      {/* Total */}
      <div className="mt-3 pt-3 border-t border-amber-500/30 space-y-1.5">
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span>Zwischensumme</span>
          <span className="font-mono">{fmt(costs.subtotal)}</span>
        </div>
        <div className="flex justify-between items-center text-xs text-slate-500">
          <span>Reserve (7 %)</span>
          <span className="font-mono">{fmt(costs.reserve)}</span>
        </div>
        <div className="flex justify-between items-center pt-1">
          <span className="text-sm font-semibold text-slate-100">Gesamtpreis</span>
          <span className="text-xl font-bold text-amber-400 font-mono">{fmt(costs.total)}</span>
        </div>
      </div>
    </div>
  );
}