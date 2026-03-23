import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import {
  Box, Plus, FolderOpen, ArrowLeftRight, TrendingUp,
  Briefcase, Warehouse, Home, Droplets, Cpu, ChevronRight, Loader2
} from "lucide-react";
import { format } from "date-fns";
import { de } from "date-fns/locale";

const STATUS_COLORS = {
  entwurf: "bg-slate-600 text-slate-200",
  angebot: "bg-blue-500/20 text-blue-300",
  bestellung: "bg-amber-500/20 text-amber-300",
  abgeschlossen: "bg-emerald-500/20 text-emerald-300",
};
const STATUS_LABELS = {
  entwurf: "Entwurf",
  angebot: "Angebot",
  bestellung: "Bestellung",
  abgeschlossen: "Abgeschlossen",
};
const USAGE_ICONS = {
  buero: Briefcase,
  lager: Warehouse,
  wohnen: Home,
  sanitaer: Droplets,
  technik: Cpu,
};
const USAGE_LABELS = {
  buero: "Büro",
  lager: "Lager",
  wohnen: "Wohnen",
  sanitaer: "Sanitär",
  technik: "Technik",
};

function StatCard({ label, value, sub, color }) {
  return (
    <div className={`rounded-2xl border border-slate-700/50 bg-slate-900/60 p-5 flex flex-col gap-1`}>
      <span className="text-xs text-slate-500 uppercase tracking-wider">{label}</span>
      <span className={`text-3xl font-bold font-mono ${color || "text-white"}`}>{value}</span>
      {sub && <span className="text-xs text-slate-500">{sub}</span>}
    </div>
  );
}

export default function Dashboard() {
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => base44.entities.ContainerProject.list("-created_date", 50),
  });

  const totalValue = projects.reduce((s, p) => s + (p.total_cost || 0), 0);
  const avgCost = projects.length ? Math.round(totalValue / projects.length) : 0;
  const recent = projects.slice(0, 5);

  const usageDist = projects.reduce((acc, p) => {
    const k = p.usage_type || "buero";
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

        {/* Hero */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Container<span className="text-amber-400">Plan</span>
            </h1>
            <p className="text-slate-400 mt-1.5 text-sm sm:text-base max-w-lg">
              Professionelle Konfiguration und Kostenanalyse für Container- und Modulbauten
            </p>
          </div>
          <Link to={createPageUrl("Configurator")}>
            <Button className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold px-5 py-2.5">
              <Plus className="w-4 h-4 mr-2" />
              Neues Projekt
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <StatCard
            label="Projekte gesamt"
            value={projects.length}
            sub="gespeichert"
            color="text-amber-400"
          />
          <StatCard
            label="Gesamtwert"
            value={totalValue.toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })}
            sub="alle Konfigurationen"
            color="text-emerald-400"
          />
          <StatCard
            label="Ø Kosten"
            value={avgCost > 0 ? avgCost.toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }) : "—"}
            sub="pro Projekt"
            color="text-sky-400"
          />
          <StatCard
            label="Entwürfe"
            value={projects.filter((p) => p.status === "entwurf" || !p.status).length}
            sub="in Bearbeitung"
            color="text-purple-400"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Schnellzugriff</h2>
            <div className="space-y-2">
              {[
                { to: "Configurator", icon: Box, label: "Neues Projekt konfigurieren", sub: "Container & Modul planen" },
                { to: "Projects", icon: FolderOpen, label: "Alle Projekte", sub: `${projects.length} gespeicherte Projekte` },
                { to: "Compare", icon: ArrowLeftRight, label: "Varianten vergleichen", sub: "Konfigurationen gegenüberstellen" },
              ].map(({ to, icon: Icon, label, sub }) => (
                <Link key={to} to={createPageUrl(to)}>
                  <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-700/50 bg-slate-900/60 hover:bg-slate-800/60 hover:border-amber-500/30 transition-all group cursor-pointer">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0 group-hover:bg-amber-500/20 transition-colors">
                      <Icon className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-200">{label}</p>
                      <p className="text-xs text-slate-500 truncate">{sub}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  </div>
                </Link>
              ))}
            </div>

            {/* Usage distribution */}
            {projects.length > 0 && (
              <div className="mt-6">
                <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Nutzungstypen</h2>
                <div className="bg-slate-900/60 rounded-2xl border border-slate-700/50 p-4 space-y-2.5">
                  {Object.entries(usageDist).map(([key, count]) => {
                    const Icon = USAGE_ICONS[key] || Box;
                    const pct = Math.round((count / projects.length) * 100);
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <Icon className="w-3.5 h-3.5 text-amber-400" />
                            {USAGE_LABELS[key] || key}
                          </div>
                          <span className="text-slate-500">{count} ({pct}%)</span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Recent Projects */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Letzte Projekte</h2>
              <Link to={createPageUrl("Projects")} className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1">
                Alle anzeigen <ChevronRight className="w-3 h-3" />
              </Link>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
              </div>
            ) : recent.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 bg-slate-900/50 rounded-2xl border border-slate-700/50 border-dashed">
                <Box className="w-10 h-10 text-slate-700 mb-3" />
                <p className="text-slate-500 text-sm">Noch keine Projekte vorhanden</p>
                <Link to={createPageUrl("Configurator")}>
                  <Button className="mt-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold" size="sm">
                    Erstes Projekt erstellen
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {recent.map((p) => {
                  const Icon = USAGE_ICONS[p.usage_type] || Box;
                  return (
                    <Link key={p.id} to={createPageUrl("Projects")}>
                      <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-700/50 bg-slate-900/60 hover:bg-slate-800/60 hover:border-slate-600 transition-all group">
                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-100 truncate">{p.name}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_COLORS[p.status] || STATUS_COLORS.entwurf}`}>
                              {STATUS_LABELS[p.status] || "Entwurf"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {p.container_size} · {p.customer_name ? `Kunde: ${p.customer_name} · ` : ""}
                            {p.created_date ? format(new Date(p.created_date), "dd. MMM yyyy", { locale: de }) : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold font-mono text-amber-400">
                            {(p.total_cost || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}