# Intelligente Grundriss-Generierung & Vollständige Synchronisation

## Was wurde implementiert?

### 🎯 Intelligente Template-Basierte Grundrisse

Beim Auswählen einer Modulkombination wird automatisch ein **funktionaler, sinnvoller Grundriss** generiert:

#### Verfügbare Templates:

| Template | Module | Layout | Ideal für |
|----------|--------|--------|-----------|
| **openOffice** | 3-6 | Großraum + Besprechung + Pause | Teamarbeit |
| **officeWithMeeting** | 4 | Büro 1 + Büro 2 + Konferenz + Sanitär | Verwaltung |
| **schoolClassroom** | 6 | 2 Klassenzimmer + Flur + Vorbereitung | Schulcontainer |
| **accommodation** | 4-8 | Schlafzimmer + Gemeinschaft + Sanitär | Unterkunft |
| **workshop** | 6+ | Arbeitsfläche + Lager + Büro | Handwerk |
| **storage** | any | Reine Lagerfläche | Lagerung |

### 🔄 Vollständige Synchronisation

Ein **zentraler Projektzustand** (`useProjectState`) verwaltet alles:

```
Nutzer änderung:
  ↓
useProjectState Hook (1 Quelle der Wahrheit)
  ├→ project (modules, floorplan, config)
  ├→ costs (Live-Berechnung)
  └→ Auto-Save (1s Debounce)
  ↓
React Re-Render
  ├→ SyncedFloorplan: Grundriss aktualisiert
  ├→ SyncedCostPanel: Kosten neu berechnet
  ├→ 3D Viewer: Live-Update
  └→ Alle Maße & Rauminfos: aktuell
```

### 📊 Was synchronisiert sich automatisch?

- ✅ **Grundriss** - Räume, Positionen, Größen
- ✅ **2D Vorschau** - Container-Visualisierung
- ✅ **3D Vorschau** - Raumgeometrie
- ✅ **Kostenberechnung** - Material, Arbeit, Transport
- ✅ **Raumflächen** - Summen und Einzelflächen
- ✅ **Maßangaben** - Alle Dimensionen
- ✅ **Fenster & Türen** - Automatisch platziert

## Wie funktioniert es praktisch?

### 1️⃣ Nutzer wählt Modulkombination

```
Modulkombinationen Panel
├─ Großraumbüro (3 Module) ✨ Template erkannt
├─ Büro + Besprechung (4 Module) ✨ Template erkannt
└─ Schulcontainer (6 Module) ✨ Template erkannt
```

### 2️⃣ Klick auf "Auswählen & Erzeugen"

```javascript
handleSelectCombination() →
  projectState.generateFromCombination(
    combinationId: "office_meeting",
    modules: [{type: "6m", posX: 0, posY: 0}, ...],
    config: {...},
    usageType: "buero"
  )
```

### 3️⃣ Template-Erkennung

```javascript
getTemplateForCombination(
  "office_meeting",     // Kombinations-ID
  4,                    // Modulanzahl
  "buero"               // Nutzungstyp
)
// → Gibt: TEMPLATES.officeWithMeeting zurück
```

### 4️⃣ Automatische Generierung

```javascript
generateFloorplanFromTemplate(
  template,      // Blaupause für Layout
  modules,       // Modul-Daten
  totalArea      // Gesamtfläche
)
// Erzeugt:
// - 4 intelligente Räume (Flur, Büro 1, Büro 2, Konferenz)
// - Wände (Außen & Innenwände)
// - Öffnungen (Türen & Fenster, intelligent platziert)
```

### 5️⃣ Datenbank-Persistierung

```
ContainerProject
├─ Erstellt mit name, usage_type, status
│
BuildingModule (je Projekt)
├─ module_type: "6m"
├─ position_x, position_y, level
├─ rotation, is_supporting
└─ status: "valid"

ConfigVersion (Versionierung)
├─ config_json: {...}
├─ elements_json: {rooms, walls, openings}
├─ total_cost: 45000
└─ is_active: true
```

### 6️⃣ Live-Synchronisation

```javascript
// Beispiel: Nutzer öffnet Structure View
{activeView === "structure" && (
  <>
    {projectState.project.floorplan && (
      <SyncedFloorplan
        floorplan={projectState.project.floorplan}
        totalArea={projectState.totalArea}
        roomCount={projectState.roomCount}
      />
    )}
  </>
)}

// → SyncedFloorplan reagiert auf alle Änderungen in projectState
// → Zeigt immer aktuelle Daten
```

## Template-Logik im Detail

### Beispiel: "Büro + Besprechung" (4 Module)

**Input:**
- 4× 6m Module
- Nutzungstyp: "buero"
- Gesamtfläche: ~48 m²

**Generierter Grundriss:**

```
┌──────────┬────────────────┐
│ Flur/Eing│ Büro 1        │
├──────────┼────────────────┤
│ Sanitär  │ Büro 2        │
└──────────┴────────────────┘
│ Konferenzraum              │
└────────────────────────────┘
```

**Räume automatisch erzeugt:**
1. **Eingang & Flur** (0.8×2m = ~1.6 m²)
   - Tür: Ja (Haupteingang)
   - Fenster: Ja
2. **Büro 1** (1.1×1m = ~1.1 m²)
   - Tür: Ja (von Flur)
   - Fenster: Ja (Tageslicht)
3. **Büro 2** (1.1×1m = ~1.1 m²)
   - Tür: Ja (von Flur)
   - Fenster: Ja
4. **Konferenzraum** (0.9×2m = ~1.8 m²)
   - Tür: Ja (von Flur)
   - Fenster: Ja (Präsentationen)
5. **Sanitär** (0.6×0.8m = ~0.48 m²)
   - Tür: Ja
   - Fenster: Nein (effizient)

**Wände automatisch erzeugt:**
- 4 Außenwände (Containerrahmen)
- 3 Innenwände (zwischen Räumen)

**Öffnungen automatisch platziert:**
- 5 Türen (an logischen Positionen)
- 4 Fenster (Außenseite)

## API Referenz

### useProjectState Hook

```javascript
import { useProjectState } from "@/hooks/useProjectState";

const projectState = useProjectState(projectId);

// Eigenschaften
projectState.project
  .id                    // Projekt-ID
  .name                  // Projektname
  .modules               // Array von Modul-Objekten
  .floorplan             // {rooms, walls, openings, metadata}
  .config                // Konfiguration

// Berechnete Werte (immer aktuell)
projectState.totalArea        // Gesamtfläche m²
projectState.roomCount        // Anzahl Räume
projectState.totalRoomArea    // Summe Raumflächen
projectState.rooms            // Array von Raum-Objekten
projectState.costs            // {summary, materials_summary}

// Status
projectState.isDirty          // Ungespeicherte Änderungen?
projectState.isLoading        // Async-Operation läuft?
projectState.lastSaved        // Zeitstempel letzte Speicherung

// Aktionen
await projectState.generateFromCombination(
  combinationId,   // z.B. "office_meeting"
  modules,         // Array: [{type, position_x, position_y, ...}]
  config,          // Konfiguration
  usageType        // z.B. "buero"
)

projectState.updateFloorplan(newFloorplan)
projectState.addModule(moduleData)
projectState.removeModule(moduleId)
projectState.moveModule(moduleId, x, y, level)
projectState.updateRoom(roomId, {name, hasWindow, ...})
```

### SyncedFloorplan Component

```javascript
import SyncedFloorplan from "@/components/floorplan/SyncedFloorplan";

<SyncedFloorplan
  floorplan={projectState.project.floorplan}
  totalArea={projectState.totalArea}
  roomCount={projectState.roomCount}
  onRoomSelect={(roomId) => { /* ... */ }}
  selectedRoomId={selectedId}
  onUpdateRoom={(roomId, updates) => { /* ... */ }}
/>

// Zeigt:
// - SVG-Grundriss mit Räumen
// - Stat-Boxen (Raumanzahl, Fläche)
// - Raumliste mit Details
```

### SyncedCostPanel Component

```javascript
import SyncedCostPanel from "@/components/configurator/SyncedCostPanel";

<SyncedCostPanel
  costs={projectState.costs}
  isDirty={projectState.isDirty}
  lastSaved={projectState.lastSaved}
/>

// Zeigt:
// - Kostenaufschlüsselung (Struktur, Material, Arbeit, Transport, Reserve)
// - Fortschrittsbalken
// - Auto-Save Status
```

## Fehlerbehandlung

```javascript
try {
  await projectState.generateFromCombination(...);
} catch (err) {
  console.error("Generation fehlgeschlagen:", err);
  // projectState.error enthält Fehlernachricht
  // Nutzer wird via Toast benachrichtigt
}

// Auto-Save Fehler werden geloggt, stoppen aber nicht den Workflow
```

## Performance

- **Debounced Auto-Save**: 1 Sekunde Verzögerung (verhindert zu häufiges Speichern)
- **React.memo**: Komponenten cachen sich bei gleichen Props
- **useMemo**: Kostenberechnung nur bei Änderungen
- **SVG-Rendering**: Effizient für große Grundrisse

## Was passiert "hinter den Kulissen"?

### Auto-Save Ablauf (nach Nutzer-Änderung)

```
1. isDirty = true
   ↓
2. Warten auf 1 Sekunde (Debounce)
   ↓
3. ContainerProject aktualisieren
   ├─ name
   ├─ total_cost (neu berechnet)
   └─ updated_date
   ↓
4. ConfigVersion erstellen (Versionierung)
   ├─ version_number: 2
   ├─ config_json: aktueller Config
   ├─ elements_json: aktueller Floorplan
   ├─ total_cost
   └─ is_active: true
   ↓
5. isDirty = false
   lastSaved = now
   ↓
6. Versionsverlauf bleibt erhalten!
```

## Wichtig: Nur eine Quelle der Wahrheit

❌ FALSCH: Mehrere States
```javascript
const [floorplan, setFloorplan] = useState();
const [costs, setCosts] = useState();
const [modules, setModules] = useState();
// Problem: Können desynchronisiert werden
```

✅ RICHTIG: Ein Hook
```javascript
const projectState = useProjectState();
// projectState.project.floorplan
// projectState.costs
// projectState.project.modules
// Automatisch synchronisiert!
```

## Nächste Möglichkeiten

1. **Floorplan-Editor**: Räume direkt in UI verschieben/zeichnen
2. **Möblierungsgenerator**: Automatische Möblierung je Raumtyp
3. **Mehrsprachig**: Raumnamen in verschiedenen Sprachen
4. **Export**: PDF, IFC, CAD-Formate
5. **Vergleich**: Alte vs. neue Versionen
6. **Kollab**: Mehrere Nutzer bearbeiten live