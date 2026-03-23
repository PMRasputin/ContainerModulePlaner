import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const user = await base44.auth.me();
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { config, interiorConfig, costs, interiorCosts, projectName } = await req.json();

  const containerLabels = { "10ft": "10ft Container", "20ft": "20ft Container", "40ft": "40ft Container", "sonder": "Sondercontainer" };
  const usageLabels = { buero: "Büro", lager: "Lager", wohnen: "Wohnen", sanitaer: "Sanitär", technik: "Technik" };

  const extras = [];
  if (config.has_electrics) extras.push("Elektroinstallation");
  if (config.has_climate) extras.push("Klimaanlage");
  if (config.has_plumbing) extras.push("Sanitärinstallation");
  if (config.has_fire_protection) extras.push("Brandschutz");
  if (config.has_alarm) extras.push("Alarmanlage");
  if (config.has_solar) extras.push("Solaranlage");

  const interiorItems = [];
  if (interiorConfig.sockets_count > 0) interiorItems.push(`${interiorConfig.sockets_count}x Steckdosen`);
  if (interiorConfig.switches_count > 0) interiorItems.push(`${interiorConfig.switches_count}x Lichtschalter`);
  if (interiorConfig.led_points_count > 0) interiorItems.push(`${interiorConfig.led_points_count}x LED-Punkt`);
  if (interiorConfig.network_sockets > 0) interiorItems.push(`${interiorConfig.network_sockets}x Netzwerkdosen`);
  if (interiorConfig.sinks_count > 0) interiorItems.push(`${interiorConfig.sinks_count}x Waschbecken`);
  if (interiorConfig.wc_count > 0) interiorItems.push(`${interiorConfig.wc_count}x WC`);
  if (interiorConfig.showers_count > 0) interiorItems.push(`${interiorConfig.showers_count}x Dusche`);
  if (interiorConfig.desks_count > 0) interiorItems.push(`${interiorConfig.desks_count}x Schreibtisch`);
  if (interiorConfig.has_kitchen) interiorItems.push("Küchenzeile");
  if (interiorConfig.has_boiler) interiorItems.push("Boiler");

  const prompt = `Du bist ein erfahrener Projektleiter für Containermodulbau. Erstelle einen detaillierten, realistischen Montage- und Zeitplan für folgendes Projekt:

**Projekt:** ${projectName || "Container-Projekt"}
**Containertyp:** ${containerLabels[config.container_size] || config.container_size}
**Nutzung:** ${usageLabels[config.usage_type] || config.usage_type}
**Türen:** ${config.doors_count || 1} | **Fenster:** ${config.windows_count || 0} | **Innenwände:** ${config.inner_walls_count || 0}
**Wandmaterial:** ${config.wall_material} | **Dämmung:** ${config.insulation} | **Boden:** ${config.floor_material} | **Dach:** ${config.roof_type}
**Haustechnik:** ${extras.length > 0 ? extras.join(", ") : "keine"}
**Innenausbau:** Boden: ${interiorConfig.floor_material}, Wandverkleidung: ${interiorConfig.wall_cladding}, Decke: ${interiorConfig.ceiling_type}, Raumlayout: ${interiorConfig.room_layout}
**Innenausbau-Details:** ${interiorItems.length > 0 ? interiorItems.join(", ") : "Basis"}
**Gesamtmontagezeit (Struktur):** ${costs?.assemblyHours || 0} Stunden
**Gesamtmontagezeit (Innenausbau):** ${interiorCosts?.totalHours || 0} Stunden
**Gesamtkosten:** €${((costs?.total || 0) + (interiorCosts?.total || 0)).toLocaleString("de-DE")}

Erstelle einen vollständigen Projektplan mit folgender Struktur (antworte NUR als JSON):
- phases: Array mit Phasen, jede Phase hat:
  - id: eindeutige ID (phase_1, phase_2, ...)
  - name: Phasenname
  - description: kurze Beschreibung
  - duration_days: realistische Dauer in Werktagen
  - workers_needed: benötigte Mitarbeiter
  - category: eine von: "vorbereitung" | "rohbau" | "haustechnik" | "innenausbau" | "abschluss"
  - tasks: Array von Aufgaben, jede mit:
    - name: Aufgabenname
    - duration_hours: Dauer in Stunden
    - workers: benötigte Mitarbeiter
    - dependencies: Array mit IDs abhängiger Aufgaben (leer wenn keine)
    - notes: kurze fachliche Hinweise
  - milestone: optionaler Meilensteinname (wenn Phase abgeschlossen)
- summary:
  - total_calendar_days: Gesamtdauer in Kalendertagen
  - total_working_days: Gesamtdauer in Werktagen
  - peak_workers: maximale gleichzeitige Mitarbeiter
  - critical_path: Array mit den kritischen Phasennamen
  - recommended_start: Empfehlung wann mit der Phase zu beginnen ist
  - risk_factors: Array mit Risikofaktoren als Strings
  - quality_checkpoints: Array mit wichtigen Qualitätsprüfpunkten

Sei präzise, realistisch und berücksichtige deutsche Bauvorschriften und typische Containermodulbau-Abläufe. Plane realistische Puffer ein.`;

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: {
      type: "object",
      properties: {
        phases: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              description: { type: "string" },
              duration_days: { type: "number" },
              workers_needed: { type: "number" },
              category: { type: "string" },
              tasks: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    duration_hours: { type: "number" },
                    workers: { type: "number" },
                    dependencies: { type: "array", items: { type: "string" } },
                    notes: { type: "string" }
                  }
                }
              },
              milestone: { type: "string" }
            }
          }
        },
        summary: {
          type: "object",
          properties: {
            total_calendar_days: { type: "number" },
            total_working_days: { type: "number" },
            peak_workers: { type: "number" },
            critical_path: { type: "array", items: { type: "string" } },
            recommended_start: { type: "string" },
            risk_factors: { type: "array", items: { type: "string" } },
            quality_checkpoints: { type: "array", items: { type: "string" } }
          }
        }
      }
    }
  });

  return Response.json(result);
});