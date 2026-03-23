import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Printer, Download, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { de } from "date-fns/locale";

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
};
const DISPLAY = {
  "10ft":"10ft","20ft":"20ft","40ft":"40ft","sonder":"Sondergröße",
  buero:"Büro",lager:"Lager",wohnen:"Wohnen",sanitaer:"Sanitär",technik:"Technik",
  standard_stahl:"Standard Stahl",sandwich_panel:"Sandwich-Paneel",holzverkleidung:"Holzverkleidung",gipskarton:"Gipskarton",
  keine:"Keine",standard_mineralwolle:"Mineralwolle",premium_pu_schaum:"PU-Schaum",oeko_hanf:"Hanf (Öko)",
  standard_sperrholz:"Sperrholz",vinyl:"Vinyl",epoxidharz:"Epoxidharz",fliesen:"Fliesen",
  standard_flachdach:"Flachdach",pultdach:"Pultdach",satteldach:"Satteldach",begruenung:"Dachbegrünung",
};
const EXTRAS_LABELS = {
  has_electrics:"Elektrik-Installation",has_climate:"Klimaanlage",
  has_plumbing:"Sanitär-Installation",has_fire_protection:"Brandschutz",
  has_alarm:"Alarmanlage",has_solar:"Solaranlage",
};

function fmt(key, val) {
  if (typeof val === "boolean") return val ? "Ja" : "Nein";
  return DISPLAY[val] || val;
}

export default function Export() {
  const [selectedId, setSelectedId] = React.useState(null);
  const printRef = useRef(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => base44.entities.ContainerProject.list("-created_date"),
  });

  const project = projects.find((p) => p.id === selectedId);

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open("", "_blank");
    win.document.write(`
      <html><head><title>${project?.name || "Projekt"} – ContainerPlan</title>
      <style>
        body { font-family: Arial, sans-serif; color: #1e293b; padding: 32px; max-width: 800px; margin: 0 auto; }
        h1 { font-size: 24px; margin-bottom: 4px; }
        h2 { font-size: 14px; color: #64748b; font-weight: normal; margin-bottom: 24px; }
        .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #b45309; margin: 20px 0 8px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        td { padding: 6px 8px; font-size: 13px; border-bottom: 1px solid #e2e8f0; }
        td:first-child { color: #64748b; width: 45%; }
        td:last-child { font-weight: 600; }
        .cost-row td:last-child { font-family: monospace; }
        .total-row td { font-size: 16px; font-weight: 700; border-top: 2px solid #f59e0b; padding-top: 12px; }
        .badge { display: inline-block; background: #fef3c7; color: #b45309; border-radius: 4px; padding: 1px 6px; font-size: 11px; }
        @media print { body { padding: 16px; } }
      </style></head><body>${content}</body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const STATUS_LABELS = { entwurf: "Entwurf", angebot: "Angebot", bestellung: "Bestellung", abgeschlossen: "Abgeschlossen" };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Projekt <span className="text-amber-400">exportieren</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">Konfiguration und Kalkulation drucken oder exportieren</p>
          </div>
          {project && (
            <Button onClick={handlePrint} className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold shrink-0">
              <Printer className="w-4 h-4 mr-1.5" />
              Drucken / PDF
            </Button>
          )}
        </div>

        {/* Project selector */}
        <div className="mb-6">
          {isLoading ? (
            <div className="flex items-center gap-2 text-slate-400"><Loader2 className="w-4 h-4 animate-spin" />Projekte laden...</div>
          ) : (
            <Select value={selectedId || ""} onValueChange={setSelectedId}>
              <SelectTrigger className="bg-slate-900 border-slate-600 text-slate-200 max-w-md h-10">
                <SelectValue placeholder="Projekt auswählen..." />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-600">
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-slate-200 focus:bg-amber-400/20">
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Preview area */}
        {project ? (
          <div className="bg-white text-slate-800 rounded-2xl shadow-xl p-8 print:shadow-none" ref={printRef}>
            {/* Header */}
            <div className="flex items-start justify-between mb-6 pb-6 border-b border-slate-200">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
                <p className="text-slate-500 text-sm mt-1">
                  Erstellt: {project.created_date ? format(new Date(project.created_date), "dd. MMMM yyyy", { locale: de }) : "—"}
                </p>
                {project.customer_name && (
                  <p className="text-slate-600 text-sm mt-0.5">Kunde: <strong>{project.customer_name}</strong>
                    {project.customer_email && ` (${project.customer_email})`}
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className="inline-block bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1 rounded-full">
                  {STATUS_LABELS[project.status] || "Entwurf"}
                </span>
                <p className="text-slate-400 text-xs mt-2">ContainerPlan</p>
              </div>
            </div>

            {/* Configuration */}
            <p className="section-title" style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#b45309", marginBottom: 8 }}>Konfiguration</p>
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 16 }}>
              <tbody>
                {Object.entries(LABELS).map(([key, label]) => (
                  <tr key={key} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "6px 8px", color: "#64748b", width: "45%", fontSize: 13 }}>{label}</td>
                    <td style={{ padding: "6px 8px", fontWeight: 600, fontSize: 13 }}>{fmt(key, project[key])}</td>
                  </tr>
                ))}
                {/* Extras */}
                <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "6px 8px", color: "#64748b", fontSize: 13 }}>Extras</td>
                  <td style={{ padding: "6px 8px", fontWeight: 600, fontSize: 13 }}>
                    {Object.entries(EXTRAS_LABELS).filter(([k]) => project[k]).map(([,l]) => l).join(", ") || "Keine"}
                  </td>
                </tr>
                {project.notes && (
                  <tr>
                    <td style={{ padding: "6px 8px", color: "#64748b", fontSize: 13 }}>Notizen</td>
                    <td style={{ padding: "6px 8px", fontSize: 13 }}>{project.notes}</td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Cost breakdown */}
            <p className="section-title" style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#b45309", margin: "20px 0 8px" }}>Kostenschätzung</p>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <tbody>
                {[
                  ["Materialkosten", project.material_cost],
                  ["Arbeitskosten", project.labor_cost],
                  ["Transportkosten", project.transport_cost],
                  ["Reserve / Zuschlag", project.reserve_cost],
                ].map(([label, val]) => (
                  <tr key={label} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "6px 8px", color: "#64748b", width: "55%", fontSize: 13 }}>{label}</td>
                    <td style={{ padding: "6px 8px", fontFamily: "monospace", fontWeight: 600, fontSize: 13 }}>
                      {(val || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
                    </td>
                  </tr>
                ))}
                <tr style={{ borderTop: "2px solid #f59e0b" }}>
                  <td style={{ padding: "10px 8px", fontWeight: 700, fontSize: 16 }}>Gesamtkosten (netto)</td>
                  <td style={{ padding: "10px 8px", fontFamily: "monospace", fontWeight: 700, fontSize: 18, color: "#b45309" }}>
                    {(project.total_cost || 0).toLocaleString("de-DE", { style: "currency", currency: "EUR" })}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Footer */}
            <p style={{ marginTop: 32, fontSize: 11, color: "#94a3b8", borderTop: "1px solid #e2e8f0", paddingTop: 12 }}>
              Dieses Dokument wurde automatisch von ContainerPlan generiert. Alle Preise sind Schätzwerte und dienen als Richtwert. Stand: {format(new Date(), "dd.MM.yyyy", { locale: de })}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-slate-900/50 rounded-2xl border border-slate-700/50 border-dashed">
            <Download className="w-10 h-10 text-slate-600 mb-3" />
            <p className="text-slate-500">Bitte ein Projekt auswählen</p>
          </div>
        )}
      </div>
    </div>
  );
}