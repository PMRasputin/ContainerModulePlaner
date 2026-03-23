import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Share2, Copy, Check, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export default function ShareLinkButton({ config }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = buildShareUrl(config);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success("Link kopiert!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="border-slate-600/60 text-slate-400 hover:text-white hover:bg-slate-800 text-xs px-3 py-1.5 h-auto"
      >
        <Share2 className="w-3.5 h-3.5 mr-1.5" />
        Sharing-Link
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="w-4 h-4 text-amber-400" />
              Konfiguration teilen
            </DialogTitle>
          </DialogHeader>

          <div className="py-2 space-y-4">
            <p className="text-sm text-slate-400">
              Dieser Link öffnet die aktuelle 3D-Konfiguration in einem interaktiven
              Web-Viewer – ohne Login oder Account erforderlich.
            </p>

            <div className="flex gap-2">
              <Input
                readOnly
                value={shareUrl}
                className="bg-slate-800 border-slate-600 text-slate-200 text-xs font-mono flex-1"
              />
              <Button
                size="sm"
                onClick={handleCopy}
                className="bg-amber-500 hover:bg-amber-600 text-slate-900 shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>

            {/* Config summary */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-3 text-xs text-slate-400 space-y-1">
              <p className="text-slate-300 font-medium mb-1">Enthaltene Konfiguration:</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                <span>Größe: <span className="text-white">{config.size}</span></span>
                <span>Türen: <span className="text-white">{config.doors_count ?? 1}</span></span>
                <span>Fenster: <span className="text-white">{config.windows_count ?? 0}</span></span>
                <span>Dach: <span className="text-white">{config.roof_type ?? "–"}</span></span>
                <span>Boden: <span className="text-white">{config.floor_material ?? "–"}</span></span>
                <span>Wand: <span className="text-white">{config.wall_cladding ?? "–"}</span></span>
              </div>
            </div>

            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Im neuen Tab öffnen
            </a>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Schließen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function buildShareUrl(config) {
  const params = new URLSearchParams();
  Object.entries(config).forEach(([key, val]) => {
    if (val !== undefined && val !== null) params.set(key, String(val));
  });
  const base = window.location.origin;
  return `${base}/SharedViewer?${params.toString()}`;
}