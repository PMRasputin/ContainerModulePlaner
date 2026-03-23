/**
 * Validation rules for container configurations.
 * Each rule returns null (ok) or a conflict object with a fix suggestion.
 */

export function validateConfig(config) {
  const conflicts = [];

  // Sanitär → Elektrik erforderlich
  if (config.has_plumbing && !config.has_electrics) {
    conflicts.push({
      id: "plumbing_needs_electrics",
      severity: "error",
      message: "Sanitär-Installation erfordert zwingend einen Elektroanschluss.",
      fix: { label: "Elektrik automatisch hinzufügen", apply: (c) => ({ ...c, has_electrics: true }) },
    });
  }

  // Klimaanlage → Elektrik erforderlich
  if (config.has_climate && !config.has_electrics) {
    conflicts.push({
      id: "climate_needs_electrics",
      severity: "error",
      message: "Die Klimaanlage benötigt eine Elektrik-Installation.",
      fix: { label: "Elektrik automatisch hinzufügen", apply: (c) => ({ ...c, has_electrics: true }) },
    });
  }

  // Alarmanlage → Elektrik erforderlich
  if (config.has_alarm && !config.has_electrics) {
    conflicts.push({
      id: "alarm_needs_electrics",
      severity: "error",
      message: "Die Alarmanlage erfordert eine Elektrik-Installation.",
      fix: { label: "Elektrik automatisch hinzufügen", apply: (c) => ({ ...c, has_electrics: true }) },
    });
  }

  // Solaranlage → Elektrik empfohlen
  if (config.has_solar && !config.has_electrics) {
    conflicts.push({
      id: "solar_needs_electrics",
      severity: "error",
      message: "Eine Solaranlage erfordert eine Elektrik-Installation für die Einspeisung.",
      fix: { label: "Elektrik automatisch hinzufügen", apply: (c) => ({ ...c, has_electrics: true }) },
    });
  }

  // Sanitärmodul → Sanitär-Installation empfohlen
  if (config.usage_type === "sanitaer" && !config.has_plumbing) {
    conflicts.push({
      id: "sanitaer_type_needs_plumbing",
      severity: "warning",
      message: "Nutzungstyp 'Sanitärmodul' gewählt, aber keine Sanitär-Installation aktiviert.",
      fix: { label: "Sanitär automatisch aktivieren", apply: (c) => ({ ...c, has_plumbing: true }) },
    });
  }

  // Wohncontainer → Dämmung empfohlen
  if (config.usage_type === "wohnen" && config.insulation === "keine") {
    conflicts.push({
      id: "wohnen_needs_insulation",
      severity: "warning",
      message: "Für Wohncontainer wird eine Dämmung dringend empfohlen (Wohnkomfort & Vorschriften).",
      fix: { label: "Standard-Mineralwolle aktivieren", apply: (c) => ({ ...c, insulation: "standard_mineralwolle" }) },
    });
  }

  // Technikmodul → Elektrik empfohlen
  if (config.usage_type === "technik" && !config.has_electrics) {
    conflicts.push({
      id: "technik_needs_electrics",
      severity: "warning",
      message: "Nutzungstyp 'Technikmodul' ohne Elektrik-Installation - technische Geräte benötigen Strom.",
      fix: { label: "Elektrik automatisch hinzufügen", apply: (c) => ({ ...c, has_electrics: true }) },
    });
  }

  // Brandschutz bei größerem Container empfohlen
  if (config.container_size === "40ft" && !config.has_fire_protection) {
    conflicts.push({
      id: "large_container_fire_protection",
      severity: "warning",
      message: "Für 40ft-Container wird Brandschutz aus Sicherheitsgründen empfohlen.",
      fix: { label: "Brandschutz aktivieren", apply: (c) => ({ ...c, has_fire_protection: true }) },
    });
  }

  // Klimaanlage ohne Dämmung
  if (config.has_climate && config.insulation === "keine") {
    conflicts.push({
      id: "climate_without_insulation",
      severity: "warning",
      message: "Klimaanlage ohne Dämmung ist ineffizient – hoher Energieverlust zu erwarten.",
      fix: { label: "Standard-Mineralwolle aktivieren", apply: (c) => ({ ...c, insulation: "standard_mineralwolle" }) },
    });
  }

  return conflicts;
}

export function hasErrors(conflicts) {
  return conflicts.some((c) => c.severity === "error");
}