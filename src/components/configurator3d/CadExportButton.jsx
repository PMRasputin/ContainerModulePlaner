import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileDown, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { generateDXF, generateOBJ, downloadFile } from "./cadExport";

export default function CadExportButton({ config }) {
  const [loading, setLoading] = useState(false);

  const handleExport = (format) => {
    setLoading(true);
    toast.info(`${format.toUpperCase()} wird generiert...`);

    try {
      const sizeName = config.size || "20ft";

      if (format === "dxf") {
        const content = generateDXF(config);
        downloadFile(content, `container_${sizeName}_grundriss.dxf`, "application/dxf");
        toast.success("DXF (Grundriss) exportiert");
      } else if (format === "obj") {
        const content = generateOBJ(config);
        downloadFile(content, `container_${sizeName}_3d.obj`, "model/obj");
        toast.success("OBJ (3D-Modell) exportiert");
      }
    } catch (e) {
      toast.error("Export fehlgeschlagen");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          className="border-slate-600/60 text-slate-400 hover:text-white hover:bg-slate-800 text-xs px-3 py-1.5 h-auto"
        >
          <FileDown className="w-3.5 h-3.5 mr-1.5" />
          CAD Export
          <ChevronDown className="w-3 h-3 ml-1" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-slate-900 border-slate-700 text-white min-w-48">
        <DropdownMenuLabel className="text-slate-400 text-xs">Format wählen</DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-slate-700" />
        <DropdownMenuItem
          className="hover:bg-slate-800 cursor-pointer"
          onClick={() => handleExport("dxf")}
        >
          <FileDown className="w-3.5 h-3.5 mr-2 text-amber-400" />
          <div>
            <div className="font-medium text-sm">DXF – Grundriss</div>
            <div className="text-xs text-slate-400">2D-Plan mit Türen, Fenstern, Wänden</div>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="hover:bg-slate-800 cursor-pointer"
          onClick={() => handleExport("obj")}
        >
          <FileDown className="w-3.5 h-3.5 mr-2 text-blue-400" />
          <div>
            <div className="font-medium text-sm">OBJ – 3D-Modell</div>
            <div className="text-xs text-slate-400">Kompatibel mit AutoCAD, Blender, etc.</div>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}