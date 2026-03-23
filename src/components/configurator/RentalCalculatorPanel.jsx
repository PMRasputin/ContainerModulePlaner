import React, { useState, useMemo } from "react";
import { ChevronDown, ChevronUp, Calculator, TrendingUp, Euro, Info } from "lucide-react";
import { Slider } from "@/components/ui/slider";

// ── Annuitätenformel ───────────────────────────────────────────────────────────
// Monatliche Rate = K₀ × (i × (1+i)^n) / ((1+i)^n - 1)
// + Wartung/Verwaltung + gewünschter Gewinnaufschlag
function calcMonthlyRate({ totalCost, amortYears, interestPct, yieldPct, maintenancePct }) {
  const K = totalCost;
  const n = amortYears * 12;         // Monate
  const i = (interestPct / 100) / 12; // monatlicher Zinssatz

  // Annuitäts-Rate (Kapitalrückzahlung + Zinsen)
  let annuity;
  if (i === 0) {
    annuity = K / n;
  } else {
    annuity = K * (i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1);
  }

  // Monatliche Wartung / Verwaltung
  const maintenance = (K * (maintenancePct / 100)) / 12;

  // Gewinnaufschlag auf Annuität
  const profit = annuity * (yieldPct / 100);

  const total = annuity + maintenance + profit;

  // Brutto (19% MwSt)
  const totalGross = total * 1.19;

  return { annuity, maintenance, profit, total, totalGross };
}

function fmt(n) { return n.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 0 }); }
function fmtDec(n) { return n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

function SliderRow({ label, value, min, max, step, unit, onChange, color }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-400">{label}</span>
        <span className="text-[11px] font-mono font-semibold" style={{ color: color || "#94a3b8" }}>
          {value}{unit}
        </span>
      </div>
      <Slider
        min={min} max={max} step={step}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
        className="w-full"
      />
    </div>
  );
}

function BreakdownRow({ label, value, sub, color }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-800/50 last:border-0">
      <div>
        <p className="text-[11px] text-slate-400">{label}</p>
        {sub && <p className="text-[10px] text-slate-600">{sub}</p>}
      </div>
      <span className="text-[11px] font-mono font-semibold" style={{ color: color || "#94a3b8" }}>
        {fmtDec(value)} €/Monat
      </span>
    </div>
  );
}

export default function RentalCalculatorPanel({ costs }) {
  const [expanded, setExpanded] = useState(false);
  const [amortYears, setAmortYears]       = useState(7);
  const [interestPct, setInterestPct]     = useState(4.5);
  const [yieldPct, setYieldPct]           = useState(15);
  const [maintenancePct, setMaintenancePct] = useState(2);

  const totalCost = costs?.total || 0;

  const result = useMemo(() => calcMonthlyRate({
    totalCost, amortYears, interestPct, yieldPct, maintenancePct,
  }), [totalCost, amortYears, interestPct, yieldPct, maintenancePct]);

  // Gesamtrückfluss über Laufzeit
  const totalReturn = result.total * amortYears * 12;
  const roi = totalCost > 0 ? ((totalReturn - totalCost) / totalCost) * 100 : 0;

  if (totalCost === 0) return null;

  return (
    <div className="border border-slate-700/50 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-900/80 hover:bg-slate-800/60 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-violet-400" />
          <span className="text-xs font-semibold text-slate-300">Miete &amp; Renditerechner</span>
          {totalCost > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-violet-500/15 text-violet-300">
              {fmtDec(result.total)} €/Monat netto
            </span>
          )}
        </div>
        {expanded
          ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
          : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
      </button>

      {expanded && (
        <div className="bg-slate-900/60 px-3.5 py-3 space-y-4">

          {/* Investitionsbasis */}
          <div className="bg-slate-800/40 rounded-lg px-3 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Euro className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] text-slate-400">Gesamtinvestition (Basis)</span>
            </div>
            <span className="text-sm font-bold font-mono text-amber-400">{fmt(totalCost)} €</span>
          </div>

          {/* Parameter-Slider */}
          <div className="space-y-3">
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Parameter</p>
            <SliderRow
              label="Amortisationsdauer" value={amortYears}
              min={1} max={20} step={1} unit=" Jahre"
              onChange={setAmortYears} color="#a78bfa"
            />
            <SliderRow
              label="Kalkulationszins" value={interestPct}
              min={0} max={12} step={0.5} unit=" %"
              onChange={setInterestPct} color="#60a5fa"
            />
            <SliderRow
              label="Zielrendite (Aufschlag)" value={yieldPct}
              min={0} max={50} step={1} unit=" %"
              onChange={setYieldPct} color="#34d399"
            />
            <SliderRow
              label="Wartung & Verwaltung" value={maintenancePct}
              min={0} max={10} step={0.5} unit=" %/a"
              onChange={setMaintenancePct} color="#fb923c"
            />
          </div>

          <div className="border-t border-slate-800/60" />

          {/* Monatliche Miete Aufschlüsselung */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp className="w-3.5 h-3.5 text-violet-400" />
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Monatliche Miete</p>
            </div>

            <div className="bg-slate-800/30 rounded-lg px-3 py-1 mb-3">
              <BreakdownRow
                label="Annuität (Kapital + Zinsen)"
                sub={`${interestPct} % p.a., ${amortYears} Jahre`}
                value={result.annuity} color="#a78bfa"
              />
              <BreakdownRow
                label="Wartung & Verwaltung"
                sub={`${maintenancePct} % p.a. auf Investition`}
                value={result.maintenance} color="#fb923c"
              />
              <BreakdownRow
                label="Gewinnaufschlag"
                sub={`${yieldPct} % auf Annuität`}
                value={result.profit} color="#34d399"
              />
            </div>

            {/* Ergebnis-Karte */}
            <div className="rounded-xl border border-violet-500/30 bg-violet-500/8 px-4 py-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300 font-semibold">Netto-Miete</span>
                <span className="text-xl font-black font-mono text-violet-300">{fmtDec(result.total)} €</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Brutto (inkl. 19 % MwSt)</span>
                <span className="font-mono font-semibold text-slate-300">{fmtDec(result.totalGross)} €</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Jährlich (netto)</span>
                <span className="font-mono font-semibold text-slate-400">{fmt(result.total * 12)} €</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800/60" />

          {/* ROI Übersicht */}
          <div>
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Gesamtrendite über Laufzeit</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Einnahmen", value: fmt(totalReturn) + " €", color: "#34d399" },
                { label: "Gewinn",    value: fmt(totalReturn - totalCost) + " €", color: "#a78bfa" },
                { label: "ROI",       value: fmt(roi) + " %", color: roi >= 0 ? "#34d399" : "#f87171" },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-slate-800/40 rounded-lg px-2 py-2 text-center">
                  <p className="text-[9px] text-slate-500 uppercase tracking-wider mb-0.5">{label}</p>
                  <p className="text-xs font-bold font-mono" style={{ color }}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Hinweis */}
          <div className="flex items-start gap-2 text-[10px] text-slate-600 bg-slate-800/20 rounded-lg px-3 py-2">
            <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-600" />
            <span>
              Annuitätenrechnung nach DIN 276. Kalkulationsbasis: Gesamtinvestitionskosten (Material + Arbeit + Transport + Reserve).
              Wartung &amp; Verwaltung als jährlicher Prozentsatz. Alle Angaben ohne Gewähr – zzgl. MwSt.
            </span>
          </div>

        </div>
      )}
    </div>
  );
}