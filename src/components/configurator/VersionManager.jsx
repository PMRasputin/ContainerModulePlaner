import React, { useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  History, Save, RotateCcw, Trash2, ChevronDown, ChevronUp,
  GitBranch, Check, AlertTriangle, Plus, Eye, EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { calculateCosts, DEFAULT_SETTINGS } from "@/components/configurator/costCalculator";

const WALL_LABELS   = { standard_stahl: "Stahl", sandwich_panel: "Sandwich", holzverkleidung: "Holz", gipskarton: "GK" };
const INSUL_LABELS  = { keine: "Keine", standard_mineralwolle: "Mineral", premium_pu_schaum: "PU", oeko_hanf: "Hanf" };
const SIZE_LABELS   = { "10ft": "10 ft", "20ft": "20 ft", "40ft": "40 ft", sonder: "Sonder" };
const USAGE_LABELS  = { buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik" };

function fmt(n) {
  return n?.toLocaleString("de-DE", { maximumFractionDigits: 0 }) ?? "—";
}

function ConfigDiffBadge({ a, b, field, labels }) {
  const va = labels ? (labels[a[field]] ?? a[field]) : a[field];
  const vb = labels ? (labels[b[field]] ?? b[field]) : b[field];
  if (va === vb) return null;
  return (
    <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/25 rounded px-1.5 py-0.5">
      {field}: {String(va)} → {String(vb)}
    </span>
  );
}

function VersionRow({ version, isCurrent, onRestore, onDelete, compareMode, onToggleCompare, selectedForCompare }) {
  const [showDetails, setShowDetails] = useState(false);
  const cfg = JSON.parse(version.config_json || "{}");
  const isSelected = selectedForCompare?.includes(version.id);

  return (
    <div className={`rounded-lg border transition-all ${
      isCurrent
        ? "border-violet-500/40 bg-violet-500/8"
        : isSelected
          ? "border-amber-500/40 bg-amber-500/8"
          : "border-slate-700/40 bg-slate-800/20"
    }`}>
      <div className="flex items-center gap-2 px-3 py-2.5">
        {/* Compare checkbox */}
        {compareMode && (
          <button
            onClick={() => onToggleCompare(version.id)}
            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
              isSelected ? "bg-amber-500 border-amber-500" : "border-slate-600"
            }`}
          >
            {isSelected && <Check className="w-2.5 h-2.5 text-slate-900" />}
          </button>
        )}

        {/* Version info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-semibold text-slate-200 truncate">{version.version_name}</span>
            <span className="text-[9px] text-slate-600 font-mono">v{version.version_number}</span>
            {isCurrent && (
              <span className="text-[9px] bg-violet-500/20 text-violet-300 border border-violet-500/30 rounded px-1">
                aktiv
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-[10px] text-slate-500 font-mono">{fmt(version.total_cost)} €</span>
            <span className="text-[10px] text-slate-600">{SIZE_LABELS[cfg.container_size]} · {USAGE_LABELS[cfg.usage_type]}</span>
            {version.notes && (
              <span className="text-[10px] text-slate-600 italic truncate max-w-[100px]">{version.notes}</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setShowDetails(v => !v)}
            className="text-slate-500 hover:text-slate-300 p-1 rounded transition-colors"
            title="Details"
          >
            {showDetails ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          {!isCurrent && (
            <button
              onClick={() => onRestore(version)}
              className="text-sky-400 hover:text-sky-300 p-1 rounded transition-colors"
              title="Wiederherstellen"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => onDelete(version.id)}
            className="text-slate-600 hover:text-rose-400 p-1 rounded transition-colors"
            title="Löschen"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Detail chips */}
      {showDetails && (
        <div className="px-3 pb-2.5 flex flex-wrap gap-1">
          {[
            { label: "Wand", val: WALL_LABELS[cfg.wall_material] },
            { label: "Dämmung", val: INSUL_LABELS[cfg.insulation] },
            { label: "Türen", val: cfg.doors_count },
            { label: "Fenster", val: cfg.windows_count },
            { label: "Innen", val: cfg.inner_walls_count + " Wände" },
          ].map(({ label, val }) => (
            <span key={label} className="text-[10px] bg-slate-800 border border-slate-700/50 rounded px-1.5 py-0.5 text-slate-400">
              {label}: <span className="text-slate-300">{val}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Compare view ──────────────────────────────────────────────────────────────
function CompareView({ versions, ids }) {
  const [a, b] = ids.map(id => versions.find(v => v.id === id)).filter(Boolean);
  if (!a || !b) return (
    <p className="text-[11px] text-slate-500 text-center py-3">Wähle genau 2 Versionen zum Vergleichen</p>
  );

  const cfgA = JSON.parse(a.config_json || "{}");
  const cfgB = JSON.parse(b.config_json || "{}");
  const fields = [
    { field: "container_size", label: "Größe", labels: SIZE_LABELS },
    { field: "usage_type",     label: "Nutzung", labels: USAGE_LABELS },
    { field: "wall_material",  label: "Wand", labels: WALL_LABELS },
    { field: "insulation",     label: "Dämmung", labels: INSUL_LABELS },
    { field: "doors_count",    label: "Türen" },
    { field: "windows_count",  label: "Fenster" },
    { field: "inner_walls_count", label: "Innenwände" },
    { field: "roof_type",      label: "Dach" },
  ];

  return (
    <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 overflow-hidden">
      {/* Header row */}
      <div className="grid grid-cols-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider bg-slate-800/40 px-3 py-1.5">
        <span>Eigenschaft</span>
        <span className="text-center text-violet-300">{a.version_name}</span>
        <span className="text-center text-amber-300">{b.version_name}</span>
      </div>
      {/* Cost row */}
      <div className="grid grid-cols-3 items-center px-3 py-1.5 border-b border-slate-800/50 bg-amber-500/5">
        <span className="text-[11px] text-slate-400 font-semibold">Kosten</span>
        <span className="text-center text-[11px] font-mono text-violet-300">{fmt(a.total_cost)} €</span>
        <span className="text-center text-[11px] font-mono text-amber-300">{fmt(b.total_cost)} €</span>
      </div>
      <div className="px-3 py-1 text-right text-[10px] text-slate-500 bg-amber-500/5">
        Differenz: <span className={`font-mono font-semibold ${b.total_cost > a.total_cost ? "text-red-400" : "text-emerald-400"}`}>
          {b.total_cost > a.total_cost ? "+" : ""}{fmt(b.total_cost - a.total_cost)} €
        </span>
      </div>
      {/* Config rows */}
      {fields.map(({ field, label, labels }) => {
        const va = labels ? (labels[cfgA[field]] ?? cfgA[field]) : cfgA[field];
        const vb = labels ? (labels[cfgB[field]] ?? cfgB[field]) : cfgB[field];
        const changed = String(va) !== String(vb);
        return (
          <div key={field} className={`grid grid-cols-3 items-center px-3 py-1.5 border-b border-slate-800/30 last:border-0 ${changed ? "bg-amber-500/5" : ""}`}>
            <span className="text-[10px] text-slate-500">{label}</span>
            <span className={`text-center text-[10px] font-mono ${changed ? "text-violet-300" : "text-slate-400"}`}>{String(va ?? "—")}</span>
            <span className={`text-center text-[10px] font-mono ${changed ? "text-amber-300 font-semibold" : "text-slate-400"}`}>{String(vb ?? "—")}</span>
          </div>
        );
      })}
    </div>
  );
}

// ══ Main component ════════════════════════════════════════════════════════════
export default function VersionManager({ config, elements, costs, onRestore, projectId = "local" }) {
  const [expanded, setExpanded] = useState(false);
  const [versionName, setVersionName] = useState("");
  const [versionNote, setVersionNote] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState([]);

  const qc = useQueryClient();
  const queryKey = ["config-versions", projectId];

  const { data: versions = [] } = useQuery({
    queryKey,
    queryFn: () => base44.entities.ConfigVersion.filter({ project_id: projectId }, "-version_number", 50),
    enabled: expanded,
  });

  const saveMutation = useMutation({
    mutationFn: (data) => base44.entities.ConfigVersion.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey }); toast.success("Version gespeichert"); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.ConfigVersion.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });

  const nextNumber = (versions.length > 0 ? Math.max(...versions.map(v => v.version_number || 0)) : 0) + 1;

  const handleSave = useCallback(() => {
    if (!versionName.trim()) return;
    saveMutation.mutate({
      project_id: projectId,
      version_name: versionName.trim(),
      version_number: nextNumber,
      config_json: JSON.stringify(config),
      elements_json: JSON.stringify(elements),
      total_cost: costs?.total || 0,
      notes: versionNote.trim() || undefined,
      is_active: false,
    });
    setVersionName("");
    setVersionNote("");
    setShowSaveForm(false);
  }, [versionName, versionNote, config, elements, costs, projectId, nextNumber, saveMutation]);

  const handleRestore = useCallback((version) => {
    const cfg = JSON.parse(version.config_json || "{}");
    const els = JSON.parse(version.elements_json || "[]");
    onRestore(cfg, els);
    toast.success(`Version "${version.version_name}" wiederhergestellt`);
  }, [onRestore]);

  const toggleCompare = useCallback((id) => {
    setCompareIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }, []);

  return (
    <div className="border border-slate-700/50 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-900/80 hover:bg-slate-800/60 transition-colors"
      >
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-violet-400" />
          <span className="text-xs font-semibold text-slate-300">Versionsmanager</span>
          {versions.length > 0 && (
            <span className="text-[10px] bg-violet-500/15 text-violet-300 border border-violet-500/25 rounded-full px-1.5 py-0.5">
              {versions.length}
            </span>
          )}
        </div>
        {expanded
          ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
          : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
      </button>

      {expanded && (
        <div className="bg-slate-900/60 px-3.5 py-3 space-y-3">

          {/* Action bar */}
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setShowSaveForm(v => !v)}
              className="h-7 text-[11px] bg-violet-600 hover:bg-violet-500 text-white gap-1.5 px-2.5"
            >
              <Plus className="w-3 h-3" />
              Version speichern
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => { setCompareMode(v => !v); setCompareIds([]); }}
              className={`h-7 text-[11px] gap-1.5 px-2.5 border-slate-700 ${
                compareMode ? "bg-amber-500/15 text-amber-300 border-amber-500/30" : "text-slate-400"
              }`}
            >
              <GitBranch className="w-3 h-3" />
              {compareMode ? "Vergleich beenden" : "Vergleichen"}
            </Button>
          </div>

          {/* Save form */}
          {showSaveForm && (
            <div className="bg-slate-800/40 rounded-lg p-3 space-y-2 border border-violet-500/20">
              <p className="text-[10px] font-semibold text-violet-300 uppercase tracking-wider">Neue Version</p>
              <Input
                value={versionName}
                onChange={e => setVersionName(e.target.value)}
                placeholder={`v${nextNumber} – z.B. „Variante Büro gedämmt"`}
                className="h-7 text-xs bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                onKeyDown={e => e.key === "Enter" && handleSave()}
              />
              <Input
                value={versionNote}
                onChange={e => setVersionNote(e.target.value)}
                placeholder="Optionale Notiz..."
                className="h-7 text-xs bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={!versionName.trim() || saveMutation.isPending}
                  className="h-6 text-[11px] bg-violet-600 hover:bg-violet-500 px-3"
                >
                  <Save className="w-3 h-3 mr-1" />
                  Speichern
                </Button>
                <Button
                  size="sm" variant="ghost"
                  onClick={() => setShowSaveForm(false)}
                  className="h-6 text-[11px] text-slate-500 px-2"
                >
                  Abbrechen
                </Button>
              </div>
            </div>
          )}

          {/* Compare hint */}
          {compareMode && (
            <div className="flex items-center gap-2 text-[10px] text-amber-400 bg-amber-500/8 border border-amber-500/20 rounded-lg px-3 py-2">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              {compareIds.length < 2
                ? `Wähle ${2 - compareIds.length} weitere Version${compareIds.length === 0 ? "en" : ""} zum Vergleich`
                : "2 Versionen ausgewählt – Vergleich unten"}
            </div>
          )}

          {/* Version list */}
          {versions.length === 0 ? (
            <p className="text-[11px] text-slate-600 text-center py-4">
              Noch keine Versionen gespeichert.<br />
              <span className="text-slate-700">Klicke „Version speichern" um einen Snapshot anzulegen.</span>
            </p>
          ) : (
            <div className="space-y-1.5">
              {versions.map((v, i) => (
                <VersionRow
                  key={v.id}
                  version={v}
                  isCurrent={i === 0}
                  compareMode={compareMode}
                  selectedForCompare={compareIds}
                  onToggleCompare={toggleCompare}
                  onRestore={handleRestore}
                  onDelete={(id) => deleteMutation.mutate(id)}
                />
              ))}
            </div>
          )}

          {/* Compare table */}
          {compareMode && compareIds.length === 2 && (
            <CompareView versions={versions} ids={compareIds} />
          )}

        </div>
      )}
    </div>
  );
}