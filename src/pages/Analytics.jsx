import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter } from "recharts";
import { TrendingUp, Package, DollarSign, Layers } from "lucide-react";

const COLORS = ["#fbbf24", "#60a5fa", "#34d399", "#f87171", "#a78bfa", "#fb923c"];

const MATERIAL_LABELS = {
  standard_stahl: "Standard Stahl",
  sandwich_panel: "Sandwich-Panel",
  holzverkleidung: "Holzverkleidung",
  gipskarton: "Gipskarton"
};

const INSULATION_LABELS = {
  keine: "Keine",
  standard_mineralwolle: "Mineralwolle",
  premium_pu_schaum: "PU-Schaum",
  oeko_hanf: "Hanf"
};

export default function Analytics() {
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => base44.entities.ContainerProject.list(),
  });

  const analytics = useMemo(() => {
    if (!projects.length) return null;

    // Wandmaterial-Verteilung
    const wallMaterialCounts = {};
    projects.forEach(p => {
      const mat = p.wall_material || "standard_stahl";
      wallMaterialCounts[mat] = (wallMaterialCounts[mat] || 0) + 1;
    });
    const wallMaterialData = Object.entries(wallMaterialCounts).map(([key, count]) => ({
      name: MATERIAL_LABELS[key] || key,
      value: count,
      percentage: ((count / projects.length) * 100).toFixed(1)
    }));

    // Dämmstoff-Verteilung
    const insulationCounts = {};
    projects.forEach(p => {
      const ins = p.insulation || "keine";
      insulationCounts[ins] = (insulationCounts[ins] || 0) + 1;
    });
    const insulationData = Object.entries(insulationCounts).map(([key, count]) => ({
      name: INSULATION_LABELS[key] || key,
      value: count,
      percentage: ((count / projects.length) * 100).toFixed(1)
    }));

    // Top Kombinationen nach Gewinnmarge
    const combinations = {};
    projects.forEach(p => {
      if (!p.total_cost || !p.material_cost) return;
      const margin = p.total_cost - p.material_cost;
      const marginPercent = (margin / p.total_cost) * 100;
      const key = `${p.wall_material}_${p.insulation}`;
      
      if (!combinations[key]) {
        combinations[key] = {
          wall: MATERIAL_LABELS[p.wall_material] || p.wall_material,
          insulation: INSULATION_LABELS[p.insulation] || p.insulation,
          count: 0,
          totalMargin: 0,
          totalCost: 0
        };
      }
      combinations[key].count++;
      combinations[key].totalMargin += marginPercent;
      combinations[key].totalCost += p.total_cost;
    });

    const combinationData = Object.values(combinations)
      .map(c => ({
        name: `${c.wall} + ${c.insulation}`,
        avgMargin: (c.totalMargin / c.count).toFixed(1),
        avgCost: Math.round(c.totalCost / c.count),
        count: c.count
      }))
      .sort((a, b) => b.avgMargin - a.avgMargin)
      .slice(0, 8);

    // Nutzungstyp-Verteilung
    const usageCounts = {};
    projects.forEach(p => {
      const usage = p.usage_type || "buero";
      usageCounts[usage] = (usageCounts[usage] || 0) + 1;
    });
    const usageData = Object.entries(usageCounts).map(([key, count]) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: count
    }));

    // Kosten-Scatter (Material vs. Gesamtkosten)
    const costScatter = projects
      .filter(p => p.material_cost && p.total_cost)
      .map(p => ({
        material: p.material_cost,
        total: p.total_cost,
        name: p.name
      }));

    // KPIs
    const totalRevenue = projects.reduce((sum, p) => sum + (p.total_cost || 0), 0);
    const avgMargin = projects.length > 0
      ? projects.reduce((sum, p) => {
          if (!p.total_cost || !p.material_cost) return sum;
          return sum + ((p.total_cost - p.material_cost) / p.total_cost) * 100;
        }, 0) / projects.filter(p => p.total_cost && p.material_cost).length
      : 0;

    return {
      wallMaterialData,
      insulationData,
      combinationData,
      usageData,
      costScatter,
      totalProjects: projects.length,
      totalRevenue,
      avgMargin
    };
  }, [projects]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-amber-400 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center">
          <Package className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">Keine Projekte für Analyse vorhanden</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Projekt-<span className="text-amber-400">Analysen</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Trends, Materialverteilungen und Gewinnmargen im Überblick
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Projekte gesamt</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-amber-400" />
                <span className="text-2xl font-bold">{analytics.totalProjects}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Gesamtumsatz</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-400" />
                <span className="text-2xl font-bold">{analytics.totalRevenue.toLocaleString("de-DE")} €</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Ø Gewinnmarge</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <span className="text-2xl font-bold">{analytics.avgMargin.toFixed(1)}%</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-400">Ø Projektvolumen</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-400" />
                <span className="text-2xl font-bold">
                  {Math.round(analytics.totalRevenue / analytics.totalProjects).toLocaleString("de-DE")} €
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Wandmaterial-Verteilung */}
          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader>
              <CardTitle className="text-lg">Wandmaterial-Verteilung</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analytics.wallMaterialData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percentage }) => `${name} (${percentage}%)`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {analytics.wallMaterialData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                    labelStyle={{ color: "#fff" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Dämmstoff-Verteilung */}
          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader>
              <CardTitle className="text-lg">Dämmstoff-Verteilung</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analytics.insulationData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percentage }) => `${name} (${percentage}%)`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {analytics.insulationData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                    labelStyle={{ color: "#fff" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Top Kombinationen nach Gewinnmarge */}
          <Card className="bg-slate-900/60 border-slate-700/50 lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Top Material-Kombinationen nach Gewinnmarge</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={analytics.combinationData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" stroke="#94a3b8" />
                  <YAxis type="category" dataKey="name" width={180} stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                    labelStyle={{ color: "#fff" }}
                    formatter={(value, name) => {
                      if (name === "avgMargin") return [`${value}%`, "Ø Marge"];
                      if (name === "avgCost") return [`${value.toLocaleString("de-DE")} €`, "Ø Kosten"];
                      if (name === "count") return [value, "Anzahl"];
                      return value;
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ color: "#94a3b8" }}
                    formatter={(value) => {
                      if (value === "avgMargin") return "Ø Gewinnmarge (%)";
                      if (value === "count") return "Anzahl Projekte";
                      return value;
                    }}
                  />
                  <Bar dataKey="avgMargin" fill="#fbbf24" name="avgMargin" />
                  <Bar dataKey="count" fill="#60a5fa" name="count" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Nutzungstyp-Verteilung */}
          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader>
              <CardTitle className="text-lg">Nutzungstyp-Verteilung</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.usageData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                    labelStyle={{ color: "#fff" }}
                  />
                  <Bar dataKey="value" fill="#34d399" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Kosten-Korrelation */}
          <Card className="bg-slate-900/60 border-slate-700/50">
            <CardHeader>
              <CardTitle className="text-lg">Materialkosten vs. Gesamtkosten</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" dataKey="material" name="Material" stroke="#94a3b8" label={{ value: "Materialkosten (€)", position: "insideBottom", offset: -5, fill: "#94a3b8" }} />
                  <YAxis type="number" dataKey="total" name="Gesamt" stroke="#94a3b8" label={{ value: "Gesamtkosten (€)", angle: -90, position: "insideLeft", fill: "#94a3b8" }} />
                  <Tooltip 
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #475569", borderRadius: "8px" }}
                    labelStyle={{ color: "#fff" }}
                    formatter={(value) => `${value.toLocaleString("de-DE")} €`}
                  />
                  <Scatter data={analytics.costScatter} fill="#a78bfa" />
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}