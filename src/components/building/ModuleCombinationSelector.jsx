import React, { useState } from "react";
import { getCombinationsByCategory } from "./moduleCombinations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Zap, Users, Box, Home, AlertCircle } from "lucide-react";

const CATEGORY_ICONS = {
  "Büro & Verwaltung": Users,
  "Baustelle": AlertCircle,
  "Aufenthaltsraum": Home,
  "Sanitär": AlertCircle,
  "Technik": Box,
  "Bildung": Users,
  "Schule": Users,
  "Unterkunft": Home,
  "Einsatz": AlertCircle,
};

export default function ModuleCombinationSelector({ onSelect, isLoading }) {
  const [selectedCombo, setSelectedCombo] = useState(null);
  const categories = getCombinationsByCategory();

  const handleConfirm = (combo) => {
    onSelect(combo);
    setSelectedCombo(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Zap className="w-5 h-5 text-amber-400" />
        <h2 className="text-lg font-bold text-white">Modulkombinationen</h2>
      </div>

      {categories.map(({ category, combinations }) => {
        const IconComponent = CATEGORY_ICONS[category] || Box;
        return (
          <div key={category} className="space-y-3">
            <div className="flex items-center gap-2 pl-1">
              <IconComponent className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">
                {category}
              </h3>
              <div className="flex-1 h-px bg-gradient-to-r from-amber-400/30 to-transparent" />
            </div>

            <div className="grid grid-cols-1 gap-3">
              {combinations.map((combo) => (
                <CombinationCard
                  key={combo.id}
                  combo={combo}
                  isSelected={selectedCombo?.id === combo.id}
                  onSelect={() => setSelectedCombo(combo)}
                  onConfirm={() => handleConfirm(combo)}
                  isLoading={isLoading}
                />
              ))}
            </div>
          </div>
        );
      })}

      {/* Detail modal */}
      {selectedCombo && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
          onClick={() => setSelectedCombo(null)}
        >
          <Card
            className="w-full max-w-2xl bg-slate-900 border-slate-700 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="border-b border-slate-700/50">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl text-amber-400">{selectedCombo.name}</CardTitle>
                  <CardDescription className="text-slate-400 mt-2">
                    {selectedCombo.description}
                  </CardDescription>
                </div>
                <button
                  onClick={() => setSelectedCombo(null)}
                  className="text-slate-500 hover:text-white text-2xl font-light leading-none"
                >
                  ×
                </button>
              </div>
            </CardHeader>

            <CardContent className="pt-6 space-y-6 max-h-[60vh] overflow-y-auto">
              {/* Übersicht */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <InfoBox label="Module" value={selectedCombo.module_count} />
                <InfoBox label="Ebenen" value={selectedCombo.levels} />
                <InfoBox label="Fläche" value={`${selectedCombo.floor_area} m²`} />
                <InfoBox label="Preis" value={selectedCombo.price_range} />
              </div>

              {/* Typische Nutzung */}
              <div>
                <h4 className="text-sm font-semibold text-slate-300 mb-2">Typische Nutzung</h4>
                <p className="text-sm text-slate-400">{selectedCombo.typical_use}</p>
              </div>

              {/* Raumaufteilung */}
              <div>
                <h4 className="text-sm font-semibold text-slate-300 mb-2">Raumaufteilung</h4>
                <p className="text-xs text-slate-500 mb-3">{selectedCombo.space_distribution.layout}</p>
                <div className="space-y-2">
                  {selectedCombo.space_distribution.rooms.map((room, idx) => (
                    <div key={idx} className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/30">
                      <p className="font-semibold text-slate-200 text-sm">{room.name}</p>
                      <p className="text-xs text-amber-400 mt-1">{room.size}</p>
                      <p className="text-xs text-slate-500 mt-1">{room.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fenster & Türen */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/30">
                  <p className="text-xs text-slate-500 mb-1">Türen</p>
                  <p className="font-semibold text-slate-200">{selectedCombo.doors_windows.doors}×</p>
                  <p className="text-[10px] text-slate-500 mt-1">{selectedCombo.doors_windows.door_description}</p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/30">
                  <p className="text-xs text-slate-500 mb-1">Fenster</p>
                  <p className="font-semibold text-slate-200">{selectedCombo.doors_windows.windows}×</p>
                  <p className="text-[10px] text-slate-500 mt-1">{selectedCombo.doors_windows.window_description}</p>
                </div>
              </div>
            </CardContent>

            {/* Actions */}
            <div className="flex gap-3 p-6 pt-4 border-t border-slate-700/50 bg-slate-900">
              <Button
                variant="outline"
                onClick={() => setSelectedCombo(null)}
                className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
              >
                Abbrechen
              </Button>
              <Button
                onClick={() => handleConfirm(selectedCombo)}
                disabled={isLoading}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold"
              >
                {isLoading ? "Wird geladen..." : "Auswählen & Konfigurieren"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function CombinationCard({ combo, isSelected, onSelect, onConfirm, isLoading }) {
  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSelect();
      }}
      className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
        isSelected
          ? "border-amber-500 bg-amber-500/10"
          : "border-slate-700/50 bg-slate-800/40 hover:border-amber-500/50 hover:bg-slate-800/60"
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <h4 className="font-semibold text-slate-200 text-sm">{combo.name}</h4>
          <p className="text-xs text-slate-500 mt-1">{combo.description}</p>
        </div>
        <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 shrink-0">
          {combo.module_count}× Module
        </Badge>
      </div>

      <div className="flex items-center gap-2 mt-3 text-xs text-slate-400">
        <span>{combo.floor_area} m²</span>
        <span>•</span>
        <span>{combo.doors_windows.doors} Türen</span>
        <span>•</span>
        <span>{combo.doors_windows.windows} Fenster</span>
      </div>

      {isSelected && (
        <div className="mt-3 pt-3 border-t border-amber-500/20">
          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onConfirm();
            }}
            disabled={isLoading}
            className="w-full h-8 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-xs"
          >
            {isLoading ? "Wird geladen..." : "Auswählen & Konfigurieren"}
          </Button>
        </div>
      )}
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-3 text-center border border-slate-700/30">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="font-semibold text-amber-400 text-sm">{value}</p>
    </div>
  );
}