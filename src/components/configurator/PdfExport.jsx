import React, { useState } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Mail } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";

// Labels für alle Konfigurationsoptionen
const LABELS = {
  usage_type: {
    label: "Nutzungsart",
    values: { buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik" }
  },
  container_size: {
    label: "Containergröße",
    values: { "10ft": "10 Fuß (2.99m × 2.44m)", "20ft": "20 Fuß (6.06m × 2.44m)", "40ft": "40 Fuß (12.19m × 2.44m)", "sonder": "Sondergröße" }
  },
  wall_material: {
    label: "Wandmaterial",
    values: { standard_stahl: "Standard Stahl", sandwich_panel: "Sandwich-Panel", holzverkleidung: "Holzverkleidung", gipskarton: "Gipskarton" }
  },
  insulation: {
    label: "Dämmung",
    values: { keine: "Keine", standard_mineralwolle: "Standard Mineralwolle", premium_pu_schaum: "Premium PU-Schaum", oeko_hanf: "Öko Hanf" }
  },
  floor_material: {
    label: "Bodenmaterial",
    values: { standard_sperrholz: "Standard Sperrholz", vinyl: "Vinyl", epoxidharz: "Epoxidharz", fliesen: "Fliesen" }
  },
  roof_type: {
    label: "Dachtyp",
    values: { standard_flachdach: "Standard Flachdach", pultdach: "Pultdach", satteldach: "Satteldach", begruenung: "Dachbegrünung" }
  }
};

const EXTRAS = {
  has_electrics: "Elektroinstallation",
  has_climate: "Klimaanlage",
  has_plumbing: "Sanitärinstallation",
  has_fire_protection: "Brandschutz",
  has_alarm: "Alarmanlage",
  has_solar: "Solaranlage"
};

export default function PdfExport({ config, costs, projectName = "Container-Konfiguration" }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState(`Container-Angebot: ${projectName}`);
  const [isSending, setIsSending] = useState(false);

  const generatePDFBlob = async () => {
    const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let yPos = 20;

      // Header / Logo-Bereich
      pdf.setFillColor(15, 23, 42);
      pdf.rect(0, 0, pageWidth, 40, "F");
      
      pdf.setFontSize(24);
      pdf.setTextColor(251, 191, 36);
      pdf.setFont("helvetica", "bold");
      pdf.text("ContainerPlan", 20, 20);
      
      pdf.setFontSize(10);
      pdf.setTextColor(148, 163, 184);
      pdf.setFont("helvetica", "normal");
      pdf.text("Professionelle Container-Konfiguration", 20, 28);

      // Angebotsnummer und Datum
      pdf.setFontSize(9);
      pdf.setTextColor(100, 116, 139);
      const today = new Date().toLocaleDateString("de-DE");
      pdf.text(`Angebotsdatum: ${today}`, pageWidth - 20, 20, { align: "right" });
      pdf.text(`Angebot Nr.: ${Date.now().toString(36).toUpperCase()}`, pageWidth - 20, 26, { align: "right" });

      yPos = 50;

      // Projektname
      pdf.setFontSize(16);
      pdf.setTextColor(30, 41, 59);
      pdf.setFont("helvetica", "bold");
      pdf.text(projectName, 20, yPos);
      yPos += 12;

      // Trennlinie
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.5);
      pdf.line(20, yPos, pageWidth - 20, yPos);
      yPos += 10;

      // Technische Spezifikationen
      pdf.setFontSize(12);
      pdf.setTextColor(51, 65, 85);
      pdf.setFont("helvetica", "bold");
      pdf.text("Technische Spezifikationen", 20, yPos);
      yPos += 8;

      pdf.setFontSize(9);
      pdf.setTextColor(71, 85, 105);
      pdf.setFont("helvetica", "normal");

      const specs = [
        { label: LABELS.usage_type.label, value: LABELS.usage_type.values[config.usage_type] || config.usage_type },
        { label: LABELS.container_size.label, value: config.container_size === "sonder" && config.custom_length ? `${config.custom_length}m × ${config.custom_width}m (Sonder)` : LABELS.container_size.values[config.container_size] },
        { label: LABELS.wall_material.label, value: LABELS.wall_material.values[config.wall_material] || config.wall_material },
        { label: LABELS.insulation.label, value: LABELS.insulation.values[config.insulation] || config.insulation },
        { label: LABELS.floor_material.label, value: LABELS.floor_material.values[config.floor_material] || config.floor_material },
        { label: LABELS.roof_type.label, value: LABELS.roof_type.values[config.roof_type] || config.roof_type },
        { label: "Türen", value: config.doors_count || 0 },
        { label: "Fenster", value: config.windows_count || 0 },
        { label: "Innenwände", value: config.inner_walls_count || 0 }
      ];

      const colWidth = (pageWidth - 40) / 2;
      specs.forEach((spec, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 20 + col * colWidth;
        const y = yPos + row * 7;
        
        pdf.setFont("helvetica", "bold");
        pdf.text(`${spec.label}:`, x, y);
        pdf.setFont("helvetica", "normal");
        pdf.text(String(spec.value), x + 40, y);
      });

      yPos += Math.ceil(specs.length / 2) * 7 + 8;

      // Zusatzausstattung
      const activeExtras = Object.keys(EXTRAS).filter(key => config[key]);
      if (activeExtras.length > 0) {
        pdf.setFontSize(12);
        pdf.setTextColor(51, 65, 85);
        pdf.setFont("helvetica", "bold");
        pdf.text("Zusatzausstattung", 20, yPos);
        yPos += 6;

        pdf.setFontSize(9);
        pdf.setTextColor(71, 85, 105);
        pdf.setFont("helvetica", "normal");
        activeExtras.forEach((key) => {
          pdf.text(`• ${EXTRAS[key]}`, 25, yPos);
          yPos += 5;
        });
        yPos += 5;
      }

      // Kostenaufstellung
      pdf.setFontSize(12);
      pdf.setTextColor(51, 65, 85);
      pdf.setFont("helvetica", "bold");
      pdf.text("Kostenaufstellung", 20, yPos);
      yPos += 8;

      // Kostentabelle
      pdf.setFillColor(241, 245, 249);
      pdf.rect(20, yPos - 2, pageWidth - 40, 6, "F");
      
      pdf.setFontSize(9);
      pdf.setTextColor(71, 85, 105);
      pdf.setFont("helvetica", "bold");
      pdf.text("Position", 25, yPos + 2);
      pdf.text("Betrag", pageWidth - 25, yPos + 2, { align: "right" });
      yPos += 8;

      const costItems = [
        { label: "Materialkosten", value: costs.material, bold: false },
        { label: "Arbeitskosten", value: costs.labor, bold: false },
        { label: "Transportkosten", value: costs.transport, bold: false },
        { label: "Reserve (7%)", value: costs.reserve, bold: false }
      ];

      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(71, 85, 105);
      costItems.forEach((item) => {
        pdf.text(item.label, 25, yPos);
        pdf.text(`${item.value.toLocaleString("de-DE")} €`, pageWidth - 25, yPos, { align: "right" });
        yPos += 6;
      });

      // Gesamtsumme
      yPos += 2;
      pdf.setLineWidth(0.5);
      pdf.setDrawColor(203, 213, 225);
      pdf.line(20, yPos, pageWidth - 20, yPos);
      yPos += 7;

      pdf.setFillColor(251, 191, 36);
      pdf.rect(20, yPos - 4, pageWidth - 40, 10, "F");
      
      pdf.setFontSize(11);
      pdf.setTextColor(15, 23, 42);
      pdf.setFont("helvetica", "bold");
      pdf.text("Gesamtpreis (netto)", 25, yPos + 2);
      pdf.text(`${costs.total.toLocaleString("de-DE")} €`, pageWidth - 25, yPos + 2, { align: "right" });
      yPos += 12;

      // Zusätzliche Informationen
      pdf.setFontSize(8);
      pdf.setTextColor(100, 116, 139);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Montagedauer: ca. ${costs.assemblyHours} Stunden`, 25, yPos);
      pdf.text(`Bodenfläche: ${costs.floorArea} m²`, 25, yPos + 4);
      yPos += 12;

      // Grundriss (SVG zu Canvas)
      const previewElement = document.querySelector('[data-pdf-preview]');
      if (previewElement) {
        try {
          const canvas = await html2canvas(previewElement, { 
            backgroundColor: "#0f172a",
            scale: 2
          });
          const imgData = canvas.toDataURL("image/png");
          const imgWidth = pageWidth - 40;
          const imgHeight = (canvas.height * imgWidth) / canvas.width;
          
          // Neue Seite wenn nicht genug Platz
          if (yPos + imgHeight > pageHeight - 30) {
            pdf.addPage();
            yPos = 20;
          }

          pdf.setFontSize(12);
          pdf.setTextColor(51, 65, 85);
          pdf.setFont("helvetica", "bold");
          pdf.text("Grundriss-Vorschau", 20, yPos);
          yPos += 8;

          pdf.addImage(imgData, "PNG", 20, yPos, imgWidth, imgHeight);
          yPos += imgHeight + 10;
        } catch (err) {
          console.warn("Preview konnte nicht gerendert werden:", err);
        }
      }

      // Footer
      const footerY = pageHeight - 15;
      pdf.setFontSize(7);
      pdf.setTextColor(148, 163, 184);
      pdf.setFont("helvetica", "italic");
      pdf.text("Dieses Angebot wurde automatisch erstellt mit ContainerPlan | Alle Preise verstehen sich netto zzgl. MwSt.", pageWidth / 2, footerY, { align: "center" });

      return { pdf, fileName: `${projectName.replace(/[^a-z0-9]/gi, "_")}_${today.replace(/\./g, "-")}.pdf` };
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    toast.info("PDF wird erstellt...");

    try {
      const { pdf, fileName } = await generatePDFBlob();
      pdf.save(fileName);
      toast.success("PDF erfolgreich erstellt!");
    } catch (error) {
      console.error("PDF-Fehler:", error);
      toast.error("Fehler beim Erstellen des PDFs");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailTo.trim()) {
      toast.error("Bitte E-Mail-Adresse eingeben");
      return;
    }

    setIsSending(true);
    toast.info("PDF wird erstellt und versendet...");

    try {
      const { pdf, fileName } = await generatePDFBlob();
      const pdfBlob = pdf.output("blob");
      
      // Upload PDF
      const formData = new FormData();
      formData.append("file", pdfBlob, fileName);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: pdfBlob });

      // E-Mail-Text erstellen
      const emailBody = `
Sehr geehrte Damen und Herren,

anbei erhalten Sie das Angebot für Ihre Container-Konfiguration "${projectName}".

Technische Zusammenfassung:
• Nutzungsart: ${LABELS.usage_type.values[config.usage_type] || config.usage_type}
• Größe: ${config.container_size === "sonder" && config.custom_length ? `${config.custom_length}m × ${config.custom_width}m` : LABELS.container_size.values[config.container_size]}
• Gesamtpreis (netto): ${costs.total.toLocaleString("de-DE")} €

Die detaillierte Kostenaufstellung sowie alle technischen Spezifikationen finden Sie im angehängten PDF-Dokument.

PDF-Download: ${file_url}

Bei Fragen stehen wir Ihnen gerne zur Verfügung.

Mit freundlichen Grüßen
Ihr ContainerPlan Team
      `.trim();

      // E-Mail senden
      await base44.integrations.Core.SendEmail({
        to: emailTo.trim(),
        subject: emailSubject,
        body: emailBody
      });

      toast.success(`PDF erfolgreich an ${emailTo} versendet!`);
      setShowEmailDialog(false);
      setEmailTo("");
    } catch (error) {
      console.error("Fehler beim Versenden:", error);
      toast.error("Fehler beim Versenden der E-Mail");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <Button
        onClick={handleDownload}
        disabled={isGenerating}
        variant="outline"
        size="sm"
        className="border-amber-600 text-amber-400 hover:bg-amber-400/10 hover:text-amber-300"
      >
        <Download className="w-4 h-4 mr-1.5" />
        {isGenerating ? "Erstellt..." : "PDF Download"}
      </Button>
      
      <Button
        onClick={() => setShowEmailDialog(true)}
        disabled={isGenerating}
        variant="outline"
        size="sm"
        className="border-blue-600 text-blue-400 hover:bg-blue-400/10 hover:text-blue-300"
      >
        <Mail className="w-4 h-4 mr-1.5" />
        Per E-Mail senden
      </Button>

      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>PDF per E-Mail versenden</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Empfänger E-Mail-Adresse *</Label>
              <Input
                type="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                placeholder="kunde@firma.de"
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                onKeyDown={(e) => e.key === "Enter" && handleSendEmail()}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Betreff</Label>
              <Input
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="bg-slate-800 border-slate-600 text-white"
              />
            </div>
            <div className="text-xs text-slate-400 bg-slate-800/50 p-3 rounded-lg">
              Das PDF-Dokument wird automatisch erstellt und als Anhang mit einem Download-Link versendet.
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEmailDialog(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleSendEmail}
              disabled={isSending || !emailTo.trim()}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              {isSending ? "Wird versendet..." : "Senden"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}