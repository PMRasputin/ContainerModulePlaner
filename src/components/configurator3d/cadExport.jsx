import { CONTAINER_DIMS_3D } from "./calculator3d";

/**
 * Generates a DXF file (2D floor plan) from a 3D container config.
 */
export function generateDXF(config) {
  const dims = CONTAINER_DIMS_3D[config.size] || CONTAINER_DIMS_3D["20ft"];
  const { L, W, H } = dims;
  const scale = 1000; // meters → mm in DXF
  const Lmm = L * scale;
  const Wmm = W * scale;

  const lines = [];

  const header = `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n0\nENDSEC\n`;

  lines.push(header);
  lines.push(`0\nSECTION\n2\nENTITIES\n`);

  // Outer walls (floor plan rectangle)
  const rectPoints = [
    [0, 0], [Lmm, 0], [Lmm, Wmm], [0, Wmm], [0, 0]
  ];
  for (let i = 0; i < rectPoints.length - 1; i++) {
    lines.push(dxfLine(rectPoints[i], rectPoints[i + 1], "WALLS"));
  }

  // Doors (on front wall, each ~900mm wide)
  const doorCount = config.doors_count || 1;
  const doorW = 900;
  const doorSpacing = Lmm / (doorCount + 1);
  for (let i = 0; i < doorCount; i++) {
    const x = doorSpacing * (i + 1);
    lines.push(dxfLine([x, 0], [x + doorW, 0], "DOORS"));
    lines.push(dxfArc(x, 0, doorW, 0, 90, "DOORS")); // swing arc
  }

  // Windows (on back wall)
  const winCount = config.windows_count || 0;
  const winW = 600;
  const winSpacing = Lmm / (winCount + 1);
  for (let i = 0; i < winCount; i++) {
    const x = winSpacing * (i + 1);
    lines.push(dxfLine([x, Wmm - 50], [x + winW, Wmm - 50], "WINDOWS"));
    lines.push(dxfLine([x, Wmm + 50], [x + winW, Wmm + 50], "WINDOWS"));
  }

  // Inner walls (partitions across width)
  const innerWalls = config.extra_inner_walls || 0;
  const wallSpacing = Lmm / (innerWalls + 1);
  for (let i = 0; i < innerWalls; i++) {
    const x = wallSpacing * (i + 1);
    lines.push(dxfLine([x, 0], [x, Wmm], "INNER_WALLS"));
  }

  // Dimension annotations
  lines.push(dxfText(Lmm / 2, -300, `L=${L}m`, "DIMENSIONS"));
  lines.push(dxfText(-300, Wmm / 2, `W=${W}m`, "DIMENSIONS"));
  lines.push(dxfText(Lmm / 2, Wmm + 200, `H=${H}m`, "DIMENSIONS"));

  lines.push(`0\nENDSEC\n0\nEOF\n`);

  return lines.join("");
}

/**
 * Generates a Wavefront OBJ file (3D wireframe) from a 3D container config.
 */
export function generateOBJ(config) {
  const dims = CONTAINER_DIMS_3D[config.size] || CONTAINER_DIMS_3D["20ft"];
  const { L, W, H } = dims;

  const vertices = [];
  const faces = [];
  let vIdx = 1;

  function addBox(x0, y0, z0, x1, y1, z1) {
    const base = vIdx;
    vertices.push(`v ${x0} ${y0} ${z0}`);
    vertices.push(`v ${x1} ${y0} ${z0}`);
    vertices.push(`v ${x1} ${y1} ${z0}`);
    vertices.push(`v ${x0} ${y1} ${z0}`);
    vertices.push(`v ${x0} ${y0} ${z1}`);
    vertices.push(`v ${x1} ${y0} ${z1}`);
    vertices.push(`v ${x1} ${y1} ${z1}`);
    vertices.push(`v ${x0} ${y1} ${z1}`);
    vIdx += 8;

    const b = base;
    faces.push(
      `f ${b} ${b+1} ${b+2} ${b+3}`,      // bottom
      `f ${b+4} ${b+5} ${b+6} ${b+7}`,    // top
      `f ${b} ${b+1} ${b+5} ${b+4}`,      // front
      `f ${b+2} ${b+3} ${b+7} ${b+6}`,    // back
      `f ${b} ${b+3} ${b+7} ${b+4}`,      // left
      `f ${b+1} ${b+2} ${b+6} ${b+5}`     // right
    );
  }

  const t = 0.05; // wall thickness 5cm

  // Floor slab
  addBox(0, 0, 0, L, W, t);
  // Ceiling
  addBox(0, 0, H - t, L, W, H);
  // Front wall
  addBox(0, 0, 0, L, t, H);
  // Back wall
  addBox(0, W - t, 0, L, W, H);
  // Left wall
  addBox(0, 0, 0, t, W, H);
  // Right wall
  addBox(L - t, 0, 0, L, W, H);

  // Corner columns
  const colSize = 0.1;
  const corners = [[0, 0], [L - colSize, 0], [0, W - colSize], [L - colSize, W - colSize]];
  corners.forEach(([cx, cy]) => addBox(cx, cy, 0, cx + colSize, cy + colSize, H));

  // Inner partition walls
  const innerWalls = config.extra_inner_walls || 0;
  const spacing = L / (innerWalls + 1);
  for (let i = 0; i < innerWalls; i++) {
    const x = spacing * (i + 1);
    addBox(x, t, t, x + t, W - t, H - t);
  }

  const lines = [
    `# ContainerPlan OBJ Export`,
    `# Size: ${config.size}  L=${L}m W=${W}m H=${H}m`,
    `# Generated: ${new Date().toISOString()}`,
    ``,
    `o Container_${config.size}`,
    ``,
    ...vertices,
    ``,
    ...faces,
  ];

  return lines.join("\n");
}

// ── DXF helper primitives ─────────────────────────────────────────────────────

function dxfLine([x1, y1], [x2, y2], layer = "0") {
  return `0\nLINE\n8\n${layer}\n10\n${x1}\n20\n${y1}\n30\n0\n11\n${x2}\n21\n${y2}\n31\n0\n`;
}

function dxfArc(cx, cy, r, startAngle, endAngle, layer = "0") {
  return `0\nARC\n8\n${layer}\n10\n${cx}\n20\n${cy}\n30\n0\n40\n${r}\n50\n${startAngle}\n51\n${endAngle}\n`;
}

function dxfText(x, y, text, layer = "0") {
  return `0\nTEXT\n8\n${layer}\n10\n${x}\n20\n${y}\n30\n0\n40\n150\n1\n${text}\n`;
}

export function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}