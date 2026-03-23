/**
 * Vordefinierte Modulkombinationen für Gebäude
 * 16 professionelle Templates für verschiedene Nutzungsszenarien
 */

export const MODULE_COMBINATIONS = {
  // === EINZELBÜROS ===
  single_office: {
    id: "single_office",
    name: "Einzelbüro",
    description: "Kompaktes Büro für 1-2 Personen",
    category: "Büro & Verwaltung",
    typical_use: "Einzelarbeitsplatz, Kleinunternehmen",
    module_count: 1,
    modules: [{ moduleType: "6m", posX: 0, posY: 0, level: 0 }],
    space_distribution: {
      description: "1 offener Büroraum",
      layout: "6m Modul mit Tür- und Fensterbereich",
      rooms: [{ name: "Büro", size: "14,6 m²", description: "Arbeitsplatz & Stauraum" }],
    },
    doors_windows: {
      doors: 1,
      door_description: "Eingangstür",
      windows: 2,
      window_description: "Seitenlicht für natürliche Beleuchtung",
    },
    floor_area: 14.64,
    levels: 1,
    price_range: "€15.200 - €18.500",
  },

  double_office: {
    id: "double_office",
    name: "Doppelbüro",
    description: "Zwei getrennte Büroräume nebeneinander",
    category: "Büro & Verwaltung",
    typical_use: "2 Arbeitsplätze, Separate Nutzung",
    module_count: 2,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "2 getrennte Büorbereiche mit Verbindung",
      layout: "2×6m linear, innere Verbindungstür möglich",
      rooms: [
        { name: "Büro 1", size: "14,6 m²", description: "Arbeitsplatz 1" },
        { name: "Büro 2", size: "14,6 m²", description: "Arbeitsplatz 2" },
      ],
    },
    doors_windows: {
      doors: 2,
      door_description: "1 Eingang + 1 innere Verbindungstür",
      windows: 4,
      window_description: "Belichtung für beide Räume",
    },
    floor_area: 29.28,
    levels: 1,
    price_range: "€30.400 - €37.000",
  },

  open_office: {
    id: "open_office",
    name: "Großraumbüro",
    description: "Offener Büroraum für Teams",
    category: "Büro & Verwaltung",
    typical_use: "6-10 Mitarbeiter, Open-Plan-Konzept",
    module_count: 3,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "1 großer offener Arbeitsbereich",
      layout: "18m Länge, flexible Arbeitsplatzanordnung",
      rooms: [
        { name: "Großraum", size: "43,9 m²", description: "Mehrere Arbeitsplätze, Besprechungen" },
      ],
    },
    doors_windows: {
      doors: 1,
      door_description: "1 Haupteingang",
      windows: 12,
      window_description: "Maximale Tageslichtnutzung",
    },
    floor_area: 43.92,
    levels: 1,
    price_range: "€45.600 - €55.500",
  },

  office_meeting: {
    id: "office_meeting",
    name: "Büro mit Besprechungsraum",
    description: "Arbeitsbereich + Meeting-Raum",
    category: "Büro & Verwaltung",
    typical_use: "Verwaltung, Kundenmeetings, Projektteams",
    module_count: 3,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "2 Räume: Büro + Meeting",
      layout: "3×6m mit zentraler Aufteilung",
      rooms: [
        { name: "Bürofläche", size: "21,9 m²", description: "Arbeitsplätze" },
        { name: "Besprechungsraum", size: "21,9 m²", description: "Meeting-Tisch & Präsentation" },
      ],
    },
    doors_windows: {
      doors: 2,
      door_description: "Eingang + Meeting-Tür",
      windows: 8,
      window_description: "Rundum-Belichtung",
    },
    floor_area: 43.92,
    levels: 1,
    price_range: "€50.000 - €60.000",
  },

  office_reception: {
    id: "office_reception",
    name: "Büro mit Empfang",
    description: "Empfangsbereich + Büro + Nebenraum",
    category: "Büro & Verwaltung",
    typical_use: "Kundenkontakt, Verwaltung, Dienstleistungen",
    module_count: 4,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "3m", posX: 15, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "3-Zonen: Empfang, Büro, Nebenraum",
      layout: "21m lineare Anordnung",
      rooms: [
        { name: "Empfang", size: "14,6 m²", description: "Kundenbereich & Anmeldung" },
        { name: "Büro", size: "14,6 m²", description: "Arbeitsplätze" },
        { name: "Nebenraum", size: "14,6 m²", description: "Berufung/Lagerung" },
        { name: "Teeküche", size: "7,3 m²", description: "Erfrischungen" },
      ],
    },
    doors_windows: {
      doors: 3,
      door_description: "Haupteingang, Bürozugang, Nebenraum",
      windows: 10,
      window_description: "Großzügige Belichtung aller Bereiche",
    },
    floor_area: 51.15,
    levels: 1,
    price_range: "€65.000 - €80.000",
  },

  // === BAUSTELLENBÜROS ===
  site_office_small: {
    id: "site_office_small",
    name: "Baustellenbüro klein",
    description: "Kompaktes Bauleiter-Büro",
    category: "Baustelle",
    typical_use: "Bauleitung, Projekt-Management",
    module_count: 1,
    modules: [{ moduleType: "6m", posX: 0, posY: 0, level: 0 }],
    space_distribution: {
      description: "1 Arbeitsraum mit Planbereich",
      layout: "6m Modul, Tisch + Schränke",
      rooms: [{ name: "Büro/Planung", size: "14,6 m²", description: "Schreibtisch, Pläne, Stauraum" }],
    },
    doors_windows: {
      doors: 1,
      door_description: "Eingangstür",
      windows: 2,
      window_description: "Übersicht über Baustelle",
    },
    floor_area: 14.64,
    levels: 1,
    price_range: "€12.000 - €15.000",
  },

  site_office_large: {
    id: "site_office_large",
    name: "Baustellenbüro groß",
    description: "Büro + Besprechungsraum für Projektteam",
    category: "Baustelle",
    typical_use: "Projektteam, Baubesprechungen",
    module_count: 3,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Büro + Besprechung + Technik",
      layout: "18m, funktional für Bauabläufe",
      rooms: [
        { name: "Bauleiter-Büro", size: "14,6 m²", description: "Management & Planung" },
        { name: "Besprechungsraum", size: "14,6 m²", description: "Baubesprechungen" },
        { name: "Lager/Tech", size: "14,6 m²", description: "Pläne, Dokumente, Geräte" },
      ],
    },
    doors_windows: {
      doors: 3,
      door_description: "3x Türen für Bereiche",
      windows: 8,
      window_description: "Rundum-Einsicht",
    },
    floor_area: 43.92,
    levels: 1,
    price_range: "€40.000 - €50.000",
  },

  // === AUFENTHALTSRÄUME ===
  crew_container: {
    id: "crew_container",
    name: "Mannschaftscontainer",
    description: "Aufenthaltsraum für Mitarbeiter",
    category: "Aufenthaltsraum",
    typical_use: "Pausen, Kantine, Sozialraum",
    module_count: 2,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Offener Aufenthaltsbereich",
      layout: "12m, Tische & Bänke",
      rooms: [
        { name: "Aufenthaltsraum", size: "29,3 m²", description: "Pausenbereich für Mitarbeiter" },
      ],
    },
    doors_windows: {
      doors: 1,
      door_description: "1 großer Eingang",
      windows: 6,
      window_description: "Belüftung & Licht",
    },
    floor_area: 29.28,
    levels: 1,
    price_range: "€25.000 - €32.000",
  },

  site_complex: {
    id: "site_complex",
    name: "Baustellenanlage",
    description: "Komplette Baustellen-Infrastruktur",
    category: "Baustelle",
    typical_use: "Größere Baustellen, mehrere Funktionen",
    module_count: 6,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 }, // Büro
      { moduleType: "6m", posX: 6, posY: 0, level: 0 }, // Aufenthaltsraum
      { moduleType: "3m", posX: 12, posY: 0, level: 0 }, // WC
      { moduleType: "3m", posX: 15, posY: 0, level: 0 }, // Waschraum
      { moduleType: "6m", posX: 0, posY: 3, level: 0 }, // Lager 1
      { moduleType: "6m", posX: 6, posY: 3, level: 0 }, // Lager 2
    ],
    space_distribution: {
      description: "Komplettes Baustellen-Setup",
      layout: "Büro + Sozial + Sanitär + Lager",
      rooms: [
        { name: "Büro", size: "14,6 m²", description: "Bauleitung" },
        { name: "Aufenthaltsraum", size: "14,6 m²", description: "Mitarbeiter-Pause" },
        { name: "WC", size: "7,3 m²", description: "Toiletten" },
        { name: "Waschraum", size: "7,3 m²", description: "Hygiene" },
        { name: "Lager", size: "29,3 m²", description: "Material & Geräte" },
      ],
    },
    doors_windows: {
      doors: 6,
      door_description: "Zugänge für alle Bereiche",
      windows: 12,
      window_description: "Belüftung & Licht",
    },
    floor_area: 73.2,
    levels: 1,
    price_range: "€85.000 - €110.000",
  },

  // === SANITÄR ===
  sanitary_module: {
    id: "sanitary_module",
    name: "Sanitärmodul",
    description: "Kompakte WC & Waschanlage",
    category: "Sanitär",
    typical_use: "Baustelle, kleine Anlage",
    module_count: 1,
    modules: [{ moduleType: "3m", posX: 0, posY: 0, level: 0 }],
    space_distribution: {
      description: "WC + Waschbecken",
      layout: "3m Modul, funktional",
      rooms: [
        { name: "Sanitär", size: "7,3 m²", description: "1-2 Toiletten + Handwasch" },
      ],
    },
    doors_windows: {
      doors: 1,
      door_description: "1 Eingangstür",
      windows: 1,
      window_description: "Fenster für Belüftung",
    },
    floor_area: 7.32,
    levels: 1,
    price_range: "€10.000 - €12.500",
  },

  sanitary_complex: {
    id: "sanitary_complex",
    name: "Sanitäranlage groß",
    description: "Getrennte Sanitärbereiche für viele Personen",
    category: "Sanitär",
    typical_use: "Baustellen, Camps, Events",
    module_count: 3,
    modules: [
      { moduleType: "3m", posX: 0, posY: 0, level: 0 },
      { moduleType: "3m", posX: 3, posY: 0, level: 0 },
      { moduleType: "3m", posX: 6, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Getrennte Herren/Damen-Bereiche + Dusche",
      layout: "9m, funktional für große Gruppen",
      rooms: [
        { name: "Herren-WC", size: "7,3 m²", description: "2-3 Toiletten" },
        { name: "Damen-WC", size: "7,3 m²", description: "2-3 Toiletten" },
        { name: "Dusch/Handwasch", size: "7,3 m²", description: "Duschen & Waschbecken" },
      ],
    },
    doors_windows: {
      doors: 3,
      door_description: "Getrennte Zugänge",
      windows: 4,
      window_description: "Belüftung",
    },
    floor_area: 21.96,
    levels: 1,
    price_range: "€28.000 - €35.000",
  },

  tech_container: {
    id: "tech_container",
    name: "Technikcontainer",
    description: "Technikraum für Elektro, IT, Anlagen",
    category: "Technik",
    typical_use: "Stromversorgung, IT-Infrastruktur, Anlagentechnik",
    module_count: 1,
    modules: [{ moduleType: "6m", posX: 0, posY: 0, level: 0 }],
    space_distribution: {
      description: "1 Technikraum mit Schränken",
      layout: "6m, Stromverteiler & Schränke",
      rooms: [
        { name: "Technikraum", size: "14,6 m²", description: "Schaltschränke, Server, Anlagen" },
      ],
    },
    doors_windows: {
      doors: 2,
      door_description: "2 Türen für Belüftung & Zugang",
      windows: 2,
      window_description: "Minimal für Sicherheit",
    },
    floor_area: 14.64,
    levels: 1,
    price_range: "€18.000 - €22.000",
  },

  // === BÜROGEBÄUDE ===
  office_building_small: {
    id: "office_building_small",
    name: "Bürogebäude klein",
    description: "Kompaktes Bürogebäude für kleine Unternehmen",
    category: "Büro & Verwaltung",
    typical_use: "Kleinbetrieb, Handwerk",
    module_count: 4,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "3m", posX: 15, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "3 Büroräume + Flur/Sozial",
      layout: "21m linear",
      rooms: [
        { name: "Empfang/Verwaltung", size: "14,6 m²", description: "Zentrale Funktion" },
        { name: "Büro 1", size: "14,6 m²", description: "Geschäftsführung/Leitung" },
        { name: "Büro 2", size: "14,6 m²", description: "Team-Büro" },
        { name: "Nebenraum", size: "7,3 m²", description: "Archiv/Lagerung" },
      ],
    },
    doors_windows: {
      doors: 4,
      door_description: "Eingänge & Verbindungen",
      windows: 10,
      window_description: "Belichtung aller Räume",
    },
    floor_area: 51.15,
    levels: 1,
    price_range: "€65.000 - €80.000",
  },

  office_building_medium: {
    id: "office_building_medium",
    name: "Bürogebäude mittel",
    description: "Verwaltungsgebäude mit mehreren Räumen",
    category: "Büro & Verwaltung",
    typical_use: "Mittlere Verwaltung, Behörde",
    module_count: 6,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "6m", posX: 24, posY: 0, level: 0 },
      { moduleType: "3m", posX: 27, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Flur mit mehreren Büros + Nebenräume",
      layout: "30m, professionelle Aufteilung",
      rooms: [
        { name: "Empfang", size: "14,6 m²", description: "Kundenbereich" },
        { name: "Büro 1", size: "14,6 m²", description: "Leitung" },
        { name: "Büro 2-3", size: "29,3 m²", description: "Team-Büros" },
        { name: "Besprechungsraum", size: "14,6 m²", description: "Meetings" },
        { name: "Flur/Sozial", size: "14,6 m²", description: "Zirkulation & Teeküche" },
        { name: "Nebenraum", size: "7,3 m²", description: "Archiv" },
      ],
    },
    doors_windows: {
      doors: 6,
      door_description: "Raumzugänge & Eingang",
      windows: 14,
      window_description: "Großzügige Belichtung",
    },
    floor_area: 73.2,
    levels: 1,
    price_range: "€95.000 - €125.000",
  },

  office_building_two_level: {
    id: "office_building_two_level",
    name: "Zweigeschossiges Büro",
    description: "Zwei-Etagen Bürogebäude für größere Teams",
    category: "Büro & Verwaltung",
    typical_use: "Größere Unternehmen, Multi-Team",
    module_count: 8,
    modules: [
      // Erdgeschoss
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      // Obergeschoss
      { moduleType: "6m", posX: 0, posY: 0, level: 1 },
      { moduleType: "6m", posX: 6, posY: 0, level: 1 },
      { moduleType: "6m", posX: 12, posY: 0, level: 1 },
      { moduleType: "6m", posX: 18, posY: 0, level: 1 },
    ],
    space_distribution: {
      description: "EG: Empfang & Admin / OG: Team-Büros",
      layout: "4x6m je Ebene, mit zentraler Treppe",
      rooms: [
        { name: "EG-Empfang", size: "29,3 m²", description: "Eingangsbereich" },
        { name: "EG-Admin", size: "43,9 m²", description: "Verwaltung" },
        { name: "OG-Büro 1", size: "43,9 m²", description: "Team A" },
        { name: "OG-Büro 2", size: "43,9 m²", description: "Team B" },
      ],
    },
    doors_windows: {
      doors: 8,
      door_description: "Zugänge je Ebene + Treppe",
      windows: 16,
      window_description: "Umfassende Belichtung",
    },
    floor_area: 116.64,
    levels: 2,
    price_range: "€155.000 - €195.000",
  },

  training_center: {
    id: "training_center",
    name: "Schulungsgebäude",
    description: "Schulungs- & Trainingszentrum",
    category: "Bildung",
    typical_use: "Training, Schulungen, Workshops",
    module_count: 6,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "6m", posX: 24, posY: 0, level: 0 },
      { moduleType: "3m", posX: 27, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Großer Schulungsraum + Nebenräume",
      layout: "30m, flexibel für Gruppen",
      rooms: [
        { name: "Schulungsraum", size: "29,3 m²", description: "Großer Unterrichtsraum" },
        { name: "Seminarraum", size: "29,3 m²", description: "Workshops" },
        { name: "Referenten-Büro", size: "14,6 m²", description: "Vorbereitung" },
        { name: "Pausen-/Sozialraum", size: "14,6 m²", description: "Erfrischungen" },
        { name: "Technik/Lager", size: "14,6 m²", description: "AV-Technik & Material" },
        { name: "Teeküche", size: "7,3 m²", description: "Getränke & Snacks" },
      ],
    },
    doors_windows: {
      doors: 5,
      door_description: "Klassenzimmer-Eingänge + Flur",
      windows: 14,
      window_description: "Tafel-freundliche Anordnung",
    },
    floor_area: 109.35,
    levels: 1,
    price_range: "€120.000 - €150.000",
  },

  // === SCHULRÄUME ===
  classroom_standard: {
    id: "classroom_standard",
    name: "Klassenzimmer Standard",
    description: "Unterrichtsraum für 20-30 Schüler",
    category: "Schule",
    typical_use: "Klassenzimmer, Unterricht",
    module_count: 2,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "1 großer Klassenzimmerraum",
      layout: "12m linear, für ca. 30 Schüler",
      rooms: [
        { name: "Klassenzimmer", size: "29,3 m²", description: "Unterrichtsraum mit Tafel & Platz" },
      ],
    },
    doors_windows: {
      doors: 1,
      door_description: "Eingangstür zum Klassenzimmer",
      windows: 8,
      window_description: "Großzügige Fenster für Tageslicht (Unterricht optimiert)",
    },
    floor_area: 29.28,
    levels: 1,
    price_range: "€32.000 - €40.000",
  },

  classroom_with_storage: {
    id: "classroom_with_storage",
    name: "Klassenzimmer + Nebenraum",
    description: "Unterrichtsraum + Lager/Lehrerbereich",
    category: "Schule",
    typical_use: "Unterricht + Materialverwaltung",
    module_count: 3,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "3m", posX: 12, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Klassenzimmer + Lehrerbereich",
      layout: "15m, mit Nebenraum für Material",
      rooms: [
        { name: "Klassenzimmer", size: "29,3 m²", description: "Unterrichtsraum" },
        { name: "Lehrerbereich/Lager", size: "7,3 m²", description: "Material & Büro" },
      ],
    },
    doors_windows: {
      doors: 2,
      door_description: "Haupteingang + Lagerzugang",
      windows: 8,
      window_description: "Maximal Licht für Unterricht",
    },
    floor_area: 36.61,
    levels: 1,
    price_range: "€40.000 - €50.000",
  },

  school_small_complex: {
    id: "school_small_complex",
    name: "Schulcontainer klein",
    description: "2 Klassenzimmer + Flur",
    category: "Schule",
    typical_use: "Kleine Schule, Dependance",
    module_count: 4,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "3m", posX: 15, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "2 Klassenzimmer + Flur/Sanitär",
      layout: "18m, 2 getrennte Klassenzimmer",
      rooms: [
        { name: "Klassenzimmer 1", size: "14,6 m²", description: "Klasse A" },
        { name: "Klassenzimmer 2", size: "14,6 m²", description: "Klasse B" },
        { name: "Flur/Sanitär", size: "21,9 m²", description: "Zirkulation & WC" },
      ],
    },
    doors_windows: {
      doors: 3,
      door_description: "2× Klassenzimmer + Haupteingang",
      windows: 10,
      window_description: "Belichtung beider Klassen",
    },
    floor_area: 51.15,
    levels: 1,
    price_range: "€58.000 - €72.000",
  },

  school_medium_complex: {
    id: "school_medium_complex",
    name: "Schulcontainer mittel",
    description: "Mehrere Klassenzimmer + Lehrerraum",
    category: "Schule",
    typical_use: "Schulzweig, Standort",
    module_count: 8,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "6m", posX: 24, posY: 0, level: 0 },
      { moduleType: "3m", posX: 27, posY: 0, level: 0 },
      { moduleType: "3m", posX: 30, posY: 0, level: 0 },
      { moduleType: "3m", posX: 33, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "4 Klassenzimmer + Flur + Lehrerraum + Sanitär",
      layout: "36m, professionelle Schulanlage",
      rooms: [
        { name: "Klassenzimmer 1-4", size: "58,6 m²", description: "4 Unterrichtsräume" },
        { name: "Lehrerraum", size: "7,3 m²", description: "Lehrerbereich" },
        { name: "Flur/Sanitär", size: "21,9 m²", description: "Zirkulation & Hygiene" },
      ],
    },
    doors_windows: {
      doors: 6,
      door_description: "Klassenzimmer + Flur + Eingang",
      windows: 16,
      window_description: "Großflächige Belichtung",
    },
    floor_area: 87.8,
    levels: 1,
    price_range: "€110.000 - €140.000",
  },

  school_temporary: {
    id: "school_temporary",
    name: "Schulgebäude temporär",
    description: "Komplettes temporäres Schulgebäude",
    category: "Schule",
    typical_use: "Notschule, Übergangslösung, Erweiterung",
    module_count: 15,
    modules: [
      // Klassenzimmer (4x6m)
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "6m", posX: 24, posY: 0, level: 0 },
      // Verwaltung/Lehrerraum
      { moduleType: "6m", posX: 0, posY: 3, level: 0 },
      // Flur
      { moduleType: "6m", posX: 6, posY: 3, level: 0 },
      // Sanitär
      { moduleType: "3m", posX: 12, posY: 3, level: 0 },
      { moduleType: "3m", posX: 15, posY: 3, level: 0 },
      // Mensa/Aufenthaltsraum
      { moduleType: "6m", posX: 18, posY: 3, level: 0 },
      // Lager
      { moduleType: "6m", posX: 24, posY: 3, level: 0 },
      // OG (optional)
      { moduleType: "6m", posX: 0, posY: 0, level: 1 },
      { moduleType: "6m", posX: 6, posY: 0, level: 1 },
      { moduleType: "6m", posX: 12, posY: 0, level: 1 },
      { moduleType: "6m", posX: 18, posY: 0, level: 1 },
    ],
    space_distribution: {
      description: "EG: Klassen + Verwaltung + Sanitär / OG: weitere Klassen",
      layout: "Multi-Zone mit 2 Ebenen möglich",
      rooms: [
        { name: "Klassenzimmer", size: "73,2 m²", description: "5 Unterrichtsräume EG" },
        { name: "Verwaltung", size: "14,6 m²", description: "Direktion & Lehrerraum" },
        { name: "Sanitär", size: "14,6 m²", description: "WC-Anlage" },
        { name: "Mensa", size: "14,6 m²", description: "Pausenraum" },
        { name: "OG-Klassen", size: "58,6 m²", description: "4 weitere Klassen" },
      ],
    },
    doors_windows: {
      doors: 12,
      door_description: "Klassenzimmer + Flur + Ausgänge",
      windows: 24,
      window_description: "Umfassende Belichtung",
    },
    floor_area: 219.3,
    levels: 2,
    price_range: "€280.000 - €350.000",
  },

  // === UNTERKÜNFTE ===
  single_accommodation: {
    id: "single_accommodation",
    name: "Einzelunterkunft",
    description: "Wohnmodul für 2-4 Personen",
    category: "Unterkunft",
    typical_use: "Wohnraum, Arbeiter, Gäste",
    module_count: 1,
    modules: [{ moduleType: "6m", posX: 0, posY: 0, level: 0 }],
    space_distribution: {
      description: "1 Wohnraum mit Sanitär",
      layout: "6m Modul, kompakte Wohneinheit",
      rooms: [
        { name: "Wohnschlafraum", size: "10,0 m²", description: "Betten & Sitzkiste" },
        { name: "Sanitär", size: "4,6 m²", description: "WC & Waschbecken" },
      ],
    },
    doors_windows: {
      doors: 1,
      door_description: "Eingangstür",
      windows: 2,
      window_description: "Belüftung & Licht",
    },
    floor_area: 14.64,
    levels: 1,
    price_range: "€18.000 - €23.000",
  },

  family_module: {
    id: "family_module",
    name: "Familienmodul",
    description: "Wohneinheit mit Schlaf- & Wohnbereich",
    category: "Unterkunft",
    typical_use: "Familien, Betreutes Wohnen",
    module_count: 2,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Wohnbereich + Schlafräume",
      layout: "12m mit Raumteilung",
      rooms: [
        { name: "Wohnzimmer", size: "10,0 m²", description: "Sitzkiste & Esstisch" },
        { name: "Schlafbereich", size: "19,3 m²", description: "Mehrere Betten" },
      ],
    },
    doors_windows: {
      doors: 2,
      door_description: "Eingang + Schlafraum-Zugang",
      windows: 4,
      window_description: "Belichtung aller Räume",
    },
    floor_area: 29.28,
    levels: 1,
    price_range: "€36.000 - €45.000",
  },

  accommodation_small: {
    id: "accommodation_small",
    name: "Unterkunftseinheit klein",
    description: "Mehrere Zimmer mit Gemeinschafts-Sanitär",
    category: "Unterkunft",
    typical_use: "Mehrpersonen-Unterkunft, Flüchtlinge",
    module_count: 4,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "3m", posX: 12, posY: 0, level: 0 },
      { moduleType: "3m", posX: 15, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "2 Schlafräume + Sanitär + Gemeinschafts-Küche",
      layout: "18m mit zentraler Sanitär",
      rooms: [
        { name: "Schlafraum 1", size: "14,6 m²", description: "4-6 Betten" },
        { name: "Schlafraum 2", size: "14,6 m²", description: "4-6 Betten" },
        { name: "Sanitär", size: "7,3 m²", description: "WC & Duschen" },
        { name: "Teeküche", size: "7,3 m²", description: "Grundausstattung" },
      ],
    },
    doors_windows: {
      doors: 4,
      door_description: "Klassenzimmer + Flur",
      windows: 6,
      window_description: "Belichtung Schlafräume",
    },
    floor_area: 43.92,
    levels: 1,
    price_range: "€52.000 - €65.000",
  },

  accommodation_medium: {
    id: "accommodation_medium",
    name: "Unterkunftseinheit mittel",
    description: "Mehrere Schlafräume + Gemeinschaftsraum",
    category: "Unterkunft",
    typical_use: "Gruppenunterkunft, Übergangswohnen",
    module_count: 8,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "3m", posX: 24, posY: 0, level: 0 },
      { moduleType: "3m", posX: 27, posY: 0, level: 0 },
      { moduleType: "3m", posX: 30, posY: 0, level: 0 },
      { moduleType: "3m", posX: 33, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "4 Schlafräume + Gemeinschaftsbereich",
      layout: "36m mit Zentralbereich",
      rooms: [
        { name: "Schlafräume", size: "58,6 m²", description: "4×6m, 4-6 Betten pro Raum" },
        { name: "Gemeinschaftsraum", size: "14,6 m²", description: "Aufenthaltsraum" },
        { name: "Sanitär", size: "7,3 m²", description: "WC & Duschen" },
        { name: "Küche", size: "7,3 m²", description: "Gemeinschaftsküche" },
      ],
    },
    doors_windows: {
      doors: 8,
      door_description: "Raumzugänge + Haupteingang",
      windows: 12,
      window_description: "Belichtung aller Schlafräume",
    },
    floor_area: 87.8,
    levels: 1,
    price_range: "€110.000 - €140.000",
  },

  accommodation_large: {
    id: "accommodation_large",
    name: "Unterkunftsanlage groß",
    description: "Komplexe Unterkunftsanlage mit vielen Einheiten",
    category: "Unterkunft",
    typical_use: "Flüchtlingsheim, Massenunterkunft",
    module_count: 20,
    modules: [
      // Schlafmodule (10×6m)
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "6m", posX: 24, posY: 0, level: 0 },
      { moduleType: "6m", posX: 0, posY: 3, level: 0 },
      { moduleType: "6m", posX: 6, posY: 3, level: 0 },
      { moduleType: "6m", posX: 12, posY: 3, level: 0 },
      { moduleType: "6m", posX: 18, posY: 3, level: 0 },
      { moduleType: "6m", posX: 24, posY: 3, level: 0 },
      // Gemeinschaftsräume (5×3m)
      { moduleType: "3m", posX: 30, posY: 0, level: 0 },
      { moduleType: "3m", posX: 33, posY: 0, level: 0 },
      { moduleType: "3m", posX: 36, posY: 0, level: 0 },
      { moduleType: "3m", posX: 39, posY: 0, level: 0 },
      { moduleType: "3m", posX: 42, posY: 0, level: 0 },
      // Sanitär (3×3m)
      { moduleType: "3m", posX: 30, posY: 3, level: 0 },
      { moduleType: "3m", posX: 33, posY: 3, level: 0 },
      { moduleType: "3m", posX: 36, posY: 3, level: 0 },
      // Verwaltung (2×6m)
      { moduleType: "6m", posX: 45, posY: 0, level: 0 },
      { moduleType: "6m", posX: 45, posY: 3, level: 0 },
    ],
    space_distribution: {
      description: "Schlaf + Sanitär + Küche + Aufenthalt + Verwaltung",
      layout: "Große modulare Anlage, 200-300 Personen",
      rooms: [
        { name: "Schlafräume", size: "146,4 m²", description: "10 Module mit je 30-40 Plätzen" },
        { name: "Sanitäranlagen", size: "21,9 m²", description: "3 Module mit WC/Duschen" },
        { name: "Gemeinschaftsräume", size: "36,6 m²", description: "5 Module für Aufenthaltsnutzung" },
        { name: "Verwaltung", size: "29,3 m²", description: "Büro & Koordination" },
      ],
    },
    doors_windows: {
      doors: 20,
      door_description: "Raumzugänge + Haupteingänge",
      windows: 30,
      window_description: "Großzügige Belüftung",
    },
    floor_area: 234.2,
    levels: 1,
    price_range: "€310.000 - €400.000",
  },

  // === EINSATZBASEN ===
  sleeping_container: {
    id: "sleeping_container",
    name: "Mannschaftscontainer",
    description: "Schlafraum für Einsatzkräfte",
    category: "Einsatz",
    typical_use: "Feuerwehr, THW, Polizei, Rettung",
    module_count: 1,
    modules: [{ moduleType: "6m", posX: 0, posY: 0, level: 0 }],
    space_distribution: {
      description: "1 Schlafsaal mit Sanitär",
      layout: "6m, 4-8 Einsatzkräfte",
      rooms: [
        { name: "Schlafsaal", size: "10,0 m²", description: "Etagenbetten" },
        { name: "Sanitär", size: "4,6 m²", description: "WC & Waschraum" },
      ],
    },
    doors_windows: {
      doors: 1,
      door_description: "Eingangstür",
      windows: 2,
      window_description: "Belüftung",
    },
    floor_area: 14.64,
    levels: 1,
    price_range: "€16.000 - €20.000",
  },

  sleeping_unit: {
    id: "sleeping_unit",
    name: "Schlafcontainer Einheit",
    description: "Mehrere Schlafräume mit zentralem Sanitär",
    category: "Einsatz",
    typical_use: "Kleinere Einsatztruppen",
    module_count: 4,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "3m", posX: 15, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "3 Schlafräume + Zentral-Sanitär",
      layout: "18m mit Zentral-Hygiene",
      rooms: [
        { name: "Schlafraum 1-3", size: "43,9 m²", description: "3×6m, je 8-10 Plätze" },
        { name: "Sanitär", size: "7,3 m²", description: "WC & Duschen" },
      ],
    },
    doors_windows: {
      doors: 4,
      door_description: "Raumzugänge",
      windows: 6,
      window_description: "Belichtung Schlafräume",
    },
    floor_area: 51.15,
    levels: 1,
    price_range: "€62.000 - €78.000",
  },

  operation_base_small: {
    id: "operation_base_small",
    name: "Einsatzbasis klein",
    description: "Schlaf + Kommando + Technikraum",
    category: "Einsatz",
    typical_use: "Katastrophenschutz, mobile Einsatzzentrale",
    module_count: 6,
    modules: [
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "3m", posX: 18, posY: 0, level: 0 },
      { moduleType: "3m", posX: 21, posY: 0, level: 0 },
      { moduleType: "3m", posX: 24, posY: 0, level: 0 },
    ],
    space_distribution: {
      description: "Schlaf + Kommandozentrale + Technik",
      layout: "27m, modulare Einsatzbasis",
      rooms: [
        { name: "Schlafbereich", size: "29,3 m²", description: "2 Schlafsäle" },
        { name: "Kommandostand", size: "14,6 m²", description: "Zentrale & Planung" },
        { name: "Technikraum", size: "7,3 m²", description: "Funk & IT" },
        { name: "Sanitär", size: "7,3 m²", description: "WC & Waschraum" },
        { name: "Teeküche", size: "7,3 m²", description: "Verpflegung" },
      ],
    },
    doors_windows: {
      doors: 6,
      door_description: "Raumzugänge + Haupteingang",
      windows: 8,
      window_description: "Minimale Fenster für Sicherheit",
    },
    floor_area: 73.2,
    levels: 1,
    price_range: "€92.000 - €115.000",
  },

  operation_base_medium: {
    id: "operation_base_medium",
    name: "Einsatzbasis mittel",
    description: "Schlaf + Kommando + Versorgung + Sanitär",
    category: "Einsatz",
    typical_use: "Größere Einsatzstellen, Stab",
    module_count: 10,
    modules: [
      // Schlaf (3×6m)
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      // Kommando (2×6m)
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "6m", posX: 24, posY: 0, level: 0 },
      // Versorgung
      { moduleType: "3m", posX: 30, posY: 0, level: 0 },
      { moduleType: "3m", posX: 33, posY: 0, level: 0 },
      // Sanitär
      { moduleType: "3m", posX: 36, posY: 0, level: 0 },
      { moduleType: "3m", posX: 39, posY: 0, level: 0 },
      // Lager
      { moduleType: "6m", posX: 0, posY: 3, level: 0 },
    ],
    space_distribution: {
      description: "Schlaf + Kommando-Bereich + Verpflegung + Sanitär",
      layout: "42m, professionelle Einsatzanlage",
      rooms: [
        { name: "Schlafbereich", size: "43,9 m²", description: "30-40 Plätze" },
        { name: "Kommandobereich", size: "29,3 m²", description: "Zentrale, Planung, Funk" },
        { name: "Küche/Verpflegung", size: "14,6 m²", description: "Essensausgabe" },
        { name: "Sanitär", size: "14,6 m²", description: "WC & Duschen" },
        { name: "Lager", size: "14,6 m²", description: "Material & Ausrüstung" },
      ],
    },
    doors_windows: {
      doors: 10,
      door_description: "Alle Funktionsbereiche",
      windows: 8,
      window_description: "Begrenzte Fenster",
    },
    floor_area: 116.64,
    levels: 1,
    price_range: "€155.000 - €195.000",
  },

  field_camp: {
    id: "field_camp",
    name: "Feldlager modular",
    description: "Komplexes Feldlager für Großeinsätze",
    category: "Einsatz",
    typical_use: "Massenunterkunft für Einsätze, Hilfseinsätze",
    module_count: 25,
    modules: [
      // Schlaf (12×6m)
      { moduleType: "6m", posX: 0, posY: 0, level: 0 },
      { moduleType: "6m", posX: 6, posY: 0, level: 0 },
      { moduleType: "6m", posX: 12, posY: 0, level: 0 },
      { moduleType: "6m", posX: 18, posY: 0, level: 0 },
      { moduleType: "6m", posX: 24, posY: 0, level: 0 },
      { moduleType: "6m", posX: 30, posY: 0, level: 0 },
      { moduleType: "6m", posX: 0, posY: 3, level: 0 },
      { moduleType: "6m", posX: 6, posY: 3, level: 0 },
      { moduleType: "6m", posX: 12, posY: 3, level: 0 },
      { moduleType: "6m", posX: 18, posY: 3, level: 0 },
      { moduleType: "6m", posX: 24, posY: 3, level: 0 },
      { moduleType: "6m", posX: 30, posY: 3, level: 0 },
      // Kommando (2×6m)
      { moduleType: "6m", posX: 36, posY: 0, level: 0 },
      { moduleType: "6m", posX: 42, posY: 0, level: 0 },
      // Küche (2×6m)
      { moduleType: "6m", posX: 48, posY: 0, level: 0 },
      { moduleType: "6m", posX: 54, posY: 0, level: 0 },
      // Sanitär (4×3m)
      { moduleType: "3m", posX: 36, posY: 3, level: 0 },
      { moduleType: "3m", posX: 39, posY: 3, level: 0 },
      { moduleType: "3m", posX: 42, posY: 3, level: 0 },
      { moduleType: "3m", posX: 45, posY: 3, level: 0 },
      // Verwaltung (2×6m)
      { moduleType: "6m", posX: 48, posY: 3, level: 0 },
      { moduleType: "6m", posX: 54, posY: 3, level: 0 },
      // Medizin (1×3m)
      { moduleType: "3m", posX: 36, posY: 6, level: 0 },
      // Lager (2×6m)
      { moduleType: "6m", posX: 0, posY: 6, level: 0 },
      { moduleType: "6m", posX: 6, posY: 6, level: 0 },
    ],
    space_distribution: {
      description: "Großes modulares Feldlager",
      layout: "Umfangreiche Einsatzanlage, 200-400 Personen",
      rooms: [
        { name: "Schlafbereich", size: "175,7 m²", description: "12 Module, 200+ Plätze" },
        { name: "Kommandobereich", size: "29,3 m²", description: "Zentrale & Planung" },
        { name: "Küche/Kantine", size: "29,3 m²", description: "Großküche & Essensraum" },
        { name: "Sanitär", size: "29,2 m²", description: "4 Sanblöcke" },
        { name: "Verwaltung", size: "29,3 m²", description: "Büros & Personalverwaltung" },
        { name: "Medizin", size: "7,3 m²", description: "Erste Hilfe & Arzt" },
        { name: "Lager", size: "29,3 m²", description: "Material & Ausrüstung" },
      ],
    },
    doors_windows: {
      doors: 25,
      door_description: "Alle Funktionszonen",
      windows: 20,
      window_description: "Begrenzt",
    },
    floor_area: 359.5,
    levels: 1,
    price_range: "€520.000 - €680.000",
  },
};

/**
 * Generator: Erzeugt Modulanordnung aus Kombination
 */
export function generateCombinationModules(combinationId) {
  const combo = MODULE_COMBINATIONS[combinationId];
  if (!combo) {
    throw new Error(`Kombination "${combinationId}" nicht gefunden`);
  }

  // Convert moduleType to module_type für API
  return {
    combination: combinationId,
    combinationName: combo.name,
    modules: combo.modules.map((m) => ({
      type: m.moduleType, // "3m", "6m", "12m"
      position_x: m.posX,
      position_y: m.posY,
      level: m.level || 0,
      rotation: 0,
      is_supporting: m.level === 0 || true,
      status: "valid",
      area: m.moduleType === "3m" ? 9 : m.moduleType === "6m" ? 18 : 36,
    })),
    config: {
      doors_count: combo.doors_windows.doors,
      windows_count: combo.doors_windows.windows,
    },
  };
}

/**
 * Gibt alle Kombinationen kategorisiert zurück
 */
export function getCombinationsByCategory() {
  const categoryMap = {};

  Object.values(MODULE_COMBINATIONS).forEach((combo) => {
    if (!categoryMap[combo.category]) {
      categoryMap[combo.category] = [];
    }
    categoryMap[combo.category].push(combo);
  });

  // Sortiert nach Kategorie
  const order = [
    "Büro & Verwaltung",
    "Baustelle",
    "Aufenthaltsraum",
    "Sanitär",
    "Technik",
    "Bildung",
    "Schule",
    "Unterkunft",
    "Einsatz",
  ];

  return order
    .filter((cat) => categoryMap[cat])
    .map((category) => ({
      category,
      combinations: categoryMap[category],
    }));
}

/**
 * Gibt Kombinationen gefiltert nach Suchbegriff zurück
 */
export function searchCombinations(query) {
  const searchTerm = query.toLowerCase();
  return Object.values(MODULE_COMBINATIONS).filter(
    (combo) =>
      combo.name.toLowerCase().includes(searchTerm) ||
      combo.description.toLowerCase().includes(searchTerm) ||
      combo.typical_use.toLowerCase().includes(searchTerm)
  );
}