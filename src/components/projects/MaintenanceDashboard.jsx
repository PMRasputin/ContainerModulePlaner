import React, { useState } from "react";
import { generateMaintenanceSchedule, getMaintenanceSummary } from "./maintenanceSchedule";
import { AlertTriangle, CheckCircle, Clock, ChevronDown, ChevronUp, Wrench } from "lucide-react";

const STATUS_CONFIG = {
  overdue: {
    label: "Überfällig",
    bg: "bg-red-500/10 border-red-500/30",
    badge: "bg-red-500/20 text-red-300 border border-red-500/30",
    dot: "bg-red-400",
    icon: AlertTriangle,
    iconColor: "text-red-400",
  },
  soon: {
    label: "Bald fällig",
    bg: "bg-amber-500/10 border-amber-500/30",
    badge: "bg-amber-500/20 text-amber-300 border border-amber-500/30",
    dot: "bg-amber-400",
    icon: Clock,
    iconColor: "text-amber-400",
  },
  ok: {
    label: "In Ordnung",
    bg: "bg-slate-800/60 border-slate-700/50",
    badge: "bg-slate-700/60 text-slate-300 border border-slate-600/40",
    dot: "bg-emerald-400",
    icon: CheckCircle,
    iconColor: "text-emerald-400",
  },
};

function MaintenanceItem({ item }) {
  const cfg = STATUS_CONFIG[item.status];
  const Icon = cfg.icon;
  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${cfg.bg}`}>
      <span className="text-xl leading-none mt-0.5">{item.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-white">{item.label}</span>
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${cfg.badge}`}>
            {item.dueDateLabel}
          </span>
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{item.description}</p>
      </div>
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${cfg.iconColor}`} />
    </div>
  );
}

export default function MaintenanceDashboard({ project }) {
  const [expanded, setExpanded] = useState(true);
  const schedule = generateMaintenanceSchedule(project);
  const summary = getMaintenanceSummary(schedule);

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-900/60 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-800/40 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5">
          <Wrench className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-semibold text-white">Wartungsplan</span>
          <div className="flex items-center gap-1.5">
            {summary.overdue > 0 && (
              <span className="text-[10px] font-bold bg-red-500 text-white px-1.5 py-0.5 rounded-full">
                {summary.overdue} überfällig
              </span>
            )}
            {summary.soon > 0 && (
              <span className="text-[10px] font-bold bg-amber-500 text-slate-900 px-1.5 py-0.5 rounded-full">
                {summary.soon} bald fällig
              </span>
            )}
            {summary.overdue === 0 && summary.soon === 0 && (
              <span className="text-[10px] font-semibold text-emerald-400">Alles aktuell</span>
            )}
          </div>
        </div>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-2">
          {schedule.map((item) => (
            <MaintenanceItem key={item.id} item={item} />
          ))}
          {schedule.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-4">Keine Komponenten mit Wartungsbedarf.</p>
          )}
        </div>
      )}
    </div>
  );
}