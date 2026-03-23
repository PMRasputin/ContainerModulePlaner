import * as THREE from 'three';

// Erzeugt ein offenes Stahlgerüst für den Container (Bauphase 1)
export function buildSteelFrame(L, W, H) {
  const g = new THREE.Group();
  const steelColor = 0xb0b8c0; // Hellgrauer Stahl
  const steelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(steelColor),
    metalness: 0.6,
    roughness: 0.4,
  });

  const beamW = 0.12; // Breite der Träger
  const columnD = 0.14; // Dicke der Eckstützen

  // ──────────────────────────────────────────────────────
  // Eckstützen (4 vertikale Säulen)
  // ──────────────────────────────────────────────────────
  const columnGeo = new THREE.BoxGeometry(columnD, H, columnD);
  const corners = [
    [-L/2, H/2, -W/2],
    [-L/2, H/2,  W/2],
    [ L/2, H/2, -W/2],
    [ L/2, H/2,  W/2],
  ];
  corners.forEach(([x, y, z]) => {
    const col = new THREE.Mesh(columnGeo, steelMat);
    col.position.set(x, y, z);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
  });

  // ──────────────────────────────────────────────────────
  // Bodenrahmen (unten)
  // ──────────────────────────────────────────────────────
  // Längsträger (entlang L-Achse)
  const bottomLongGeo = new THREE.BoxGeometry(L, beamW, beamW);
  for (const z of [-W/2, W/2]) {
    const beam = new THREE.Mesh(bottomLongGeo, steelMat);
    beam.position.set(0, beamW/2, z);
    beam.castShadow = true;
    g.add(beam);
  }
  // Querträger (entlang W-Achse)
  const bottomCrossGeo = new THREE.BoxGeometry(beamW, beamW, W);
  for (const x of [-L/2, L/2]) {
    const beam = new THREE.Mesh(bottomCrossGeo, steelMat);
    beam.position.set(x, beamW/2, 0);
    beam.castShadow = true;
    g.add(beam);
  }
  // Zusätzliche Querträger im Boden (alle ~1.2m)
  const nBottomCross = Math.max(2, Math.floor(L / 1.2));
  const bottomCrossSpacing = L / (nBottomCross + 1);
  for (let i = 1; i <= nBottomCross; i++) {
    const x = -L/2 + bottomCrossSpacing * i;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(beamW, beamW, W), steelMat);
    beam.position.set(x, beamW/2, 0);
    beam.castShadow = true;
    g.add(beam);
  }

  // ──────────────────────────────────────────────────────
  // Dachrahmen (oben)
  // ──────────────────────────────────────────────────────
  // Längsträger (entlang L-Achse)
  const topLongGeo = new THREE.BoxGeometry(L, beamW, beamW);
  for (const z of [-W/2, W/2]) {
    const beam = new THREE.Mesh(topLongGeo, steelMat);
    beam.position.set(0, H - beamW/2, z);
    beam.castShadow = true;
    g.add(beam);
  }
  // Querträger (entlang W-Achse)
  const topCrossGeo = new THREE.BoxGeometry(beamW, beamW, W);
  for (const x of [-L/2, L/2]) {
    const beam = new THREE.Mesh(topCrossGeo, steelMat);
    beam.position.set(x, H - beamW/2, 0);
    beam.castShadow = true;
    g.add(beam);
  }
  // Zusätzliche Querträger im Dach
  const nTopCross = Math.max(2, Math.floor(L / 1.2));
  const topCrossSpacing = L / (nTopCross + 1);
  for (let i = 1; i <= nTopCross; i++) {
    const x = -L/2 + topCrossSpacing * i;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(beamW, beamW, W), steelMat);
    beam.position.set(x, H - beamW/2, 0);
    beam.castShadow = true;
    g.add(beam);
  }

  // ──────────────────────────────────────────────────────
  // Horizontale Rahmen an den Seiten (Mittelträger)
  // ──────────────────────────────────────────────────────
  const midY = H / 2;
  // Längsträger Mitte (L-Achse)
  for (const z of [-W/2, W/2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(L, beamW, beamW), steelMat);
    beam.position.set(0, midY, z);
    beam.castShadow = true;
    g.add(beam);
  }
  // Querträger Mitte (W-Achse)
  for (const x of [-L/2, L/2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(beamW, beamW, W), steelMat);
    beam.position.set(x, midY, 0);
    beam.castShadow = true;
    g.add(beam);
  }

  // ──────────────────────────────────────────────────────
  // Diagonale Verstrebungen (optional, für Stabilität)
  // ──────────────────────────────────────────────────────
  const diagMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(steelColor).lerp(new THREE.Color(0x000000), 0.2),
    metalness: 0.6,
    roughness: 0.4,
  });
  // X-förmige Diagonalen an den kurzen Seiten
  for (const x of [-L/2, L/2]) {
    const diag1 = createDiagonalBeam([x, 0, -W/2], [x, H, W/2], 0.08, diagMat);
    const diag2 = createDiagonalBeam([x, 0, W/2], [x, H, -W/2], 0.08, diagMat);
    g.add(diag1);
    g.add(diag2);
  }

  return g;
}

// Hilfsfunktion: Erzeugt einen diagonalen Balken zwischen zwei Punkten
function createDiagonalBeam(start, end, thickness, material) {
  const [x1, y1, z1] = start;
  const [x2, y2, z2] = end;
  const length = Math.sqrt((x2-x1)**2 + (y2-y1)**2 + (z2-z1)**2);
  const geo = new THREE.CylinderGeometry(thickness/2, thickness/2, length, 8);
  const mesh = new THREE.Mesh(geo, material);
  
  // Position = Mittelpunkt
  mesh.position.set((x1+x2)/2, (y1+y2)/2, (z1+z2)/2);
  
  // Rotation um Achse zwischen Start und End
  const dir = new THREE.Vector3(x2-x1, y2-y1, z2-z1).normalize();
  const axis = new THREE.Vector3(0, 1, 0);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(axis, dir);
  mesh.setRotationFromQuaternion(quaternion);
  
  mesh.castShadow = true;
  return mesh;
}

// Fügt Öffnungen (Türen/Fenster) als Marker-Rahmen hinzu
export function addOpenings(g, L, W, H, doorsCount, windowsCount) {
  const openingMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.2,
  });

  // Türöffnungen (rechte Seite, x = L/2)
  const doorH = H * 0.88;
  const doorW = 0.8;
  const doorSpacing = W / (doorsCount + 1);
  for (let i = 0; i < Math.min(doorsCount, 4); i++) {
    const z = -W/2 + doorSpacing * (i + 1);
    const frame = createOpeningFrame(L/2, doorH/2, z, doorW, doorH, 0.08, openingMat, 'x');
    g.add(frame);
  }

  // Fensteröffnungen (vordere Seite, z = W/2)
  const windowH = 0.7;
  const windowW = 0.9;
  const windowSpacing = L / (windowsCount + 1);
  for (let i = 0; i < Math.min(windowsCount, 8); i++) {
    const x = -L/2 + windowSpacing * (i + 1);
    const frame = createOpeningFrame(x, H * 0.56, W/2, windowW, windowH, 0.08, openingMat, 'z');
    g.add(frame);
  }
}

// Erzeugt einen Rahmen für Tür/Fenster
function createOpeningFrame(x, y, z, w, h, thickness, material, axis) {
  const g = new THREE.Group();
  const t = thickness;
  
  if (axis === 'x') {
    // Rahmen parallel zur Y-Z-Ebene
    g.add(new THREE.Mesh(new THREE.BoxGeometry(t, h, t), material)); // links
    g.children[0].position.set(x, y, z - w/2);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(t, h, t), material)); // rechts
    g.children[1].position.set(x, y, z + w/2);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(t, t, w), material)); // oben
    g.children[2].position.set(x, y + h/2, z);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(t, t, w), material)); // unten
    g.children[3].position.set(x, y - h/2, z);
  } else {
    // Rahmen parallel zur X-Y-Ebene
    g.add(new THREE.Mesh(new THREE.BoxGeometry(t, h, t), material)); // links
    g.children[0].position.set(x - w/2, y, z);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(t, h, t), material)); // rechts
    g.children[1].position.set(x + w/2, y, z);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, t, t), material)); // oben
    g.children[2].position.set(x, y + h/2, z);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, t, t), material)); // unten
    g.children[3].position.set(x, y - h/2, z);
  }
  
  return g;
}