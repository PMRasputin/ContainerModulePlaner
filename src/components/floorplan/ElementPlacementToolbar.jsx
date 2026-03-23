import React from "react";
import { Zap, Droplets, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Elektro & Sanitär Element Definitionen
export const ELEMENT_TYPES = {
  // Elektrik
  socket: {
    label: "Steckdose",
    icon: "⊕",
    color: "#f59e0b",
    category: "electric",
    size: 20,
  },
  switch: {
    label: "Schalter",
    icon: "◉",
    color: "#f59e0b",
    category: "electric",
    size: 18,
  },
  led_light: {
    label: "LED-Leuchte",
    icon: "⊙",
    color: "#fbbf24",
    category: "electric",
    size: 22,
  },
  // Sanitär
  wc: {
    label: "WC",
    icon: "⬜",
    color: "#0ea5e9",
    category: "sanitary",
    size: 28,
  },
  sink: {
    label: "Waschbecken",
    icon: "⬢",
    color: "#0ea5e9",
    category: "sanitary",
    size: 24,
  },
  shower: {
    label: "Dusche",
    icon: "◆",
    color: "#06b6d4",
    category: "sanitary",
    size: 26,
  },
};

export default function ElementPlacementToolbar({ onSelect, selectedType, onDeselect }) {
  return (
    <div className="bg-slate-900/70 border border-slate-700/50 rounded-xl p-3">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Element platzieren</h3>
        {selectedType && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onDeselect}
            className="h-6 w-6 p-0 text-slate-400 hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {selectedType ? (
        <div className="space-y-2">
          <div className="p-2 bg-slate-800/50 border border-slate-700/50 rounded-lg">
            <p className="text-sm font-medium text-slate-200">
              {ELEMENT_TYPES[selectedType]?.label}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Klicke auf die Wand oder den Grundriss zum Platzieren
            </p>
          </div>
        </div>
      ) : (
        <Tabs defaultValue="electric" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-auto bg-slate-800/50 p-1">
            <TabsTrigger
              value="electric"
              className="flex items-center gap-1.5 text-xs py-1.5 data-[state=active]:bg-amber-400/15 data-[state=active]:text-amber-400"
            >
              <Zap className="w-3 h-3" />
              Elektro
            </TabsTrigger>
            <TabsTrigger
              value="sanitary"
              className="flex items-center gap-1.5 text-xs py-1.5 data-[state=active]:bg-sky-400/15 data-[state=active]:text-sky-400"
            >
              <Droplets className="w-3 h-3" />
              Sanitär
            </TabsTrigger>
          </TabsList>

          <TabsContent value="electric" className="mt-2 space-y-1.5">
            {Object.entries(ELEMENT_TYPES)
              .filter(([_, el]) => el.category === "electric")
              .map(([type, el]) => (
                <Button
                  key={type}
                  onClick={() => onSelect(type)}
                  variant="outline"
                  className="w-full justify-start gap-2 h-8 border-slate-700/50 hover:border-amber-500/50 hover:bg-amber-500/10 text-left"
                >
                  <span className="text-base" style={{ color: el.color }}>
                    {el.icon}
                  </span>
                  <span className="text-xs font-medium text-slate-300">{el.label}</span>
                </Button>
              ))}
          </TabsContent>

          <TabsContent value="sanitary" className="mt-2 space-y-1.5">
            {Object.entries(ELEMENT_TYPES)
              .filter(([_, el]) => el.category === "sanitary")
              .map(([type, el]) => (
                <Button
                  key={type}
                  onClick={() => onSelect(type)}
                  variant="outline"
                  className="w-full justify-start gap-2 h-8 border-slate-700/50 hover:border-sky-500/50 hover:bg-sky-500/10 text-left"
                >
                  <span className="text-base" style={{ color: el.color }}>
                    {el.icon}
                  </span>
                  <span className="text-xs font-medium text-slate-300">{el.label}</span>
                </Button>
              ))}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}