import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowLeftRight, TrendingDown, TrendingUp } from "lucide-react";
import ContainerPreview from "@/components/configurator/ContainerPreview";
import CostBreakdown from "@/components/configurator/CostBreakdown";
import { calculateCosts, DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";
import { useAdminData } from "@/hooks/useAdminData";

const LABELS = {
  container_size: "Containergröße",
  usage_type: "Nutzungstyp",
  doors_count: "Türen",
  windows_count: "Fenster",
  inner_walls_count: "Innenwände",
  wall_material: "Wandmaterial",
  insulation: "Dämmung",
  floor_material: "Bodenmaterial",
  roof_type: "Dach",
  has_electrics: "Elektrik",
  has_climate: "Klimaanlage",
  has_plumbing: "Sanitär",
  has_fire_protection: "Brandschutz",
  has_alarm: "Alarmanlage",
  has_solar: "Solaranlage",
};

const DISPLAY = {
  "10ft":"10ft","20ft":"20ft","40ft":"40ft","sonder":"Sondergröße",
  buero:"Büro",lager:"Lager",wohnen:"Wohnen",sanitaer:"Sanitär",technik:"Technik",
  standard_stahl:"Standard Stahl",sandwich_panel:"Sandwich-Paneel",holzverkleidung:"Holzverkleidung",gipskarton:"Gipskarton",
  keine:"Keine",standard_mineralwolle:"Mineralwolle",premium_pu_schaum:"PU-Schaum",oeko_hanf:"Hanf",
  standard_sperrholz:"Sperrholz",vinyl:"Vinyl",epoxidharz:"Epoxidharz",fliesen:"Fliesen",
  standard_flachdach:"Flachdach",pultdach:"Pultdach",satteldach:"Satteldach",begruenung:"Begrünung",
};

function formatVal(val) {
  if (typeof val === "boolean") return val ? "✓ Ja" : "✗ Nein";
  return DISPLAY[val] !== undefined ? DISPLAY[val] : String(val ?? "—");
}

function DiffBadge({ left, right }) {
  if (left === right) return null;
  const lNum = parseFloat(left);
  const rNum = parseFloat(right);
  if (!isNaN(lNum) && !isNaN(rNum)) {
    const diff = rNum - lNum;
    if (diff === 0) return null;
    return diff > 0
      ? <TrendingUp className="w-3 h-3 text-red-400 inline ml-1" />
      : <TrendingDown className="w-3 h-3 text-emerald-400 inline ml-1" />;
  }
  return null;
}

function CompareColumn({ project, projects, onSelect, side, adminSettings, isLoading }) {
  // Use stored costs if available, otherwise recalculate
  const costs = useMemo(() => {
    if (!project) return null;
    
    // If project has all cost fields stored and they're not zero, use them
    if (project.total_cost && project.material_cost && project.labor_cost) {
      return {
        material: project.material_cost,
        labor: project.labor_cost,
        transport: project.transport_cost || 0,
        reserve: project.reserve_cost || 0,
        total: project.total_cost,
      };
    }
    
    // Otherwise recalculate from config
    const settings = { ...DEFAULT_SETTINGS, ...adminSettings };
    const calculated = calculateCosts(project, settings);
    return {
      material: calculated.material,
      labor: calculated.labor,
      transport: calculated.transport,
      reserve: calculated.reserve,
      total: calculated.total,
    };
  }, [project, adminSettings]);

  return (
    <div className="space-y-4">
      <Select value={project?.id || ""} onValueChange={onSelect}>
        <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-300 h-10">
          <SelectValue placeholder={`Variante ${side} wählen`} />
        </SelectTrigger>
        <SelectContent className="bg-slate-800 border-slate-600">
          {projects.map((p) => (
            <SelectItem key={p.id} value={p.id} className="text-slate-200 focus:bg-amber-400/20">
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {project ? (
        <>
          <ContainerPreview config={project} />
          {isLoading ? (
            <div className="h-40 bg-slate-900/50 rounded-2xl border border-slate-700/50 flex items-center justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
            </div>
          ) : (
            costs && <CostBreakdown costs={costs} />
          )}
        </>
      ) : (
        <div className="h-64 bg-slate-900/50 rounded-2xl border border-slate-700/50 flex items-center justify-center">
          <p className="text-slate-500 text-sm">Projekt auswählen</p>
        </div>
      )}
    </div>
  );
}

export default function Compare() {
  const [leftId, setLeftId] = useState(null);
  const [rightId, setRightId] = useState(null);
  const adminData = useAdminData();

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => base44.entities.ContainerProject.list("-created_date"),
  });

  const left = projects.find((p) => p.id === leftId);
  const right = projects.find((p) => p.id === rightId);

  // Calculate costs with fallback to recalculation
  const leftCosts = useMemo(() => {
    if (!left) return null;
    const settings = { ...DEFAULT_SETTINGS, ...adminData.settings };
    if (left.total_cost && left.material_cost && left.labor_cost) {
      return {
        material: left.material_cost,
        labor: left.labor_cost,
        transport: left.transport_cost || 0,
        reserve: left.reserve_cost || 0,
        total: left.total_cost,
      };
    }
    const calc = calculateCosts(left, settings);
    return {
      material: calc.material,
      labor: calc.labor,
      transport: calc.transport,
      reserve: calc.reserve,
      total: calc.total,
    };
  }, [left, adminData.settings]);

  const rightCosts = useMemo(() => {
    if (!right) return null;
    const settings = { ...DEFAULT_SETTINGS, ...adminData.settings };
    if (right.total_cost && right.material_cost && right.labor_cost) {
      return {
        material: right.material_cost,
        labor: right.labor_cost,
        transport: right.transport_cost || 0,
        reserve: right.reserve_cost || 0,
        total: right.total_cost,
      };
    }
    const calc = calculateCosts(right, settings);
    return {
      material: calc.material,
      labor: calc.labor,
      transport: calc.transport,
      reserve: calc.reserve,
      total: calc.total,
    };
  }, [right, adminData.settings]);

  const costDiff = leftCosts && rightCosts ? rightCosts.total - leftCosts.total : null;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Varianten <span className="text-amber-400">vergleichen</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">Stellen Sie zwei Konfigurationen gegenüber</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          </div>
        ) : projects.length < 2 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <ArrowLeftRight className="w-10 h-10 text-slate-600 mb-4" />
            <p className="text-slate-400">Sie benötigen mindestens 2 gespeicherte Projekte zum Vergleichen.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <CompareColumn project={left} projects={projects} onSelect={setLeftId} side="A" adminSettings={adminData.settings} isLoading={adminData.isLoading} />
              <CompareColumn project={right} projects={projects} onSelect={setRightId} side="B" adminSettings={adminData.settings} isLoading={adminData.isLoading} />
            </div>

            {left && right && (
              <div className="space-y-4">
                {/* Cost diff summary */}
                {costDiff !== null && costDiff !== 0 && (
                  <div className={`rounded-xl border p-4 flex items-center gap-3 ${
                    costDiff > 0 ? "border-red-500/30 bg-red-500/5" : "border-emerald-500/30 bg-emerald-500/5"
                  }`}>
                    {costDiff > 0
                      ? <TrendingUp className="w-5 h-5 text-red-400 shrink-0" />
                      : <TrendingDown className="w-5 h-5 text-emerald-400 shrink-0" />}
                    <span className="text-sm text-slate-300">
                      Variante B ist{" "}
                      <span className={`font-bold font-mono ${costDiff > 0 ? "text-red-400" : "text-emerald-400"}`}>
                        {Math.abs(costDiff).toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
                      </span>{" "}
                      {costDiff > 0 ? "teurer" : "günstiger"} als Variante A
                    </span>
                  </div>
                )}

                {/* Detailed comparison table */}
                <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 overflow-hidden">
                  <div className="grid grid-cols-3 bg-slate-800/50 py-2.5 px-4">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Eigenschaft</span>
                    <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider text-center truncate">{left.name}</span>
                    <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider text-center truncate">{right.name}</span>
                  </div>
                  {Object.entries(LABELS).map(([key]) => {
                    const lVal = formatVal(left[key]);
                    const rVal = formatVal(right[key]);
                    const isDiff = lVal !== rVal;
                    return (
                      <div key={key} className={`grid grid-cols-3 py-2.5 px-4 border-t border-slate-700/30 ${isDiff ? "bg-amber-400/5" : ""}`}>
                        <span className="text-sm text-slate-400">{LABELS[key]}</span>
                        <span className={`text-sm text-center font-medium ${isDiff ? "text-amber-300" : "text-slate-200"}`}>{lVal}</span>
                        <span className={`text-sm text-center font-medium ${isDiff ? "text-sky-300" : "text-slate-200"}`}>
                          {rVal}
                          <DiffBadge left={left[key]} right={right[key]} />
                        </span>
                      </div>
                    );
                  })}

                  {/* Cost rows */}
                  {[
                     ["Materialkosten", "material"],
                     ["Arbeitskosten", "labor"],
                     ["Transportkosten", "transport"],
                     ["Reserve", "reserve"],
                   ].map(([label, key]) => (
                     <div key={key} className="grid grid-cols-3 py-2.5 px-4 border-t border-slate-700/30">
                       <span className="text-sm text-slate-400">{label}</span>
                       <span className="text-sm text-center font-mono text-slate-200">{(leftCosts?.[key]||0).toLocaleString("de-DE",{style:"currency",currency:"EUR"})}</span>
                       <span className="text-sm text-center font-mono text-slate-200">{(rightCosts?.[key]||0).toLocaleString("de-DE",{style:"currency",currency:"EUR"})}</span>
                     </div>
                   ))}

                   <div className="grid grid-cols-3 py-3 px-4 border-t border-amber-500/30 bg-amber-400/5">
                     <span className="text-sm font-semibold text-slate-200">Gesamtkosten</span>
                     <span className="text-center font-bold text-amber-400 font-mono">
                       {(leftCosts?.total || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
                     </span>
                     <span className="text-center font-bold text-sky-400 font-mono">
                       {(rightCosts?.total || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
                     </span>
                   </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}