# Synchronisierte Projekt-Architektur

## Übersicht

Das neue System bietet **vollständige, automatische Synchronisation** aller Views und Komponenten:

```
┌─────────────────────────────────────────────────────┐
│        useProjectState (ZENTRALER ZUSTAND)          │
├─────────────────────────────────────────────────────┤
│ • project (modules, floorplan, config)              │
│ • isDirty, lastSaved                                │
│ • Automatisches Auto-Save (1s Debounce)             │
└─────────────────────────────────────────────────────┘
         ↓              ↓               ↓
    ┌────────┐  ┌───────────┐  ┌──────────────┐
    │Floorplan│  │   Kosten  │  │  3D Viewer   │
    │  (SVG)  │  │(Live-Calc)│  │ (Live-Render)│
    └────────┘  └───────────┘  └──────────────┘
         ↓              ↓               ↓
    REACT RE-RENDER → ALLE VIEWS AKTUALISIEREN
```

## Intelligente Grundriss-Templates

### Template-Matching (`utils/combinationTemplates.js`)

Automatische Erkennung basierend auf:
- **Kombinationsnummer** (z.B. "office_conference_4_modules")
- **Modulanzahl** (3, 4, 6, 8)
- **Nutzungstyp** (buero, lager, wohnen, sanitaer, technik)

### Verfügbare Templates

#### 1. **openOffice** (3 Module)
- Großer offener Büroraum
- Besprechungszone
- Pausenbereich
```
┌────────────────────────────────────┐
│  Eingng  │  GROSSRAUM BÜRO        │
├──────────┼───────────┬─────────────┤
│          │Besprechung│  Pause     │
└──────────┴───────────┴─────────────┘
```

#### 2. **officeWithMeeting** (4 Module)
- Zwei separate Büros
- Konferenzraum
- Sanitär
- Logischer Flur
```
┌──────────┬────────┬──────────┐
│ Flur/Eing│Büro 1  │Konferenz│
├──────────┼────────┤          │
│ Bad/WC   │Büro 2  │          │
└──────────┴────────┴──────────┘
```

#### 3. **schoolClassroom** (6 Module)
- Zwei Klassenzimmer
- Vorbereitung & Materialraum
- Sanitär
- Zentraler Flur
```
┌────┬──────────┬──────────┐
│    │Klasse 1  │Vorberei- │
│Flur├──────────┤ tung     │
│    │Klasse 2  ├──────────┤
│    │          │Bad/Raum  │
└────┴──────────┴──────────┘
```

#### 4. **accommodation** (4-8 Module)
- 2 Schlafzimmer
- Gemeinschaftsbereich
- Dusch-/Sanitärbereiche
```
┌─────┬──────────────────┐
│Sing │Gemeinschafts-   │
├─────┤bereich          │
│Sing │                  │
├─────┼──────────────────┤
│  Sanitär & WC        │
└─────┴──────────────────┘
```

#### 5. **workshop** (6+ Module)
- Große Arbeitsfläche
- Materiallager
- Bürobereich
```
┌─────────────┬─────────┐
│             │ Büro &  │
│  WERKSTATT  │ Lager   │
│             │         │
└─────────────┴─────────┘
```

## Der useProjectState Hook

### Zentrale API

```javascript
const projectState = useProjectState(projectId);

// Eigenschaften
projectState.project              // {id, name, modules, floorplan, config}
projectState.isDirty              // boolean - unsaved changes
projectState.isLoading            // boolean - async operations
projectState.lastSaved            // Date - last save timestamp

// Berechnete Werte (immer sync)
projectState.totalArea            // Gesamtfläche in m²
projectState.roomCount            // Anzahl Räume
projectState.totalRoomArea        // Summe Raumflächen
projectState.rooms                // Array von Räumen
projectState.costs                // {summary: {...}, materials_summary: [...]}

// Aktionen
await projectState.generateFromCombination(
  combinationId,
  modulesData,
  config,
  usageType
);

projectState.updateFloorplan(newFloorplan);
projectState.addModule(moduleData);
projectState.removeModule(moduleId);
projectState.moveModule(moduleId, x, y, level);
projectState.updateRoom(roomId, updates);
```

## Synchronisation - Wie es funktioniert

### 1. **Automatische Projekt-Generierung**

Nutzer wählt Modulkombination → Template wird erkannt → Intelligent genierter Grundriss

```javascript
// Schritt 1: Template-Auswahl
const template = getTemplateForCombination(
  "office_conference_4",  // Kombinations-ID
  4,                      // Modulanzahl
  "buero"                 // Nutzungstyp
);
// → Ergebnis: TEMPLATES.officeWithMeeting

// Schritt 2: Layout-Generierung
const floorplan = generateFloorplanFromTemplate(
  template,
  modulesData,   // {type: "6m", position_x, ...}
  totalArea      // 72 m²
);

// Schritt 3: Datenbank
await projectState.generateFromCombination(...)
// → Erstellt: ContainerProject, BuildingModules, ConfigVersion
// → Aktualisiert: project state
// → Triggert: Auto-Save
```

### 2. **Auto-Save mit Debounce**

```javascript
// Nutzer macht Änderung
projectState.updateFloorplan(newData);
// → isDirty = true

// Nach 1 Sekunde (Debounce):
// → ConfigVersion erstellt
// → ContainerProject aktualisiert
// → isDirty = false
// → lastSaved aktualisiert
```

### 3. **Vollständige Synchronisation aller Views**

```javascript
// ❌ VORHER (Getrennte Systeme)
- Floorplan aktualisiert
- 2D Preview nicht aktualisiert
- Kosten nicht neu berechnet
- 3D wird manuell triggert

// ✅ NACHHER (Ein Zustand, viele Views)
projectState.updateFloorplan(newData);
// → React re-render
// → SyncedFloorplan: Aktualisiert sich
// → SyncedCostPanel: Kosten neuberechnet
// → 3D Viewer: Live-Update
// → Alle Maße & Dimensionen: aktuell
```

## Komponenten-Integration

### Konfiguriert View

```jsx
function Configurator() {
  const projectState = useProjectState(activeProjectId);
  
  return (
    <>
      {/* Structure View */}
      {activeView === "structure" && (
        <SyncedFloorplan
          floorplan={projectState.project.floorplan}
          totalArea={projectState.totalArea}
          roomCount={projectState.roomCount}
        />
      )}

      {/* Building View */}
      {activeView === "building" && (
        <>
          <SyncedFloorplan {...} />
          <BuildingConfigPanel />
        </>
      )}

      {/* Sidebar - Kosten */}
      <SyncedCostPanel
        costs={projectState.costs}
        isDirty={projectState.isDirty}
      />
    </>
  );
}
```

## Datenfluss-Beispiel

### Szenario: Nutzer verschiebt Modul

```
1. Nutzer zieht Modul auf Canvas
   ↓
2. BuildingConfigPanel triggert:
   projectState.moveModule(moduleId, newX, newY)
   ↓
3. useProjectState Hook:
   - Aktualisiert: project.modules[].position
   - isDirty = true
   - Berechnet Kosten neu
   ↓
4. React Re-Render:
   - SyncedFloorplan: Zeigt neue Position
   - SyncedCostPanel: Neue Kosten
   - 3D Viewer: Updatert Geometrie
   ↓
5. Nach 1s Auto-Save:
   - ConfigVersion erstellt
   - lastSaved aktualisiert
```

## Persistierung

### Datenbank-Schema

```
ContainerProject
├── name
├── usage_type
├── total_cost
└── ...

BuildingModule (pro Projekt)
├── project_id
├── module_type (3m, 6m, 12m)
├── position_x, position_y
├── level
├── rotation
└── status

ConfigVersion (Versionierung)
├── project_id
├── version_number
├── config_json (Konfiguration)
├── elements_json (Floorplan)
├── total_cost
├── is_active
└── timestamp
```

## Performance-Optimierungen

1. **Debounced Auto-Save**: 1 Sekunde Verzögerung
2. **useMemo für Berechnungen**: Kosten nur bei Änderungen
3. **React.memo für Komponenten**: Verhindert unnötige Re-Renders
4. **SVG-Optimierung**: Effizientes Rendering großer Floorplans

## Fehlerbehandlung

```javascript
try {
  await projectState.generateFromCombination(...);
} catch (err) {
  projectState.error  // Enthält Fehler
  // Nutzer wird benachrichtigt
}

// Auto-Save Fehler werden geloggt, aber nicht fatal
```

## Zukünftige Erweiterungen

- [ ] Floorplan-Editor: Räume direkt zeichnen/verschieben
- [ ] Möblierungsgenerator: Automatische Einrichtung
- [ ] Kollaboratives Bearbeiten: Mehrere Nutzer live
- [ ] Export: PDF, IFC, CAD
- [ ] Import: CSV-basierte Raum-Definitionen
- [ ] Versionshistorie: UI zum Vergleichen & Zurückspulen