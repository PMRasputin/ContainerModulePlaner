import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Zap, Power, CircuitBoard, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

const COMPONENT_TYPES = {
  light: {
    label: "Beleuchtung",
    icon: Lightbulb,
    color: "text-yellow-400",
    bgColor: "bg-yellow-500/20",
    subtypes: [
      { id: "led_ceiling", label: "LED Decke", wattage: 15, cost: 45 },
      { id: "led_wall", label: "LED Wand", wattage: 10, cost: 35 },
      { id: "led_strip", label: "LED Streifen", wattage: 8, cost: 25 },
    ],
  },
  socket: {
    label: "Steckdose",
    icon: Power,
    color: "text-red-400",
    bgColor: "bg-red-500/20",
    subtypes: [
      { id: "socket_single", label: "Einfach", cost: 15 },
      { id: "socket_double", label: "Doppel", cost: 25 },
      { id: "socket_usb", label: "USB", cost: 35 },
    ],
  },
  switch: {
    label: "Schalter",
    icon: Zap,
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
    subtypes: [
      { id: "switch_light", label: "Lichtschalter", cost: 12 },
      { id: "switch_dimmer", label: "Dimmer", cost: 25 },
      { id: "switch_motion", label: "Bewegungsmelder", cost: 45 },
    ],
  },
  panel: {
    label: "Schaltkasten",
    icon: CircuitBoard,
    color: "text-purple-400",
    bgColor: "bg-purple-500/20",
    subtypes: [
      { id: "panel_main", label: "Hauptschalter", cost: 150 },
    ],
  },
};

const INSTALLATION_COST = 25; // € pro Komponente

export default function ElectricalPlanner({ projectId, floorplanData }) {
  const [components, setComponents] = useState([]);
  const [selectedType, setSelectedType] = useState("light");
  const [selectedSubtype, setSelectedSubtype] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [totalCost, setTotalCost] = useState(0);

  // Lade existierende Komponenten
  useEffect(() => {
    if (projectId) {
      loadComponents();
    }
  }, [projectId]);

  const loadComponents = async () => {
    try {
      const data = await base44.entities.ElectricalComponent.filter({
        project_id: projectId,
      });
      setComponents(data);
      calculateTotalCost(data);
    } catch (error) {
      console.error("Fehler beim Laden der Komponenten:", error);
    }
  };

  const calculateTotalCost = (comps) => {
    const cost = comps.reduce((sum, comp) => {
      const typeData = COMPONENT_TYPES[comp.component_type];
      const subtypeData = typeData?.subtypes?.find((s) => s.id === comp.subtype);
      const unitCost = subtypeData?.cost || 0;
      const installCost = INSTALLATION_COST * comp.quantity;
      return sum + (unitCost + installCost) * comp.quantity;
    }, 0);
    setTotalCost(cost);
  };

  const handlePlaceComponent = async (x, y) => {
    if (!selectedSubtype) {
      toast.error("Bitte Komponententyp wählen");
      return;
    }

    try {
      setIsLoading(true);
      const typeData = COMPONENT_TYPES[selectedType];
      const subtypeData = typeData.subtypes.find((s) => s.id === selectedSubtype);

      const newComponent = {
        project_id: projectId,
        component_type: selectedType,
        subtype: selectedSubtype,
        position_x: x,
        position_y: y,
        quantity: 1,
        wattage: subtypeData.wattage || null,
        unit_cost: subtypeData.cost,
        installation_cost: INSTALLATION_COST,
        notes: "",
      };

      const created = await base44.entities.ElectricalComponent.create(newComponent);
      setComponents([...components, created]);
      calculateTotalCost([...components, created]);
      toast.success(`${typeData.label} platziert`);
    } catch (error) {
      console.error("Fehler beim Platzieren:", error);
      toast.error("Fehler beim Platzieren der Komponente");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteComponent = async (componentId) => {
    try {
      await base44.entities.ElectricalComponent.delete(componentId);
      const updated = components.filter((c) => c.id !== componentId);
      setComponents(updated);
      calculateTotalCost(updated);
      toast.success("Komponente gelöscht");
    } catch (error) {
      console.error("Fehler beim Löschen:", error);
      toast.error("Fehler beim Löschen der Komponente");
    }
  };

  const handleQuantityChange = async (componentId, quantity) => {
    try {
      await base44.entities.ElectricalComponent.update(componentId, { quantity });
      const updated = components.map((c) =>
        c.id === componentId ? { ...c, quantity } : c
      );
      setComponents(updated);
      calculateTotalCost(updated);
    } catch (error) {
      console.error("Fehler beim Aktualisieren:", error);
    }
  };

  const currentTypeData = COMPONENT_TYPES[selectedType];

  return (
    <div className="space-y-6">
      {/* Komponenten-Wähler */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            Elektro-Komponenten platzieren
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Komponenten-Typ wählen */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Komponententyp
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {Object.entries(COMPONENT_TYPES).map(([key, data]) => {
                const Icon = data.icon;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      setSelectedType(key);
                      setSelectedSubtype(null);
                    }}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      selectedType === key
                        ? "border-amber-400 bg-amber-500/10"
                        : "border-slate-600 bg-slate-700/50 hover:border-slate-500"
                    }`}
                  >
                    <Icon className={`w-5 h-5 mx-auto mb-1 ${data.color}`} />
                    <span className="text-xs font-medium text-slate-200">
                      {data.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subtyp wählen */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Variante
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {currentTypeData.subtypes.map((subtype) => (
                <button
                  key={subtype.id}
                  onClick={() => setSelectedSubtype(subtype.id)}
                  className={`p-2 rounded-lg border-2 transition-all text-xs text-center ${
                    selectedSubtype === subtype.id
                      ? `border-amber-400 ${currentTypeData.bgColor}`
                      : "border-slate-600 bg-slate-700/50 hover:border-slate-500"
                  }`}
                >
                  <div className="font-medium text-slate-200">
                    {subtype.label}
                  </div>
                  <div className="text-slate-400 text-[10px]">
                    {subtype.cost}€ + Install.
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 bg-slate-700/50 rounded-lg border border-slate-600 text-sm text-slate-300">
            <p>
              💡 Klicken Sie auf den Grundriss, um die Komponente zu platzieren
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Platzierter Grundriss */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-lg">Grundriss mit Elektro</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <svg
              viewBox="0 0 800 600"
              className="w-full border border-slate-600 rounded bg-slate-950 cursor-crosshair"
              onClick={(e) => {
                if (!selectedSubtype) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                handlePlaceComponent(x, y);
              }}
            >
              {/* Grid */}
              <defs>
                <pattern
                  id="grid"
                  width="50"
                  height="50"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 50 0 L 0 0 0 50"
                    fill="none"
                    stroke="#334155"
                    strokeWidth="0.5"
                  />
                </pattern>
              </defs>
              <rect width="800" height="600" fill="url(#grid)" />

              {/* Komponenten zeichnen */}
              {components.map((comp) => {
                const typeData = COMPONENT_TYPES[comp.component_type];
                const Icon = typeData.icon;
                const x = (comp.position_x / 100) * 800;
                const y = (comp.position_y / 100) * 600;

                const iconMap = {
                  light: "💡",
                  socket: "🔌",
                  switch: "🔘",
                  panel: "⚡",
                };

                return (
                  <g key={comp.id}>
                    <circle
                      cx={x}
                      cy={y}
                      r="15"
                      fill={typeData.bgColor}
                      stroke={typeData.color}
                      strokeWidth="2"
                      className="cursor-pointer hover:r-20 transition-all"
                    />
                    <text
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="20"
                      className="pointer-events-none select-none"
                    >
                      {iconMap[comp.component_type]}
                    </text>
                    {comp.quantity > 1 && (
                      <text
                        x={x + 12}
                        y={y - 12}
                        fontSize="10"
                        fill="#f59e0b"
                        fontWeight="bold"
                        className="pointer-events-none"
                      >
                        ×{comp.quantity}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </CardContent>
      </Card>

      {/* Komponenten-Liste */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between">
            Platzierte Komponenten
            <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">
              {components.length} Stück
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {components.length === 0 ? (
            <p className="text-slate-400 text-center py-8">
              Keine Komponenten platziert
            </p>
          ) : (
            <div className="space-y-3">
              {components.map((comp) => {
                const typeData = COMPONENT_TYPES[comp.component_type];
                const subtypeData = typeData.subtypes.find(
                  (s) => s.id === comp.subtype
                );
                const totalCostItem =
                  (subtypeData.cost + INSTALLATION_COST) * comp.quantity;

                return (
                  <div
                    key={comp.id}
                    className="p-3 bg-slate-700/50 border border-slate-600 rounded-lg flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div
                        className={`w-8 h-8 rounded-lg ${typeData.bgColor} flex items-center justify-center`}
                      >
                        <Zap className={`w-4 h-4 ${typeData.color}`} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-200">
                          {subtypeData.label}
                        </p>
                        <p className="text-xs text-slate-400">
                          Pos: ({comp.position_x.toFixed(1)}, {comp.position_y.toFixed(1)})
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            handleQuantityChange(comp.id, Math.max(1, comp.quantity - 1))
                          }
                          className="px-2 py-1 bg-slate-600 hover:bg-slate-500 rounded text-xs"
                        >
                          −
                        </button>
                        <span className="text-sm font-medium w-6 text-center">
                          {comp.quantity}
                        </span>
                        <button
                          onClick={() =>
                            handleQuantityChange(comp.id, comp.quantity + 1)
                          }
                          className="px-2 py-1 bg-slate-600 hover:bg-slate-500 rounded text-xs"
                        >
                          +
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-amber-400">
                          {totalCostItem.toFixed(2)}€
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteComponent(comp.id)}
                      className="p-2 hover:bg-red-500/20 rounded-lg transition-colors ml-2"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Kostenzusammenfassung */}
      <Card className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/30">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-300 mb-1">Elektro-Kosten</p>
              <p className="text-3xl font-bold text-amber-400">
                {totalCost.toFixed(2)}€
              </p>
            </div>
            <div className="text-right text-sm text-slate-400">
              <p>{components.length} Komponenten</p>
              <p>ø {(totalCost / components.length).toFixed(2)}€ pro Stück</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}