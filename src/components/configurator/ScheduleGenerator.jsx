import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { 
  Calendar, Loader2, ChevronDown, ChevronRight, Users, Clock, 
  AlertTriangle, CheckCircle2, Zap, Flag, ClipboardList, Timer
} from "lucide-react";
import AssemblyTimeTable from "@/components/configurator/AssemblyTimeTable";

const CATEGORY_CONFIG = {
  vorbereitung: { label: "Vorbereitung",  color: "bg-slate-500/20 border-slate-500/40 text-slate-300",  dot: "bg-slate-400" },
  rohbau:       { label: "Rohbau",        color: "bg-amber-500/20 border-amber-500/40 text-amber-300",   dot: "bg-amber-400" },
  haustechnik:  { label: "Haustechnik",   color: "bg-blue-500/20 border-blue-500/40 text-blue-300",     dot: "bg-blue-400" },
  innenausbau:  { label: "Innenausbau",   color: "bg-emerald-500/20 border-emerald-500/40 text-emerald-300", dot: "bg-emerald-400" },
  abschluss:    { label: "Abschluss",     color: "bg-purple-500/20 border-purple-500/40 text-purple-300", dot: "bg-purple-400" },
};

function PhaseCard({ phase, startDay }) {
  const [open, setOpen] = useState(false);
  const cat = CATEGORY_CONFIG[phase.category] || CATEGORY_CONFIG.rohbau;
  const totalHours = phase.tasks?.reduce((s, t) => s + (t.duration_hours || 0), 0) || 0;

  return (
    <div className={`border rounded-xl overflow-hidden ${cat.color}`}>
      {/* Phase header */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors"
      >
        <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${cat.dot}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm">{phase.name}</span>
            <span className="text-[10px] opacity-60 border border-current/30 rounded px-1.5 py-0.5">{cat.label}</span>
            {phase.milestone && (
              <span className="text-[10px] flex items-center gap-1 text-amber-400">
                <Flag className="w-3 h-3" /> {phase.milestone}
              </span>
            )}
          </div>
          <p className="text-[11px] opacity-70 mt-0.5">{phase.description}</p>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0 text-[11px] opacity-80">
          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Tag {startDay}–{startDay + phase.duration_days - 1}</span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {phase.duration_days}T</span>
          <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {phase.workers_needed}</span>
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </div>
      </button>

      {/* Tasks */}
      {open && phase.tasks?.length > 0 && (
        <div className="border-t border-current/20 divide-y divide-current/10">
          {phase.tasks.map((task, i) => (
            <div key={i} className="px-4 py-2.5 flex items-start gap-3 bg-slate-950/30">
              <div className="w-1.5 h-1.5 rounded-full bg-current/40 mt-1.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-medium text-slate-200">{task.name}</span>
                  <div className="flex items-center gap-3 text-[10px] text-slate-400 flex-shrink-0">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{task.duration_hours}h</span>
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{task.workers} MA</span>
                  </div>
                </div>
                {task.notes && <p className="text-[10px] text-slate-500 mt-0.5">{task.notes}</p>}
              </div>
            </div>
          ))}
          <div className="px-4 py-2 bg-slate-950/20 flex justify-end gap-4 text-[10px] text-slate-500">
            <span>{phase.tasks.length} Aufgaben</span>
            <span>{Math.round(totalHours)} Stunden gesamt</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ScheduleGenerator({ config, interiorConfig, costs, interiorCosts, projectName, modules }) {
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("assembly");

  const generate = async () => {
    setLoading(true);
    setSchedule(null);
    const res = await base44.functions.invoke("generateSchedule", {
      config, interiorConfig, costs, interiorCosts, projectName
    });
    setSchedule(res.data);
    setLoading(false);
  };

  // Calculate cumulative start days for timeline
  const phasesWithDays = (schedule?.phases || []).reduce((acc, phase) => {
    const prev = acc[acc.length - 1];
    const startDay = prev ? prev.startDay + prev.phase.duration_days : 1;
    return [...acc, { phase, startDay }];
  }, []);

  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <ClipboardList className="w-3.5 h-3.5 text-amber-400" />
            Montageplan
          </h2>
          <div className="flex gap-1 mt-2">
            {[
              { id: "assembly", label: "Montagezeit",    icon: Timer },
              { id: "timeline", label: "KI-Zeitplan",    icon: Calendar },
              { id: "risks",    label: "Risiken",        icon: AlertTriangle },
            ].map(({ id, label, icon: TabIcon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-semibold transition-all ${
                  activeTab === id ? "bg-amber-500/20 text-amber-400" : "text-slate-500 hover:text-slate-300"
                }`}>
                <TabIcon className="w-3 h-3" />{label}
              </button>
            ))}
          </div>
        </div>
        <Button
          onClick={generate}
          disabled={loading}
          size="sm"
          className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold h-8 text-xs flex-shrink-0"
        >
          {loading ? (
            <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Generiere…</>
          ) : (
            <><Zap className="w-3.5 h-3.5 mr-1.5" />{schedule ? "Neu generieren" : "Plan generieren"}</>
          )}
        </Button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="p-8 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
          <p className="text-sm">KI analysiert Projektkonfiguration…</p>
          <p className="text-xs text-slate-600">Erstelle detaillierten Montageplan mit Phasen, Aufgaben und Zeitschätzungen</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !schedule && (
        <div className="p-8 flex flex-col items-center justify-center gap-2 text-slate-500">
          <ClipboardList className="w-10 h-10 opacity-30" />
          <p className="text-sm">Noch kein Plan generiert</p>
          <p className="text-xs text-center max-w-xs">
            Klicke auf „Plan generieren", um basierend auf deiner aktuellen Konfiguration einen detaillierten Montage- und Zeitplan zu erstellen.
          </p>
        </div>
      )}

      {/* Assembly time tab — always available, no AI needed */}
      {!loading && activeTab === "assembly" && (
        <div className="p-4">
          <AssemblyTimeTable modules={modules || []} config={config} />
        </div>
      )}

      {/* Schedule content */}
      {!loading && schedule && activeTab !== "assembly" && (
        <div className="p-4 space-y-4">

          {/* Summary cards */}
          {schedule.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: "Gesamtdauer",      value: `${schedule.summary.total_calendar_days} Tage`,    icon: Calendar },
                { label: "Werktage",          value: `${schedule.summary.total_working_days} WT`,       icon: Clock },
                { label: "Max. Mitarbeiter", value: `${schedule.summary.peak_workers} Personen`,        icon: Users },
                { label: "Phasen",            value: `${schedule.phases?.length || 0} Abschnitte`,      icon: Flag },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="bg-slate-800/50 border border-slate-700/40 rounded-lg p-2.5 text-center">
                  <Icon className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                  <p className="text-sm font-bold font-mono text-white">{value}</p>
                  <p className="text-[10px] text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Timeline view */}
          {activeTab === "timeline" && (
            <div className="space-y-2">
              {/* Visual Gantt bar */}
              {phasesWithDays.length > 0 && (
                <div className="bg-slate-800/30 border border-slate-700/30 rounded-lg p-3 mb-3 overflow-x-auto">
                  <p className="text-[10px] text-slate-500 mb-2 uppercase tracking-wider">Phasenübersicht</p>
                  <div className="flex gap-0.5 min-w-0" style={{ minWidth: "300px" }}>
                    {phasesWithDays.map(({ phase, startDay }) => {
                      const totalDays = schedule.summary?.total_working_days || 1;
                      const widthPct = Math.max(5, (phase.duration_days / totalDays) * 100);
                      const cat = CATEGORY_CONFIG[phase.category] || CATEGORY_CONFIG.rohbau;
                      return (
                        <div
                          key={phase.id}
                          style={{ width: `${widthPct}%` }}
                          className={`h-6 rounded flex items-center justify-center text-[9px] font-semibold truncate px-1 border ${cat.color}`}
                          title={`${phase.name}: Tag ${startDay}–${startDay + phase.duration_days - 1}`}
                        >
                          {phase.duration_days}T
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
                      <span key={key} className="flex items-center gap-1 text-[9px] text-slate-400">
                        <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Phase cards */}
              {phasesWithDays.map(({ phase, startDay }) => (
                <PhaseCard key={phase.id} phase={phase} startDay={startDay} />
              ))}

              {/* Critical path */}
              {schedule.summary?.critical_path?.length > 0 && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <p className="text-[10px] text-red-400 font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3" /> Kritischer Pfad
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {schedule.summary.critical_path.map((p, i) => (
                      <span key={i} className="text-[11px] text-red-300 bg-red-500/10 border border-red-500/20 rounded px-2 py-0.5">
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Risks & Checks view */}
          {activeTab === "risks" && (
            <div className="space-y-3">
              {schedule.summary?.risk_factors?.length > 0 && (
                <div className="bg-slate-800/40 border border-slate-700/40 rounded-lg p-3">
                  <p className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3" /> Risikofaktoren
                  </p>
                  <ul className="space-y-1.5">
                    {schedule.summary.risk_factors.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {schedule.summary?.quality_checkpoints?.length > 0 && (
                <div className="bg-slate-800/40 border border-slate-700/40 rounded-lg p-3">
                  <p className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3" /> Qualitätsprüfpunkte
                  </p>
                  <ul className="space-y-1.5">
                    {schedule.summary.quality_checkpoints.map((c, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {schedule.summary?.recommended_start && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                  <p className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" /> Startempfehlung
                  </p>
                  <p className="text-xs text-slate-300">{schedule.summary.recommended_start}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}