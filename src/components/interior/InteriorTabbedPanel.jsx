import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Layers, Zap, Droplets, Sofa, DoorOpen } from "lucide-react";
import InteriorConfigPanel from "./InteriorConfigPanel";
import ElectricConfigPanel from "./ElectricConfigPanel";
import SanitaryConfigPanel from "./SanitaryConfigPanel";
import OpeningsPanel from "./OpeningsPanel";

export default function InteriorTabbedPanel({ config, onChange, placement, defaultTab = "general" }) {
  const tabMap = { walls: "general", openings: "openings", electric: "electric", sanitary: "sanitary", furniture: "furniture" };
  const initialTab = tabMap[defaultTab] || "general";
  const showAllTabs = !["walls", "openings", "electric", "sanitary", "furniture"].includes(defaultTab);

  return (
    <Tabs defaultValue={initialTab} className="w-full">
      {showAllTabs && (
        <TabsList className="grid w-full grid-cols-5 bg-slate-800/50 border-b border-slate-700/50 rounded-none">
          <TabsTrigger value="general" className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Ausbau</span>
          </TabsTrigger>
          <TabsTrigger value="openings" className="flex items-center gap-1.5">
            <DoorOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Öffnungen</span>
          </TabsTrigger>
          <TabsTrigger value="electric" className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Elektro</span>
          </TabsTrigger>
          <TabsTrigger value="sanitary" className="flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Sanitär</span>
          </TabsTrigger>
          <TabsTrigger value="furniture" className="flex items-center gap-1.5">
            <Sofa className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">Möbel</span>
          </TabsTrigger>
        </TabsList>
      )}

      <TabsContent value="general" className="space-y-1">
        <InteriorConfigPanel config={config} onChange={onChange} hideElectricSanitary />
      </TabsContent>

      <TabsContent value="openings" className="p-3">
        {placement
          ? <OpeningsPanel placement={placement} />
          : <p className="text-xs text-slate-500">Nicht verfügbar</p>
        }
      </TabsContent>

      <TabsContent value="electric" className="space-y-1">
        <ElectricConfigPanel config={config} onChange={onChange} />
      </TabsContent>

      <TabsContent value="sanitary" className="space-y-1">
        <SanitaryConfigPanel config={config} onChange={onChange} />
      </TabsContent>

      <TabsContent value="furniture" className="space-y-1">
        <InteriorConfigPanel config={config} onChange={onChange} showOnlyFurniture />
      </TabsContent>
    </Tabs>
  );
}