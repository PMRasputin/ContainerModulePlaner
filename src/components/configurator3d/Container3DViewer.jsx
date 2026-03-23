import React, { useRef, useEffect } from "react";
import * as THREE from "three";
import { CONTAINER_DIMS_3D } from "./calculator3d";

// ── color maps ──────────────────────────────────────────────────────────────
// Extended RAL palette (matching ralColors.js hex values → THREE int)
const FACADE_HEX = {
  // legacy 3D-only keys
  steel_gray:  0x78909c,
  // RAL keys from the main configurator
  ral_9002: 0xd6d0c4, ral_7035: 0xcdd0cc, ral_7016: 0x373f43,
  ral_7021: 0x2e3234, ral_9005: 0x0e0e10, ral_9010: 0xf4f0e8,
  ral_5010: 0x0d4f8b, ral_5002: 0x1a3070, ral_5024: 0x5f8fa8,
  ral_6005: 0x1e4226, ral_6011: 0x617460, ral_6020: 0x3b4a3f,
  ral_3000: 0xab2524, ral_3009: 0x6e2e25, ral_8017: 0x442f29,
  ral_1003: 0xf0b000, ral_2009: 0xe05a00,
};
const FLOOR_HEX = {
  vinyl: 0x5c4a3a, laminat: 0x7b5c35, industrial: 0x3d4146,
  tiles: 0x9a9a9a, wood_look: 0x6b4020,
};
const INNER_WALL_HEX = {
  none: 0x334155, gipskarton: 0xddd8cc, holzverkleidung: 0x8b6340,
  stahl: 0x607d8b, sandwich: 0xbababa,
};
const ROOM_SPLITS = {
  open: [], two_rooms: [0.5], three_rooms: [0.33, 0.67],
  office: [0.65], technical: [0.75], sanitary: [0.75],
};

// ── helpers ──────────────────────────────────────────────────────────────────
function m(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function disposeGroup(group) {
  group.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(mat => mat.dispose());
    }
  });
}

import { buildSteelFrame, addOpenings } from './SteelFrameBuilder';

// ── scene builder ─────────────────────────────────────────────────────────────
function buildContainerScene(scene, config, viewMode, buildPhase = 5, placedElements = []) {
  const old = scene.getObjectByName("cg");
  if (old) { disposeGroup(old); scene.remove(old); }

  const dims = CONTAINER_DIMS_3D[config.size] || CONTAINER_DIMS_3D["20ft"];
  const { L, W, H } = dims;
  const T = 0.08;

  const grp = new THREE.Group();
  grp.name = "cg";

  // Support both legacy 3D key (facade_color) and main configurator key (exterior_color)
  const facadeCol   = FACADE_HEX[config.exterior_color] || FACADE_HEX[config.facade_color] || FACADE_HEX.steel_gray;
  const floorCol    = FLOOR_HEX[config.floor_material]   || FLOOR_HEX.vinyl;
  const innerWallCol= INNER_WALL_HEX[config.wall_cladding] || INNER_WALL_HEX.gipskarton;

  const steelMat = new THREE.MeshStandardMaterial({ color: facadeCol, metalness: 0.55, roughness: 0.5 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x263040,  metalness: 0.6,  roughness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x88ccff,  transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0 });
  const doorMat  = new THREE.MeshStandardMaterial({ color: 0x1a2535,  metalness: 0.65, roughness: 0.35 });
  const floorMat = new THREE.MeshStandardMaterial({ color: floorCol,  roughness: 0.7,  metalness: 0 });
  const innerMat = new THREE.MeshStandardMaterial({ color: innerWallCol, roughness: 0.85, side: THREE.DoubleSide });
  const ceilMat  = new THREE.MeshStandardMaterial({ color: 0xeeebe5,  roughness: 0.9 });

  if (viewMode === "exterior") {
    // ─── EXTERIOR ──────────────────────────────────────────────────────────
    
    // Bauphase 1: Nur Stahlgerüst
    if (buildPhase === 1) {
      const frame = buildSteelFrame(L, W, H);
      grp.add(frame);
      addOpenings(frame, L, W, H, config.doors_count || 1, config.windows_count || 0);
      scene.add(grp);
      return;
    }

    // Bauphase 2+: Mit Außenhülle
    // Main shell faces
    grp.add(m(new THREE.BoxGeometry(L, T, W), steelMat, 0, -H/2 + T/2, 0)); // floor plate
    grp.add(m(new THREE.BoxGeometry(L + 0.04, T, W + 0.04), steelMat, 0, H/2 - T/2, 0)); // roof plate
    grp.add(m(new THREE.BoxGeometry(T, H - T*2, W - T*2), steelMat, -L/2 + T/2, 0, 0)); // back (X-)
    grp.add(m(new THREE.BoxGeometry(T, H - T*2, W - T*2), steelMat,  L/2 - T/2, 0, 0)); // front (X+)
    grp.add(m(new THREE.BoxGeometry(L - T*2, H - T*2, T), steelMat, 0, 0,  W/2 - T/2)); // side Z+
    grp.add(m(new THREE.BoxGeometry(L - T*2, H - T*2, T), steelMat, 0, 0, -W/2 + T/2)); // side Z-

    // Corrugation lines
    const corrMat = new THREE.LineBasicMaterial({ color: new THREE.Color(facadeCol).multiplyScalar(0.7) });
    const nCorr = Math.max(4, Math.floor(L / 0.35));
    for (let i = 1; i < nCorr; i++) {
      const cx = -L/2 + i * (L / nCorr);
      for (const zz of [W/2 - T/2, -W/2 + T/2]) {
        const geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(cx, -H/2, zz), new THREE.Vector3(cx, H/2, zz),
        ]);
        grp.add(new THREE.Line(geo, corrMat));
      }
    }

    // Windows & Doors (ab Phase 3) — use placedElements if available
    if (buildPhase >= 3) {
      const placed = placedElements.filter(e => e.kind === "window" || e.kind === "door");

      if (placed.length > 0) {
        // ── Precise placement from floorplan ──────────────────────────────
        placed.forEach(el => {
          const wM = (el.kind === "window" ? 0.88 : 0.88);
          const posWorld = el.pos - (el.wall === "top" || el.wall === "bottom" ? L/2 : W/2);
          if (el.kind === "window") {
            const wW2 = 0.88, wH2 = 0.70, wy = 0.26;
            if (el.wall === "top" || el.wall === "bottom") {
              const xx = -L/2 + el.pos;
              const zz = el.wall === "top" ? W/2 - T/2 : -W/2 + T/2;
              grp.add(m(new THREE.BoxGeometry(wW2 + 0.14, wH2 + 0.12, T + 0.03), frameMat, xx, wy, zz));
              grp.add(m(new THREE.BoxGeometry(wW2, wH2, T * 0.5), glassMat, xx, wy, zz));
            } else {
              const zz2 = -W/2 + el.pos;
              const xx2 = el.wall === "left" ? -L/2 + T/2 : L/2 - T/2;
              grp.add(m(new THREE.BoxGeometry(T + 0.03, wH2 + 0.12, wW2 + 0.14), frameMat, xx2, wy, zz2));
              grp.add(m(new THREE.BoxGeometry(T * 0.5, wH2, wW2), glassMat, xx2, wy, zz2));
            }
          } else {
            const dW2 = 0.88, dH2 = 2.1;
            if (el.wall === "top" || el.wall === "bottom") {
              const xx = -L/2 + el.pos;
              const zz = el.wall === "top" ? W/2 - T/2 : -W/2 + T/2;
              grp.add(m(new THREE.BoxGeometry(dW2 + 0.1, dH2 + 0.1, T + 0.05), frameMat, xx, -H/2 + T + dH2/2 + 0.05, zz));
              grp.add(m(new THREE.BoxGeometry(dW2 * 0.5, dH2, T + 0.02), doorMat, xx - dW2 * 0.25, -H/2 + T + dH2/2 + 0.05, zz));
              grp.add(m(new THREE.BoxGeometry(dW2 * 0.5, dH2, T + 0.02), doorMat, xx + dW2 * 0.25, -H/2 + T + dH2/2 + 0.05, zz));
            } else {
              const zz2 = -W/2 + el.pos;
              const dx2 = el.wall === "right" ? L/2 - T/2 : -L/2 + T/2;
              grp.add(m(new THREE.BoxGeometry(T + 0.05, dH2 + 0.1, dW2 + 0.1), frameMat, dx2, -H/2 + T + dH2/2 + 0.05, zz2));
              grp.add(m(new THREE.BoxGeometry(T + 0.02, dH2, dW2 * 0.46), doorMat, dx2, -H/2 + T + dH2/2 + 0.05, zz2 - dW2 * 0.25));
              grp.add(m(new THREE.BoxGeometry(T + 0.02, dH2, dW2 * 0.46), doorMat, dx2, -H/2 + T + dH2/2 + 0.05, zz2 + dW2 * 0.25));
            }
          }
        });
      } else {
        // ── Fallback: count-based ─────────────────────────────────────────
        const wCnt = Math.min(config.windows_count || 0, 8);
        if (wCnt > 0) {
          const wW = 0.88, wH = 0.70;
          const wSp = L / (wCnt + 1);
          for (let i = 0; i < wCnt; i++) {
            const wx = -L/2 + wSp * (i + 1);
            for (const side of [1, -1]) {
              const zz = side * (W/2 - T/2);
              grp.add(m(new THREE.BoxGeometry(wW + 0.14, wH + 0.12, T + 0.03), frameMat, wx, 0.26, zz));
              grp.add(m(new THREE.BoxGeometry(wW, wH, T * 0.5), glassMat, wx, 0.26, zz));
              grp.add(m(new THREE.BoxGeometry(0.04, wH, T * 0.6), frameMat, wx, 0.26, zz));
              grp.add(m(new THREE.BoxGeometry(wW, 0.04, T * 0.6), frameMat, wx, 0.26, zz));
            }
          }
        }
        const dCnt = Math.min(config.doors_count || 1, 4);
        const dW = 0.88, dH = 2.1;
        const dSp = W / (dCnt + 1);
        for (let i = 0; i < dCnt; i++) {
          const dz = -W/2 + dSp * (i + 1);
          const dx = L/2 - T/2;
          grp.add(m(new THREE.BoxGeometry(T + 0.05, dH + 0.1, dW + 0.1), frameMat, dx, -H/2 + T + dH/2 + 0.05, dz));
          grp.add(m(new THREE.BoxGeometry(T + 0.02, dH, dW * 0.46), doorMat, dx, -H/2 + T + dH/2 + 0.05, dz - dW * 0.25));
          grp.add(m(new THREE.BoxGeometry(T + 0.02, dH, dW * 0.46), doorMat, dx, -H/2 + T + dH/2 + 0.05, dz + dW * 0.25));
          grp.add(m(new THREE.SphereGeometry(0.03, 6, 6),
            new THREE.MeshStandardMaterial({ color: 0xc0a040, metalness: 0.9, roughness: 0.2 }),
            dx + 0.04, -H/2 + T + dH/2 + 0.05, dz + dW * 0.18));
        }
      }
    }

    // Roof type extras
    const roofMat2 = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.65 });
    if (config.roof_type === "pultdach") {
      const rg = new THREE.BoxGeometry(L, T, W * 1.08);
      const rm = new THREE.Mesh(rg, roofMat2);
      rm.rotation.z = 0.11; rm.position.set(0, H/2 + 0.16, 0);
      grp.add(rm);
    } else if (config.roof_type === "satteldach") {
      for (const sign of [1, -1]) {
        const rg = new THREE.BoxGeometry(L, T, W * 0.55);
        const rm = new THREE.Mesh(rg, roofMat2);
        rm.rotation.z = sign * 0.19; rm.position.set(0, H/2 + 0.23, sign * W * 0.26);
        grp.add(rm);
      }
    } else if (config.roof_type === "begruenung") {
      grp.add(m(new THREE.BoxGeometry(L - 0.2, 0.2, W - 0.2),
        new THREE.MeshStandardMaterial({ color: 0x3a7a3a, roughness: 0.95 }), 0, H/2 + 0.1, 0));
    }

    // Ground shadow
    grp.add(m(
      new THREE.CircleGeometry(Math.max(L, W) * 0.85, 36),
      new THREE.MeshStandardMaterial({ color: 0x050c14, transparent: true, opacity: 0.4 }),
      0, -H/2 + 0.01, 0, -Math.PI/2
    ));

  } else {
    // ─── INTERIOR ──────────────────────────────────────────────────────────
    const iW = W - T*2, iL = L - T*2, iH = H - T*2;
    const flY = -H/2 + T;

    // Floor + ceiling
    grp.add(m(new THREE.PlaneGeometry(iL, iW), floorMat,  0, flY, 0,      -Math.PI/2));
    grp.add(m(new THREE.PlaneGeometry(iL, iW), ceilMat,   0, H/2-T, 0,     Math.PI/2));

    // Four perimeter walls (inner faces)
    grp.add(m(new THREE.PlaneGeometry(iW, iH), innerMat, -L/2+T, 0, 0,  0,  Math.PI/2,  0));
    grp.add(m(new THREE.PlaneGeometry(iW, iH), innerMat,  L/2-T, 0, 0,  0, -Math.PI/2,  0));
    grp.add(m(new THREE.PlaneGeometry(iL, iH), innerMat,  0, 0, -W/2+T));
    grp.add(m(new THREE.PlaneGeometry(iL, iH), innerMat,  0, 0,  W/2-T, 0, Math.PI, 0));

    // Room divider walls
    const baseSplits = ROOM_SPLITS[config.room_layout] || [];
    const extra = config.extra_inner_walls || 0;
    const total = baseSplits.length + extra;
    const allSplits = total > 0
      ? Array.from({ length: total }, (_, i) => (i + 1) / (total + 1))
      : baseSplits;
    [...new Set(allSplits.map(s => Math.round(s * 1000) / 1000))].sort().forEach(s => {
      const wx = -L/2 + T + iL * s;
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(iW, iH), innerMat);
      wm.rotation.y = Math.PI / 2;
      wm.position.set(wx, 0, 0);
      grp.add(wm);
    });

    // Window glass panes on Z± walls
    const wCnt2 = Math.min(config.windows_count || 0, 8);
    if (wCnt2 > 0) {
      const wW2 = 0.88, wH2 = 0.70;
      const wSp2 = iL / (wCnt2 + 1);
      const gm2 = new THREE.MeshPhysicalMaterial({ color: 0x88ddff, transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide });
      for (let i = 0; i < wCnt2; i++) {
        const wx = -L/2 + T + wSp2 * (i + 1);
        grp.add(m(new THREE.PlaneGeometry(wW2, wH2), gm2, wx, 0.26, -W/2 + T + 0.01));
        grp.add(m(new THREE.PlaneGeometry(wW2, wH2), gm2, wx, 0.26,  W/2 - T - 0.01, 0, Math.PI, 0));
      }
    }

    // Subtle floor grid
    const gridH = new THREE.GridHelper(Math.max(iL, iW) * 2, 20, 0x1a2a3a, 0x1a2a3a);
    gridH.position.set(0, flY + 0.001, 0);
    gridH.material.transparent = true; gridH.material.opacity = 0.25;
    grp.add(gridH);

    // ── Furniture ───────────────────────────────────────────────────────────
    const furMat  = new THREE.MeshStandardMaterial({ color: 0x4a6080, roughness: 0.7 });
    const legMat  = new THREE.MeshStandardMaterial({ color: 0x222e3a, roughness: 0.6 });

    // Desks
    const deskCnt = Math.min(config.desks_count || 0, 5);
    if (deskCnt > 0) {
      const dSp2 = iL / (deskCnt + 1);
      for (let i = 0; i < deskCnt; i++) {
        const dx = -L/2 + T + dSp2 * (i + 1);
        const dz = -(W/2 - T) * 0.62;
        grp.add(m(new THREE.BoxGeometry(1.1, 0.04, 0.55), furMat, dx, flY + 0.76, dz));
        [[0.5,-0.24],[0.5,0.24],[-0.5,-0.24],[-0.5,0.24]].forEach(([lx,lz]) =>
          grp.add(m(new THREE.BoxGeometry(0.04, 0.76, 0.04), legMat, dx+lx, flY+0.38, dz+lz)));
      }
    }

    // Shelves
    const shCnt = Math.min(config.shelves_count || 0, 5);
    for (let i = 0; i < shCnt; i++) {
      const sx = L/2 - T - 0.2 - i * 0.55;
      grp.add(m(new THREE.BoxGeometry(0.28, 1.6, 0.25), furMat, sx, flY + 0.8, -W/2 + T + 0.14));
      for (let sh = 0; sh < 4; sh++)
        grp.add(m(new THREE.BoxGeometry(0.26, 0.02, 0.22), furMat, sx, flY + 0.3 + sh * 0.42, -W/2 + T + 0.14));
    }

    // Cabinets
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x2d3e50, roughness: 0.65 });
    const cabCnt = Math.min(config.cabinets_count || 0, 4);
    for (let i = 0; i < cabCnt; i++) {
      const cx = -L/2 + T + 0.3 + i * 0.65;
      grp.add(m(new THREE.BoxGeometry(0.58, 1.85, 0.50), cabMat, cx, flY + 0.93, W/2 - T - 0.26));
      grp.add(m(new THREE.BoxGeometry(0.56, 0.92, 0.48), new THREE.MeshStandardMaterial({ color: 0x3a4f65, roughness: 0.65 }), cx, flY + 1.38, W/2 - T - 0.26));
    }

    // Kitchen
    if (config.has_kitchen) {
      const kitMat = new THREE.MeshStandardMaterial({ color: 0x2a4a2a, roughness: 0.6 });
      const kitTopMat = new THREE.MeshStandardMaterial({ color: 0xc8bfaf, roughness: 0.3, metalness: 0.1 });
      const kx = L/2 - T - 1.25;
      const kz = W/2 - T - 0.32;
      grp.add(m(new THREE.BoxGeometry(2.4, 0.9, 0.6), kitMat, kx, flY + 0.45, kz));
      grp.add(m(new THREE.BoxGeometry(2.42, 0.04, 0.63), kitTopMat, kx, flY + 0.92, kz));
      // stove rings
      for (const [ox, oz] of [[-0.7, 0],[-0.3, 0],[0.3, 0],[0.7, 0]]) {
        grp.add(m(new THREE.TorusGeometry(0.08, 0.01, 6, 12),
          new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.8 }), kx + ox, flY + 0.94, kz + oz, Math.PI/2));
      }
    }

    // Bed
    if (config.has_bed) {
      const bedMat = new THREE.MeshStandardMaterial({ color: 0x3d2a5a, roughness: 0.7 });
      const bx = -L/2 + T + 1.05;
      const bz =  W/2 - T - 0.52;
      grp.add(m(new THREE.BoxGeometry(2.05, 0.2,  0.98), bedMat, bx, flY + 0.2,  bz)); // base
      grp.add(m(new THREE.BoxGeometry(1.98, 0.25, 0.92), // mattress
        new THREE.MeshStandardMaterial({ color: 0xf0ece0, roughness: 0.95 }), bx, flY + 0.43, bz));
      grp.add(m(new THREE.BoxGeometry(0.5, 0.12, 0.85), // pillow
        new THREE.MeshStandardMaterial({ color: 0xe8ddd0, roughness: 0.95 }), bx - 0.72, flY + 0.62, bz));
      grp.add(m(new THREE.BoxGeometry(1.98, 0.8, 0.06), bedMat, bx, flY + 0.6, bz - 0.47)); // headboard
    }

    // WC block
    if (config.has_wc || config.has_sink || config.has_shower) {
      const sanMat = new THREE.MeshStandardMaterial({ color: 0x4a7080, roughness: 0.4, metalness: 0.2 });
      let sanX = L/2 - T - 0.28;
      if (config.has_shower) {
        grp.add(m(new THREE.BoxGeometry(0.9, iH, 0.9),
          new THREE.MeshStandardMaterial({ color: 0x1e3a4a, transparent: true, opacity: 0.6, roughness: 0.3 }),
          sanX, flY + iH/2, -(W/2 - T) * 0.5));
        sanX -= 1.1;
      }
      if (config.has_wc) {
        grp.add(m(new THREE.BoxGeometry(0.35, 0.35, 0.5), sanMat, sanX, flY + 0.35, -(W/2 - T) * 0.55));
        grp.add(m(new THREE.CylinderGeometry(0.17, 0.15, 0.1, 12), sanMat, sanX, flY + 0.58, -(W/2 - T) * 0.55));
        sanX -= 0.55;
      }
      if (config.has_sink) {
        grp.add(m(new THREE.BoxGeometry(0.5, 0.8, 0.15), sanMat, sanX, flY + 0.4, -(W/2 - T) * 0.58));
        grp.add(m(new THREE.BoxGeometry(0.38, 0.04, 0.28), sanMat, sanX, flY + 0.84, -(W/2 - T) * 0.55));
      }
    }
  }

  scene.add(grp);
}

// ── main component ────────────────────────────────────────────────────────────
export default function Container3DViewer({ config, viewMode, buildPhase = 5, placedElements = [] }) {
  const mountRef = useRef(null);
  const stateRef = useRef({
    renderer: null, scene: null, camera: null, frameId: null,
    viewMode: "exterior",
    dims: CONTAINER_DIMS_3D["20ft"],
    ctrl: { theta: 0.55, phi: 1.15, radius: 11, isDragging: false, lastX: 0, lastY: 0 },
    updateCamera: null,
  });

  // ── Setup once ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const st = stateRef.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    mount.appendChild(renderer.domElement);
    st.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1622);
    scene.fog = new THREE.FogExp2(0x0b1622, 0.028);
    st.scene = scene;

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const sun = new THREE.DirectionalLight(0xfff4d6, 1.8);
    sun.position.set(9, 14, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(1024);
    scene.add(sun);
    const rimLight = new THREE.DirectionalLight(0xaac8ff, 0.45);
    rimLight.position.set(-4, 8, -6);
    scene.add(rimLight);
    const fill = new THREE.DirectionalLight(0xaac8ff, 0.45);
    fill.position.set(-6, 4, -5);
    scene.add(fill);
    scene.add(new THREE.HemisphereLight(0x2060a0, 0x0b1622, 0.25));

    // Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x080e18, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.8;
    ground.receiveShadow = true;
    scene.add(ground);

    const camera = new THREE.PerspectiveCamera(52, 1, 0.05, 100);
    st.camera = camera;

    const setSize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    setSize();

    // Camera update logic
    function updateCamera() {
      const { ctrl, dims, viewMode: vm, camera: cam } = st;
      const { L, W, H } = dims;
      if (vm === "interior") {
        const eyeY = -H / 2 + 0.08 + 1.62;
        cam.position.set(0, eyeY, 0);
        const dist = 5;
        cam.lookAt(
          dist * Math.sin(ctrl.phi) * Math.cos(ctrl.theta),
          eyeY + (Math.cos(ctrl.phi) * dist * 0.6),
          dist * Math.sin(ctrl.phi) * Math.sin(ctrl.theta)
        );
      } else {
        const { theta, phi, radius } = ctrl;
        cam.position.set(
          radius * Math.sin(phi) * Math.cos(theta),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.sin(theta)
        );
        cam.lookAt(0, H * 0.05, 0);
      }
    }
    st.updateCamera = updateCamera;

    const animate = () => {
      st.frameId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Mouse events
    const cvs = renderer.domElement;
    const onDown = (e) => { st.ctrl.isDragging = true; st.ctrl.lastX = e.clientX; st.ctrl.lastY = e.clientY; };
    const onMove = (e) => {
      if (!st.ctrl.isDragging) return;
      const dx = e.clientX - st.ctrl.lastX, dy = e.clientY - st.ctrl.lastY;
      st.ctrl.lastX = e.clientX; st.ctrl.lastY = e.clientY;
      st.ctrl.theta -= dx * 0.007;
      st.ctrl.phi = Math.max(0.08, Math.min(Math.PI - 0.08, st.ctrl.phi + dy * 0.007));
      updateCamera();
    };
    const onUp = () => { st.ctrl.isDragging = false; };
    const onWheel = (e) => {
      e.preventDefault();
      if (st.viewMode === "interior") return;
      st.ctrl.radius = Math.max(1.2, Math.min(35, st.ctrl.radius + e.deltaY * 0.016));
      updateCamera();
    };

    // Touch
    let pinch0 = 0;
    const onTS = (e) => {
      if (e.touches.length === 1) { st.ctrl.isDragging = true; st.ctrl.lastX = e.touches[0].clientX; st.ctrl.lastY = e.touches[0].clientY; }
      if (e.touches.length === 2) pinch0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    };
    const onTM = (e) => {
      if (e.touches.length === 1 && st.ctrl.isDragging) {
        const dx = e.touches[0].clientX - st.ctrl.lastX, dy = e.touches[0].clientY - st.ctrl.lastY;
        st.ctrl.lastX = e.touches[0].clientX; st.ctrl.lastY = e.touches[0].clientY;
        st.ctrl.theta -= dx * 0.01;
        st.ctrl.phi = Math.max(0.08, Math.min(Math.PI - 0.08, st.ctrl.phi + dy * 0.01));
        updateCamera();
      } else if (e.touches.length === 2 && st.viewMode !== "interior") {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        st.ctrl.radius = Math.max(1.2, Math.min(35, st.ctrl.radius - (d - pinch0) * 0.04));
        pinch0 = d;
        updateCamera();
      }
    };
    const onTE = () => { st.ctrl.isDragging = false; };

    cvs.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    cvs.addEventListener("wheel", onWheel, { passive: false });
    cvs.addEventListener("touchstart", onTS, { passive: true });
    cvs.addEventListener("touchmove", onTM, { passive: true });
    cvs.addEventListener("touchend", onTE);
    const ro = new ResizeObserver(setSize);
    ro.observe(mount);

    return () => {
      cancelAnimationFrame(st.frameId);
      cvs.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      cvs.removeEventListener("wheel", onWheel);
      cvs.removeEventListener("touchstart", onTS);
      cvs.removeEventListener("touchmove", onTM);
      cvs.removeEventListener("touchend", onTE);
      ro.disconnect();
      renderer.dispose();
      if (mount.contains(cvs)) mount.removeChild(cvs);
    };
  }, []);

  // ── Rebuild on config / viewMode / buildPhase change ───────────────────────
  useEffect(() => {
    const st = stateRef.current;
    if (!st.scene) return;
    const dims = CONTAINER_DIMS_3D[config.size] || CONTAINER_DIMS_3D["20ft"];
    st.dims = dims;
    st.viewMode = viewMode;
    buildContainerScene(st.scene, config, viewMode, buildPhase, placedElements);
    if (viewMode === "interior") {
      st.ctrl.theta = 0.15;
      st.ctrl.phi = Math.PI / 2;
    } else {
      st.ctrl.radius = Math.max(dims.L * 1.55, 8);
      st.ctrl.phi = 1.15;
      st.ctrl.theta = 0.55;
    }
    st.updateCamera && st.updateCamera();
  }, [config, viewMode, buildPhase, placedElements]);

  return (
    <div ref={mountRef} className="w-full h-full"
      style={{ cursor: "grab" }}
      onMouseDown={e => e.currentTarget.style.cursor = "grabbing"}
      onMouseUp={e => e.currentTarget.style.cursor = "grab"}
    />
  );
}