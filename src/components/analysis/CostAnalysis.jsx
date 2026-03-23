import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Download, Mail, FileText } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import jsPDF from "jspdf";

export default function CostAnalysis({ project, config, costs }) {
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState(project?.customer_email || "");
  const [sending, setSending] = useState(false);

  const costBreakdown = useMemo(() => {
    if (!costs) return {};
    
    return {
      materialCost: costs.material || 0,
      laborCost: costs.labor || 0,
      transportCost: costs.transport || 0,
      reserveCost: costs.reserve || 0,
      totalCost: costs.total || 0,
      assemblyHours: costs.assemblyHours || 0,
      floorArea: costs.floorArea || 0,
      deliveryWeeks: costs.deliveryWeeks || 0,
      deliveryDays: costs.deliveryDays || 0,
      productionLoad: costs.productionLoad || 0,
    };
  }, [costs]);

  // Detaillierte Kostenblöcke aus der Konfiguration
  const detailedCosts = useMemo(() => {
    if (!config || !costs) return [];

    const blocks = [
      { label: "Konstruktion (Stahlrahmen)", cost: costs.material * 0.25 },
      { label: "Hülle (Wände/Dach)", cost: costs.material * 0.30 },
      { label: "Boden & Belag", cost: costs.material * 0.15 },
      { label: "Fenster & Türen", cost: costs.material * 0.15 },
      { label: "Innenausbau", cost: costs.material * 0.10 },
      { label: "Montagearbeit", cost: costs.labor },
      { label: "Transport", cost: costs.transport },
    ];

    return blocks.filter(b => b.cost > 0);
  }, [config, costs]);

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 20;

    // Header
    doc.setFontSize(24);
    doc.setTextColor(251, 146, 60); // Amber
    doc.text("Kostenvoranschlag", pageWidth / 2, yPos, { align: "center" });

    yPos += 15;
    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139); // Slate
    doc.text(`Datum: ${new Date().toLocaleDateString("de-DE")}`, 20, yPos);

    yPos += 10;
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59); // Slate-900
    doc.text(`Projekt: ${project.name}`, 20, yPos);
    yPos += 7;
    doc.setFontSize(10);
    doc.text(`Kunde: ${project.customer_name || "Nicht angegeben"}`, 20, yPos);
    yPos += 7;
    doc.text(`E-Mail: ${project.customer_email || "Nicht angegeben"}`, 20, yPos);

    // Projektdetails
    yPos += 12;
    doc.setFontSize(11);
    doc.setFont(undefined, "bold");
    doc.text("Projektdetails", 20, yPos);
    yPos += 7;
    doc.setFont(undefined, "normal");
    doc.setFontSize(10);

    const details = [
      `Typ: ${config?.usage_type?.toUpperCase() || "N/A"}`,
      `Größe: ${config?.container_size || "N/A"}`,
      `Grundfläche: ${costBreakdown.floorArea?.toFixed(1) || "0"} m²`,
      `Montagezeit: ${costBreakdown.assemblyHours?.toFixed(1) || "0"} Stunden`,
    ];

    details.forEach((detail) => {
      doc.text(detail, 20, yPos);
      yPos += 6;
    });

    // Kostenübersicht
    yPos += 5;
    doc.setFont(undefined, "bold");
    doc.setFontSize(11);
    doc.text("Kostenübersicht", 20, yPos);
    yPos += 7;
    doc.setFont(undefined, "normal");
    doc.setFontSize(10);

    const costItems = [
      { label: "Materialkosten", value: `€ ${costBreakdown.materialCost?.toFixed(2) || "0"}` },
      { label: "Montagekosten", value: `€ ${costBreakdown.laborCost?.toFixed(2) || "0"}` },
      { label: "Transportkosten", value: `€ ${costBreakdown.transportCost?.toFixed(2) || "0"}` },
      { label: "Reserve (7%)", value: `€ ${costBreakdown.reserveCost?.toFixed(2) || "0"}` },
    ];

    const labelWidth = 100;
    costItems.forEach(({ label, value }) => {
      doc.text(label, 20, yPos);
      doc.text(value, pageWidth - 40, yPos, { align: "right" });
      yPos += 6;
    });

    yPos += 2;
    doc.setDrawColor(200, 200, 200);
    doc.line(20, yPos, pageWidth - 20, yPos);
    yPos += 6;

    // Gesamtkosten (prominent)
    doc.setFont(undefined, "bold");
    doc.setFontSize(13);
    doc.setTextColor(251, 146, 60);
    doc.text("GESAMTKOSTEN", 20, yPos);
    doc.text(`€ ${costBreakdown.totalCost?.toFixed(2) || "0"}`, pageWidth - 40, yPos, { align: "right" });

    // Lieferzeit
    yPos += 12;
    doc.setFont(undefined, "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(
      `Geschätzte Lieferzeit: ${costBreakdown.deliveryWeeks} Wochen ${costBreakdown.deliveryDays > 0 ? `+ ${costBreakdown.deliveryDays} Tage` : ""}`,
      20,
      yPos
    );
    yPos += 6;
    doc.text(`Produktionsauslastung: ${costBreakdown.productionLoad}%`, 20, yPos);

    // Hinweis
    yPos += 12;
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(9);
    doc.text(
      "Hinweis: Dies ist eine Schätzung. Genaue Kosten können nach detaillierter Planung variieren.",
      20,
      yPos,
      { maxWidth: pageWidth - 40 }
    );

    return doc;
  };

  const handleDownloadPDF = () => {
    try {
      const doc = generatePDF();
      doc.save(`Kostenvoranschlag_${project.name}_${new Date().toISOString().split("T")[0]}.pdf`);
      toast.success("PDF heruntergeladen");
    } catch (error) {
      toast.error("Fehler beim Erstellen der PDF");
      console.error(error);
    }
  };

  const handleSendEmail = async () => {
    if (!recipientEmail.trim()) {
      toast.error("Bitte geben Sie eine E-Mail-Adresse ein");
      return;
    }

    setSending(true);
    try {
      // Generiere PDF
      const doc = generatePDF();
      const pdfBase64 = doc.output("dataurlstring").split(",")[1];

      // Sende per E-Mail über Backend-Funktion
      const response = await base44.functions.invoke("sendCostQuote", {
        recipientEmail: recipientEmail.trim(),
        projectName: project.name,
        customerName: project.customer_name,
        totalCost: costBreakdown.totalCost,
        pdfBase64: pdfBase64,
      });

      if (response.data?.success) {
        toast.success("Kostenvoranschlag versendet!");
        setShowExportDialog(false);
      } else {
        toast.error("Fehler beim Versenden");
      }
    } catch (error) {
      toast.error("Fehler beim Versenden");
      console.error(error);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Kostenübersicht Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-xl p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Materialkosten</p>
          <p className="text-xl font-bold text-amber-400">€{costBreakdown.materialCost?.toFixed(0) || "0"}</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-xl p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Montagekosten</p>
          <p className="text-xl font-bold text-blue-400">€{costBreakdown.laborCost?.toFixed(0) || "0"}</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-xl p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Transport</p>
          <p className="text-xl font-bold text-green-400">€{costBreakdown.transportCost?.toFixed(0) || "0"}</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-xl p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Reserve (7%)</p>
          <p className="text-xl font-bold text-purple-400">€{costBreakdown.reserveCost?.toFixed(0) || "0"}</p>
        </div>
      </div>

      {/* Gesamtkosten */}
      <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-500/30 rounded-2xl p-6">
        <p className="text-sm text-amber-200 uppercase tracking-wider mb-2">Gesamtkosten</p>
        <p className="text-4xl font-bold text-amber-400">€{costBreakdown.totalCost?.toFixed(2) || "0"}</p>
      </div>

      {/* Projektmetriken */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3">
          <p className="text-xs text-slate-400 mb-1">Grundfläche</p>
          <p className="text-lg font-semibold">{costBreakdown.floorArea?.toFixed(1) || "0"} m²</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3">
          <p className="text-xs text-slate-400 mb-1">Montagezeit</p>
          <p className="text-lg font-semibold">{costBreakdown.assemblyHours?.toFixed(1) || "0"} h</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3">
          <p className="text-xs text-slate-400 mb-1">Lieferzeit</p>
          <p className="text-lg font-semibold">
            {costBreakdown.deliveryWeeks}W {costBreakdown.deliveryDays > 0 ? `+ ${costBreakdown.deliveryDays}T` : ""}
          </p>
        </div>
        <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3">
          <p className="text-xs text-slate-400 mb-1">Produktionsauslastung</p>
          <p className="text-lg font-semibold">{costBreakdown.productionLoad}%</p>
        </div>
      </div>

      {/* Detaillierte Kostenblöcke */}
      <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Detaillierte Kostenblöcke</h3>
        <div className="space-y-2">
          {detailedCosts.map((block, idx) => (
            <div key={idx} className="flex items-center justify-between p-2 bg-slate-900/50 rounded-lg">
              <span className="text-sm text-slate-400">{block.label}</span>
              <span className="font-semibold text-slate-200">€{block.cost?.toFixed(0) || "0"}</span>
            </div>
          ))}
        </div>
      </div>

      {/* PDF Export Buttons */}
      <div className="flex gap-2">
        <Button
          onClick={handleDownloadPDF}
          className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-semibold flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          PDF herunterladen
        </Button>
        <Button
          onClick={() => setShowExportDialog(true)}
          className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold flex items-center gap-2"
        >
          <Mail className="w-4 h-4" />
          Per E-Mail senden
        </Button>
      </div>

      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              Kostenvoranschlag versenden
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-slate-300">E-Mail-Adresse</Label>
              <Input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="kunde@beispiel.de"
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="text-sm text-slate-400">
              <p>Der Kostenvoranschlag wird als PDF an diese E-Mail-Adresse versendet.</p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowExportDialog(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleSendEmail}
              disabled={sending}
              className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold"
            >
              {sending ? "Wird versendet..." : "Versenden"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}