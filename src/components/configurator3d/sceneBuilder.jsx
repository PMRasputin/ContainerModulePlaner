import * as THREE from 'three';

const C_DIMS = {
  '10ft':  [3.0,   2.44, 2.59],
  '20ft':  [6.06,  2.44, 2.59],
  '40ft':  [12.19, 2.44, 2.59],
  'sonder':[6.0,   2.44, 2.59],
};

const INT_FLOOR = {
  vinyl: 0x3730a3, laminat: 0x78716c, industrial: 0x374151,
  tiles: 0x1d4ed8, wood_look: 0x7c2d12,
};
const INT_WALL = {
  none: 0x475569, gipskarton: 0xd4d4d8,
  holzverkleidung: 0x7c3618, stahl: 0x64748b, sandwich: 0x1e3a8a,
};
const INT_CEIL = { standard: 0x1e293b, insulated: 0x0f2840, acoustic: 0x131b2e };

const ROOM_SPLITS_MAP = {
  open:[], two_rooms:[0.5], three_rooms:[0.33,0.67],
  office:[0.65], technical:[0.75], sanitary:[0.75],
};

export function getDims(config) {
  const d = C_DIMS[config.container_size] || C_DIMS['20ft'];
  let L = d[0], W = d[1], H = d[2];
  if (config.container_size === 'sonder' && config.custom_length && config.custom_width) {
    L = config.custom_length; W = config.custom_width;
  }
  return { L, W, H };
}

function getSplits(config) {
  const base = ROOM_SPLITS_MAP[config.room_layout] || [];
  const extra = config.extra_inner_walls || 0;
  if (!extra) return base;
  const tot = base.length + extra;
  return Array.from({ length: tot }, (_, i) => (i + 1) / (tot + 1));
}

function mkBox(size, color, pos, opts = {}) {
  const geo = new THREE.BoxGeometry(...size);
  const mat = new THREE.MeshLambertMaterial({
    color: new THREE.Color(color),
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.opacity != null && opts.opacity < 1,
    opacity: opts.opacity ?? 1,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (opts.shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
  return m;
}

function mkLine(pts, color, opacity = 1) {
  const geo = new THREE.BufferGeometry().setFromPoints(
    pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: opacity < 1, opacity });
  return new THREE.Line(geo, mat);
}

export function disposeGroup(group) {
  group.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose());
    }
  });
}

import { buildSteelFrame, addOpenings } from './SteelFrameBuilder';

// ─── EXTERIOR ────────────────────────────────────────────────────────────────
export function buildExteriorGroup(config, buildPhase = 5, placedElements = []) {
  const { L, W, H } = getDims(config);
  const g = new THREE.Group();
  // Support both exterior_color (main configurator) and facade_color (3D panel)
  const rawColor = config.exterior_color
    ? ({'ral_9002':'#d6d0c4','ral_7035':'#cdd0cc','ral_7016':'#373f43','ral_7021':'#2e3234','ral_9005':'#0e0e10',
        'ral_9010':'#f4f0e8','ral_5010':'#0d4f8b','ral_5002':'#1a3070','ral_5024':'#5f8fa8','ral_6005':'#1e4226',
        'ral_6011':'#617460','ral_6020':'#3b4a3f','ral_3000':'#ab2524','ral_3009':'#6e2e25','ral_8017':'#442f29',
        'ral_1003':'#f0b000','ral_2009':'#e05a00'}[config.exterior_color] || '#6B7B8D')
    : (config.facade_color || '#6B7B8D');
  const faceColor = new THREE.Color(rawColor);

  // Bauphase 1: Nur Stahlgerüst
  if (buildPhase === 1) {
    const frame = buildSteelFrame(L, W, H);
    g.add(frame);
    addOpenings(frame, L, W, H, config.doors_count || 1, config.windows_count || 0);
    return g;
  }

  // Concrete slab (ab Phase 2)
  g.add(mkBox([L + 0.7, 0.12, W + 0.7], 0x1c242e, [0, -0.06, 0]));

  // Bauphase 2: Außenhülle (Wände + Dach, keine Öffnungen)
  if (buildPhase === 2) {
    const bodyGeo = new THREE.BoxGeometry(L, H, W);
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({ color: faceColor }));
    body.position.y = H / 2; body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    
    // Corner columns
    const colMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    for (const [sx, sz] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.07, H + 0.1, 0.07), colMat);
      col.position.set(sx * (L/2 - 0.01), H/2, sz * (W/2 - 0.01));
      g.add(col);
    }
    return g;
  }

  // Main body (ab Phase 3)
  const bodyGeo = new THREE.BoxGeometry(L, H, W);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({ color: faceColor }));
  body.position.y = H / 2; body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  // Corrugation ribs on long walls
  const corrMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.09 });
  const nc = Math.min(Math.ceil(L / 0.38), 34);
  for (let i = 0; i <= nc; i++) {
    const x = -L / 2 + (L / nc) * i;
    for (const z of [W / 2 + 0.001, -(W / 2 + 0.001)]) {
      const pts = [new THREE.Vector3(x, 0.01, z), new THREE.Vector3(x, H, z)];
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), corrMat));
    }
  }

  // Edge highlight
  const edgeLines = new THREE.LineSegments(
    new THREE.EdgesGeometry(bodyGeo),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 })
  );
  edgeLines.position.y = H / 2; g.add(edgeLines);

  // Corner columns
  const colMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  for (const [sx, sz] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.07, H + 0.1, 0.07), colMat);
    col.position.set(sx * (L/2 - 0.01), H/2, sz * (W/2 - 0.01));
    g.add(col);
  }

  // Top/bottom rails
  for (const y of [0.04, H + 0.02]) {
    for (const z of [W/2 - 0.01, -(W/2 - 0.01)]) {
      g.add(mkBox([L, 0.06, 0.06], 0x94a3b8, [0, y, z], { shadow: false }));
    }
  }

  // Bauphase 3: Fenster und Türen hinzufügen
  const showOpenings = buildPhase >= 3;

  // ── Windows & Doors: use placed elements if available, else fall back to count-based ──
  if (showOpenings) {
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.52 });
    const darkFace = new THREE.Color(rawColor).lerp(new THREE.Color(0x000000), 0.38);
    const doorMat  = new THREE.MeshLambertMaterial({ color: darkFace });
    const handleMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });

    const placed = placedElements.filter(e => e.kind === "window" || e.kind === "door");

    if (placed.length > 0) {
      // ── Precise placement from floorplan ─────────────────────────────────
      placed.forEach(el => {
        const wM = (el.kind === "window" ? 1.0 : 0.875); // default widths in m
        // Map 2D wall → 3D position
        // top/bottom walls → z-axis; left/right → x-axis
        // Coordinate mapping: 2D ox+pos*scale → 3D x = -L/2 + pos
        let px = 0, pz = 0, useZ = true;
        switch (el.wall) {
          case "top":    px = -L/2 + el.pos; pz = W/2;  useZ = false; break;
          case "bottom": px = -L/2 + el.pos; pz = -W/2; useZ = false; break;
          case "left":   pz = -W/2 + el.pos; px = -L/2; useZ = true; break;
          case "right":  pz = -W/2 + el.pos; px = L/2;  useZ = true; break;
        }
        if (el.kind === "window") {
          const wy = H * 0.56;
          if (!useZ) {
            g.add(mkBox([wM+0.09, 0.8, 0.07], 0xd4d4d8, [px, wy, pz > 0 ? pz+0.02 : pz-0.02], { shadow: false }));
            const glass = new THREE.Mesh(new THREE.BoxGeometry(wM, 0.7, 0.04), glassMat.clone());
            glass.position.set(px, wy, pz > 0 ? pz+0.05 : pz-0.05); g.add(glass);
          } else {
            g.add(mkBox([0.07, 0.8, wM+0.09], 0xd4d4d8, [px > 0 ? px+0.02 : px-0.02, wy, pz], { shadow: false }));
            const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, wM), glassMat.clone());
            glass.position.set(px > 0 ? px+0.05 : px-0.05, wy, pz); g.add(glass);
          }
        } else {
          const dh = H * 0.88;
          if (!useZ) {
            const door = new THREE.Mesh(new THREE.BoxGeometry(wM, dh, 0.04), doorMat);
            door.position.set(px, dh/2, pz > 0 ? pz+0.02 : pz-0.02); g.add(door);
            g.add(mkBox([wM+0.1, dh+0.09, 0.06], 0x94a3b8, [px, dh/2, pz > 0 ? pz : pz], { shadow: false }));
          } else {
            const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, dh, wM), doorMat);
            door.position.set(px > 0 ? px+0.02 : px-0.02, dh/2, pz); g.add(door);
            g.add(mkBox([0.06, dh+0.09, wM+0.1], 0x94a3b8, [px, dh/2, pz], { shadow: false }));
            const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), handleMat);
            h.rotation.z = Math.PI/2; h.position.set(px > 0 ? px+0.06 : px-0.06, dh*0.45, pz + wM*0.36);
            g.add(h);
          }
        }
      });
    } else {
      // ── Fallback: count-based evenly distributed ────────────────────────
      const nw = Math.min(config.windows_count || 0, 8);
      if (nw > 0) {
        const wsp = L / (nw + 1);
        const ww = Math.max(0.46, Math.min(0.9, wsp * 0.62));
        for (let i = 0; i < nw; i++) {
          const wx = -L/2 + wsp*(i+1), wy = H*0.56, wz = W/2;
          g.add(mkBox([ww+0.09, 0.8, 0.07], 0xd4d4d8, [wx, wy, wz+0.02], { shadow: false }));
          const glass = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.7, 0.04), glassMat.clone());
          glass.position.set(wx, wy, wz + 0.05); g.add(glass);
          g.add(mkLine([[wx, wy-0.35, wz+0.08],[wx, wy+0.35, wz+0.08]], 0xd4d4d8));
          g.add(mkLine([[wx-ww/2, wy, wz+0.08],[wx+ww/2, wy, wz+0.08]], 0xd4d4d8));
        }
      }
      const nd = Math.min(config.doors_count || 0, 4);
      if (nd > 0) {
        const dh = H * 0.88, dw = Math.min(0.8, W / (nd+1) * 0.72);
        const dsp = W / (nd + 1);
        for (let i = 0; i < nd; i++) {
          const dz = -W/2 + dsp*(i+1), dx = L/2 + 0.02;
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.04, dh, dw), doorMat);
          door.position.set(dx, dh/2, dz); g.add(door);
          g.add(mkBox([0.06, dh+0.09, dw+0.1], 0x94a3b8, [dx-0.01, dh/2, dz], { shadow: false }));
          const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 8), handleMat);
          h.rotation.z = Math.PI/2; h.position.set(dx+0.06, dh*0.45, dz + dw*0.36);
          g.add(h);
        }
      }
    }
  }

  // Bauphase 4: Innenausbau würde hier zusätzlich interior-Elemente zeigen
  // (wird in buildPhase >= 4 durch interior-Ansicht dargestellt)

  // Roof (immer ab Phase 2)
  if (buildPhase >= 2 && config.roof_type === 'begruenung') {
    g.add(mkBox([L+0.12, 0.18, W+0.12], 0x4ade80, [0, H+0.09, 0]));
    g.add(mkBox([L+0.1, 0.06, W+0.1], 0x166534, [0, H+0.19, 0], { shadow: false }));
  } else if (buildPhase >= 2 && config.roof_type === 'pultdach') {
    const r = new THREE.Mesh(new THREE.BoxGeometry(L+0.16, 0.1, W+0.16),
      new THREE.MeshLambertMaterial({ color: 0x475569 }));
    r.position.set(0.16, H+0.08, 0); r.rotation.z = 0.13; g.add(r);
  } else if (buildPhase >= 2 && config.roof_type === 'satteldach') {
    const pm = new THREE.MeshLambertMaterial({ color: 0x334155 });
    for (const s of [1,-1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(L+0.16, 0.1, W/2+0.12), pm);
      p.position.set(0, H+0.18, s*(W/4+0.06)); p.rotation.x = -s*0.3; g.add(p);
    }
    g.add(mkBox([L+0.14, 0.12, 0.14], 0x475569, [0, H+0.44, 0], { shadow: false }));
  }

  return g;
}

// ─── INTERIOR ────────────────────────────────────────────────────────────────
export function buildInteriorGroup(config) {
  const { L, W, H } = getDims(config);
  const splits = getSplits(config);
  const g = new THREE.Group();

  const floorC = INT_FLOOR[config.floor_material_interior] ?? INT_FLOOR.vinyl;
  const wallC  = INT_WALL[config.wall_cladding]            ?? INT_WALL.gipskarton;
  const ceilC  = INT_CEIL[config.ceiling_type]             ?? INT_CEIL.standard;

  // Floor
  const floorM = new THREE.Mesh(new THREE.PlaneGeometry(L, W),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(floorC) }));
  floorM.rotation.x = -Math.PI/2; floorM.position.y = 0.005; floorM.receiveShadow = true;
  g.add(floorM);

  // Floor grid
  const glMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.055 });
  for (let x = -L/2; x <= L/2+0.01; x += 0.6)
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0.01, -W/2), new THREE.Vector3(x, 0.01, W/2)
    ]), glMat));
  for (let z = -W/2; z <= W/2+0.01; z += 0.6)
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-L/2, 0.01, z), new THREE.Vector3(L/2, 0.01, z)
    ]), glMat));

  // Ceiling
  const ceilM = new THREE.Mesh(new THREE.PlaneGeometry(L, W),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(ceilC) }));
  ceilM.rotation.x = Math.PI/2; ceilM.position.y = H; g.add(ceilM);

  // Walls
  const wm = () => new THREE.MeshLambertMaterial({ color: new THREE.Color(wallC), side: THREE.DoubleSide });
  const bw = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wm());
  bw.rotation.y = Math.PI/2; bw.position.set(-L/2+0.01, H/2, 0); g.add(bw);
  const sw1 = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wm());
  sw1.position.set(0, H/2, W/2-0.01); g.add(sw1);
  const sw2 = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wm());
  sw2.rotation.y = Math.PI; sw2.position.set(0, H/2, -(W/2-0.01)); g.add(sw2);
  // Front wall (transparent – camera looks in from here)
  const fw = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshLambertMaterial({ color: new THREE.Color(wallC), transparent:true, opacity:0.08, side:THREE.DoubleSide }));
  fw.rotation.y = -Math.PI/2; fw.position.set(L/2-0.01, H/2, 0); g.add(fw);

  // Outer wireframe
  const edgeM = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W)),
    new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 })
  );
  edgeM.position.y = H/2; g.add(edgeM);

  // Inner wall partitions
  splits.forEach(s => {
    const px = -L/2 + L*s;
    const partC = new THREE.Color(wallC).lerp(new THREE.Color(0x000000), 0.22);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(W-0.02, H-0.02),
      new THREE.MeshLambertMaterial({ color: partC, transparent:true, opacity:0.9, side:THREE.DoubleSide }));
    pm.rotation.y = Math.PI/2; pm.position.set(px, H/2, 0); g.add(pm);
    // Door gap marker
    const gapM = new THREE.Mesh(new THREE.PlaneGeometry(0.85, H*0.88),
      new THREE.MeshLambertMaterial({ color: 0x000000, transparent:true, opacity:0.06, side:THREE.DoubleSide }));
    gapM.rotation.y = Math.PI/2; gapM.position.set(px, H*0.44, W*0.2); g.add(gapM);
    // Edge lines
    for (const z of [-W/2, W/2])
      g.add(mkLine([[px,0,z],[px,H,z]], 0x64748b, 0.5));
  });

  // LED strips
  if (config.has_led) {
    const ledM = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const nl = Math.max(1, Math.ceil(L / 1.7));
    for (let i = 0; i < nl; i++) {
      const ls = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.025, 0.07), ledM);
      ls.position.set(-L/2 + (L/(nl+1))*(i+1), H-0.012, 0); g.add(ls);
    }
  }

  // Furniture
  _addFurniture(g, config, L, W, H, splits);
  return g;
}

function _addFurniture(g, config, L, W, H, splits) {
  const allSp = [0, ...splits, 1];
  const rooms = allSp.slice(0,-1).map((s,i) => ({
    xs: -L/2+L*s, xe: -L/2+L*allSp[i+1]
  }));
  const main = rooms[0];
  const last = rooms[rooms.length-1];
  const mid = r => (r.xs+r.xe)/2;

  // Desks
  const dc = Math.min(config.desks_count||0, 5);
  if (dc > 0) {
    const sp = (main.xe-main.xs)/(dc+1);
    for (let i=0;i<dc;i++) {
      const x = main.xs+sp*(i+1), z = W/2-0.36;
      g.add(mkBox([1.1,0.04,0.55], 0x1e3a5f, [x,0.73,z]));
      for (const [ox,oz] of [[-0.5,-0.22],[0.5,-0.22],[-0.5,0.22],[0.5,0.22]])
        g.add(mkBox([0.04,0.73,0.04], 0x0f172a, [x+ox,0.365,z+oz]));
      if (dc<=3) {
        g.add(mkBox([0.48,0.34,0.04], 0x0f172a, [x,0.98,z-0.2]));
        g.add(mkBox([0.1,0.04,0.18], 0x0f172a, [x,0.77,z-0.2]));
      }
    }
  }

  // Shelves
  const sc = Math.min(config.shelves_count||0, 4);
  if (sc > 0) {
    const sp = (main.xe-main.xs)/(sc+1);
    for (let i=0;i<sc;i++) {
      const x = main.xs+sp*(i+1), z = -(W/2-0.16);
      for (let s=0;s<=4;s++) g.add(mkBox([0.38,0.03,0.27], 0x3b2106, [x,s*0.44,z]));
      g.add(mkBox([0.03,1.8,0.27], 0x3b2106, [x-0.18,0.9,z]));
      g.add(mkBox([0.03,1.8,0.27], 0x3b2106, [x+0.18,0.9,z]));
    }
  }

  // Cabinets
  const cc = Math.min(config.cabinets_count||0, 4);
  if (cc > 0) {
    const sp = (main.xe-main.xs)/(cc+1);
    for (let i=0;i<cc;i++) {
      const x = main.xs+sp*(i+1), z = -(W/2-0.28);
      g.add(mkBox([0.7,1.85,0.5], 0x1e3547, [x,0.925,z]));
      g.add(mkBox([0.02,1.7,0.48], 0x0f172a, [x,0.85,z]));
      g.add(mkBox([0.04,0.04,0.04], 0xd97706, [x+0.3,0.9,z-0.26]));
      g.add(mkBox([0.04,0.04,0.04], 0xd97706, [x+0.3,0.9,z+0.26]));
    }
  }

  // Kitchen
  if (config.has_kitchen) {
    const kr = rooms[Math.min(1,rooms.length-1)];
    const kl = Math.min((kr.xe-kr.xs)*0.82, 2.2);
    const kx = mid(kr), kz = W/2-0.36;
    g.add(mkBox([kl,0.88,0.64], 0x1a3028, [kx,0.44,kz]));
    g.add(mkBox([kl+0.04,0.04,0.67], 0x334155, [kx,0.9,kz]));
    g.add(mkBox([0.52,0.06,0.4], 0x4b5563, [kx-kl/2+0.34,0.93,kz-0.02]));
    for (const [ox,oz] of [[0.5,0.1],[0.5,-0.1],[0.8,0.1],[0.8,-0.1]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.025,12),
        new THREE.MeshLambertMaterial({color:0x1f2937}));
      b.position.set(kx+ox,0.92,kz-oz); g.add(b);
    }
  }

  // Bed
  if (config.has_bed) {
    const bx = mid(last), bz = 0;
    g.add(mkBox([1.45,0.44,2.1], 0x2d1e3e, [bx,0.22,bz]));
    g.add(mkBox([1.45,0.28,0.2], 0x1c1535, [bx,0.58,bz-0.95]));
    g.add(mkBox([0.54,0.1,0.4], 0xe2e8f0, [bx-0.38,0.49,bz-0.72]));
    g.add(mkBox([0.54,0.1,0.4], 0xe2e8f0, [bx+0.38,0.49,bz-0.72]));
    g.add(mkBox([1.3,0.08,1.0], 0x3b2b55, [bx,0.47,bz+0.2]));
  }

  // Sink
  if (config.has_sink) {
    const sx = last.xs+0.4, sz = -(W/2-0.3);
    g.add(mkBox([0.55,0.85,0.45], 0x1e3b4a, [sx,0.425,sz]));
    g.add(mkBox([0.42,0.05,0.34], 0x64748b, [sx,0.88,sz]));
  }

  // WC
  if (config.has_wc) {
    const wx = last.xs + (config.has_sink ? 1.0 : 0.5), wz = -(W/2-0.38);
    g.add(mkBox([0.42,0.4,0.22], 0x1e3b4a, [wx,0.85,wz-0.1]));
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.13,0.38,14),
      new THREE.MeshLambertMaterial({color:0x1e3b4a}));
    bowl.position.set(wx, 0.19, wz+0.12); g.add(bowl);
  }

  // Shower
  if (config.has_shower) {
    const offset = (config.has_sink ? 0.6 : 0) + (config.has_wc ? 0.6 : 0);
    const shx = last.xs + offset + 0.6, shz = -(W/2-0.5);
    g.add(mkBox([0.9,0.05,0.9], 0x1e3b4a, [shx,0.025,shz]));
    const glMat = new THREE.MeshLambertMaterial({color:0x7dd3fc, transparent:true, opacity:0.17, side:THREE.DoubleSide});
    const gw1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9,1.95), glMat.clone());
    gw1.position.set(shx, 0.975, -(W/2-0.04)); g.add(gw1);
    const gw2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9,1.95), glMat.clone());
    gw2.rotation.y = Math.PI/2; gw2.position.set(shx+0.45, 0.975, shz); g.add(gw2);
    g.add(mkBox([0.04,0.04,0.2], 0x64748b, [shx-0.4,1.88,shz+0.28]));
  }
}