import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, CheckCircle2, XCircle, Save, Loader2, RefreshCw, PackageSearch } from "lucide-react";
import { toast } from "sonner";
import { getContainerArea } from "@/components/configurator/costCalculator";

const CAT_LABELS = {
  wand: "Wand", boden: "Boden", daemmung: "Dämmung", dach: "Dach",
  tuer: "Tür", fenster: "Fenster", sonstiges: "Sonstiges",
};
const UNIT_LABELS = { m2: "m²", stueck: "Stück", pauschal: "Stk." };

const DEFAULT_STOCK = [
  { material_key: "sandwich_panel",        material_name: "Sandwich-Paneel",        category: "wand",     unit: "m2",      stock_quantity: 500, min_threshold: 50 },
  { material_key: "holzverkleidung",       material_name: "Holzverkleidung",        category: "wand",     unit: "m2",      stock_quantity: 300, min_threshold: 30 },
  { material_key: "gipskarton",            material_name: "Gipskarton",             category: "wand",     unit: "m2",      stock_quantity: 400, min_threshold: 40 },
  { material_key: "standard_mineralwolle",material_name: "Mineralwolle",            category: "daemmung", unit: "m2",      stock_quantity: 600, min_threshold: 60 },
  { material_key: "premium_pu_schaum",     material_name: "PU-Schaum Dämmung",      category: "daemmung", unit: "m2",      stock_quantity: 400, min_threshold: 40 },
  { material_key: "oeko_hanf",             material_name: "Hanf-Dämmung",           category: "daemmung", unit: "m2",      stock_quantity: 200, min_threshold: 20 },
  { material_key: "vinyl",                 material_name: "Vinyl-Boden",            category: "boden",    unit: "m2",      stock_quantity: 350, min_threshold: 35 },
  { material_key: "epoxidharz",            material_name: "Epoxidharz-Boden",       category: "boden",    unit: "m2",      stock_quantity: 250, min_threshold: 25 },
  { material_key: "fliesen",               material_name: "Bodenfliesen",           category: "boden",    unit: "m2",      stock_quantity: 300, min_threshold: 30 },
  { material_key: "tuer",                  material_name: "Container-Tür",          category: "tuer",     unit: "stueck",  stock_quantity: 20,  min_threshold: 3  },
  { material_key: "fenster",               material_name: "Container-Fenster",      category: "fenster",  unit: "stueck",  stock_quantity: 30,  min_threshold: 5  },
  { material_key: "pultdach",              material_name: "Pultdach-Konstruktion",  category: "dach",     unit: "pauschal",stock_quantity: 10,  min_threshold: 2  },
  { material_key: "satteldach",            material_name: "Satteldach-Konstruktion",category: "dach",     unit: "pauschal",stock_quantity: 8,   min_threshold: 2  },
  { material_key: "begruenung",            material_name: "Dachbegrünung",          category: "dach",     unit: "pauschal",stock_quantity: 5,   min_threshold: 1  },
];

// Compute total material demand from all non-completed projects
function computeDemand(projects) {
  const demand = {};
  const add = (key, qty) => { demand[key] = (demand[key] || 0) + qty; };

  for (const p of (projects || [])) {
    if (p.status === "abgeschlossen") continue;
    const { floor, wall } = getContainerArea(p);
    if (p.wall_material && p.wall_material !== "standard_stahl") add(p.wall_material, wall);
    if (p.insulation && p.insulation !== "keine")               add(p.insulation, floor + wall);
    if (p.floor_material && p.floor_material !== "standard_sperrholz") add(p.floor_material, floor);
    if (p.roof_type && p.roof_type !== "standard_flachdach")    add(p.roof_type, 1);
    if ((p.doors_count || 0) > 0)   add("tuer",   p.doors_count);
    if ((p.windows_count || 0) > 0) add("fenster", p.windows_count);
  }
  return demand;
}

function getStatus(stock, demand, threshold) {
  const remaining = stock - demand;
  if (demand > 0 && stock < demand)
    return { level: "critical", color: "text-red-400",    border: "border-red-500/30",    bg: "bg-red-500/5",    icon: XCircle,       label: "Kritisch" };
  if (remaining < threshold)
    return { level: "warning",  color: "text-amber-400",  border: "border-amber-500/30",  bg: "bg-amber-500/5",  icon: AlertTriangle, label: "Warnung"  };
  return   { level: "ok",       color: "text-emerald-400",border: "border-slate-700/40",  bg: "bg-transparent",  icon: CheckCircle2,  label: "OK"       };
}

function InventoryRow({ item, demandQty, onUpdate }) {
  const [stock,     setStock]     = useState(item.stock_quantity  ?? 0);
  const [threshold, setThreshold] = useState(item.min_threshold   ?? 0);
  const [dirty, setDirty] = useState(false);

  const d        = Math.ceil(demandQty || 0);
  const remaining = stock - d;
  const status   = getStatus(stock, d, threshold);
  const Icon     = status.icon;
  const unit     = UNIT_LABELS[item.unit] || item.unit;

  return (
    <div className={`grid grid-cols-[auto_1fr_auto] md:grid-cols-[auto_1fr_80px_100px_100px_80px_auto] items-center gap-3 px-4 py-3 rounded-xl border mb-2 transition-all ${status.bg} ${status.border}`}>
      {/* Status icon */}
      <Icon className={`w-4 h-4 shrink-0 ${status.color}`} />

      {/* Name */}
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-slate-200">{item.material_name}</span>
          <span className="text-xs px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{CAT_LABELS[item.category]}</span>
        </div>
      </div>

      {/* Mobile: save only */}
      <div className="flex items-center gap-2 md:hidden">
        <Button size="sm" disabled={!dirty}
          onClick={() => { onUpdate(item.id, { stock_quantity: stock, min_threshold: threshold }); setDirty(false); }}
          className="h-8 px-2 bg-amber-500 hover:bg-amber-600 text-slate-900 disabled:opacity-20">
          <Save className="w-3 h-3" />
        </Button>
      </div>

      {/* Demand */}
      <div className="hidden md:block text-center">
        <p className="text-xs text-slate-500 mb-0.5">Bedarf</p>
        <p className={`text-sm font-mono font-semibold ${d > 0 ? "text-slate-300" : "text-slate-600"}`}>
          {d > 0 ? `${d} ${unit}` : "–"}
        </p>
      </div>

      {/* Stock */}
      <div className="hidden md:block text-center">
        <p className="text-xs text-slate-500 mb-0.5">Bestand</p>
        <Input type="number" value={stock}
          onChange={(e) => { setStock(parseFloat(e.target.value) || 0); setDirty(true); }}
          className="w-full h-8 text-sm text-center bg-slate-800 border-slate-600 text-white font-mono" />
      </div>

      {/* Threshold */}
      <div className="hidden md:block text-center">
        <p className="text-xs text-slate-500 mb-0.5">Warnschwelle</p>
        <Input type="number" value={threshold}
          onChange={(e) => { setThreshold(parseFloat(e.target.value) || 0); setDirty(true); }}
          className="w-full h-8 text-sm text-center bg-slate-800 border-slate-600 text-white font-mono" />
      </div>

      {/* Remaining */}
      <div className="hidden md:block text-center">
        <p className="text-xs text-slate-500 mb-0.5">Verbleibend</p>
        <p className={`text-sm font-mono font-bold ${remaining < 0 ? "text-red-400" : remaining < threshold ? "text-amber-400" : "text-emerald-400"}`}>
          {remaining >= 0 ? `+${Math.ceil(remaining)}` : Math.ceil(remaining)}
        </p>
      </div>

      {/* Save */}
      <div className="hidden md:block">
        <Button size="sm" disabled={!dirty}
          onClick={() => { onUpdate(item.id, { stock_quantity: stock, min_threshold: threshold }); setDirty(false); }}
          className="h-8 px-3 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold disabled:opacity-20">
          <Save className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

export default function InventoryTab() {
  const queryClient = useQueryClient();

  const { data: inventory = [], isLoading: loadingInv } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => base44.entities.Inventory.list(),
  });

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ["projects"],
    queryFn: () => base44.entities.ContainerProject.list(),
  });

  const updateItem = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Inventory.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["inventory"] }); toast.success("Bestand aktualisiert"); },
  });

  const seedInventory = useMutation({
    mutationFn: () => base44.entities.Inventory.bulkCreate(DEFAULT_STOCK),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["inventory"] }); toast.success("Standardbestand angelegt"); },
  });

  const demand  = computeDemand(projects);
  const loading = loadingInv || loadingProjects;

  const activeProjects = projects.filter(p => p.status !== "abgeschlossen").length;
  const criticalItems  = inventory.filter(item => getStatus(item.stock_quantity, Math.ceil(demand[item.material_key] || 0), item.min_threshold).level === "critical");
  const warningItems   = inventory.filter(item => getStatus(item.stock_quantity, Math.ceil(demand[item.material_key] || 0), item.min_threshold).level === "warning");

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-amber-400" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Materialarten",      value: inventory.length,      color: "text-slate-200" },
          { label: "Aktive Projekte",    value: activeProjects,         color: "text-blue-400"  },
          { label: "Warnungen",          value: warningItems.length,    color: "text-amber-400" },
          { label: "Kritisch",           value: criticalItems.length,   color: criticalItems.length > 0 ? "text-red-400" : "text-emerald-400" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-slate-900/60 rounded-xl border border-slate-700/50 p-4 text-center">
            <p className={`text-2xl font-bold font-mono ${color}`}>{value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Warnings summary */}
      {criticalItems.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-300">Kritischer Bestandsmangel</p>
            <p className="text-xs text-red-400/80 mt-0.5">
              {criticalItems.map(i => i.material_name).join(", ")} — Lagerbestand reicht nicht für geplante Projekte aus.
            </p>
          </div>
        </div>
      )}
      {warningItems.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-300">Bestand unter Warnschwelle</p>
            <p className="text-xs text-amber-400/80 mt-0.5">
              {warningItems.map(i => i.material_name).join(", ")} — Nachbestellung empfohlen.
            </p>
          </div>
        </div>
      )}

      {/* Table header */}
      {inventory.length > 0 && (
        <div className="hidden md:grid grid-cols-[20px_1fr_80px_100px_100px_80px_44px] gap-3 px-4 py-2">
          {["", "Material", "Bedarf", "Bestand", "Warnschwelle", "Verbleibend", ""].map((h, i) => (
            <p key={i} className="text-xs font-semibold text-slate-500 uppercase tracking-wider text-center first:text-left">{h}</p>
          ))}
        </div>
      )}

      {/* Inventory rows */}
      {inventory.length === 0 ? (
        <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-12 text-center">
          <PackageSearch className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 font-medium mb-1">Kein Bestand hinterlegt</p>
          <p className="text-slate-600 text-sm mb-4">Legen Sie Standardmaterialien an, um den Bestand zu verwalten.</p>
          <Button
            onClick={() => seedInventory.mutate()}
            disabled={seedInventory.isPending}
            className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
          >
            {seedInventory.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Standardbestand anlegen
          </Button>
        </div>
      ) : (
        <div>
          {inventory.map((item) => (
            <InventoryRow
              key={item.id}
              item={item}
              demandQty={demand[item.material_key] || 0}
              onUpdate={(id, data) => updateItem.mutate({ id, data })}
            />
          ))}
        </div>
      )}
    </div>
  );
}